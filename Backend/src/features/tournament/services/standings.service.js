// Standings = totals derived from COMPLETED matches + manual adjustments stored on the team.
// Every function takes a transaction client so callers can combine it with other writes.
const DEFAULT_RULES = { win_points: 3, draw_points: 1, loss_points: 0, gold_points: 10, silver_points: 7, bronze_points: 5 };

const DERIVED_SQL = `
  SELECT t.id,
         COUNT(m.id) FILTER (WHERE m.winner_team_id = t.id)::int AS w,
         COUNT(m.id) FILTER (WHERE m.winner_team_id IS NOT NULL AND m.winner_team_id <> t.id)::int AS l,
         COUNT(m.id) FILTER (WHERE m.id IS NOT NULL AND m.winner_team_id IS NULL)::int AS d
  FROM teams t
  LEFT JOIN matches m ON m.status = 'COMPLETED' AND (m.team_a_id = t.id OR m.team_b_id = t.id)
  WHERE t.id = ANY($1::int[])
  GROUP BY t.id`;

async function activeRules(client) {
  const res = await client.query('SELECT * FROM leaderboard_rules WHERE is_active = TRUE ORDER BY id LIMIT 1');
  return { ...DEFAULT_RULES, ...(res.rows[0] || {}) };
}

const uniqueIds = (ids) => [...new Set(ids.filter((x) => x !== null && x !== undefined).map(Number))];

// Rewrites wins/losses/draws/matches_played/points from matches + adjustments.
async function recomputeTeams(client, teamIds) {
  const ids = uniqueIds(teamIds);
  if (!ids.length) return;
  const r = await activeRules(client);
  await client.query(
    `WITH d AS (${DERIVED_SQL}),
          n AS (SELECT t.id,
                       GREATEST(0, d.w + t.adjust_wins) AS w,
                       GREATEST(0, d.l + t.adjust_losses) AS l,
                       GREATEST(0, d.d + t.adjust_draws) AS dr
                FROM teams t JOIN d ON d.id = t.id)
     UPDATE teams t SET
       wins = n.w, losses = n.l, draws = n.dr, matches_played = n.w + n.l + n.dr,
       points = GREATEST(0, n.w * $2 + n.dr * $3 + t.gold_medals * $4 + t.silver_medals * $5 + t.bronze_medals * $6 + t.adjust_points)
     FROM n WHERE t.id = n.id`,
    [ids, r.win_points, r.draw_points, r.gold_points, r.silver_points, r.bronze_points]
  );
}

async function recomputeAll(client) {
  const res = await client.query('SELECT id FROM teams');
  await recomputeTeams(client, res.rows.map((x) => x.id));
}

const toInt = (v, fallback) => {
  if (v === undefined || v === null || v === '') return fallback;
  const n = parseInt(v, 10);
  if (Number.isNaN(n)) throw { statusCode: 400, message: 'Statistics must be whole numbers' };
  return Math.max(0, n);
};

// Admin edits the numbers shown on the leaderboard; we store the difference from what matches imply,
// so later result edits keep the manual correction.
async function setTotals(client, teamId, desired) {
  const teamRes = await client.query('SELECT * FROM teams WHERE id = $1 FOR UPDATE', [teamId]);
  const team = teamRes.rows[0];
  if (!team) throw { statusCode: 404, message: 'Team not found' };
  const derived = (await client.query(DERIVED_SQL, [[teamId]])).rows[0] || { w: 0, l: 0, d: 0 };
  const r = await activeRules(client);

  const wins = toInt(desired.wins, team.wins);
  const losses = toInt(desired.losses, team.losses);
  const draws = toInt(desired.draws, team.draws);
  const gold = toInt(desired.gold_medals, team.gold_medals);
  const silver = toInt(desired.silver_medals, team.silver_medals);
  const bronze = toInt(desired.bronze_medals, team.bronze_medals);

  let adjustPoints = team.adjust_points;
  if (desired.points !== undefined && desired.points !== null && desired.points !== '') {
    const formula = wins * r.win_points + draws * r.draw_points + gold * r.gold_points + silver * r.silver_points + bronze * r.bronze_points;
    adjustPoints = toInt(desired.points, 0) - formula;
  }

  await client.query(
    `UPDATE teams SET adjust_wins = $1, adjust_losses = $2, adjust_draws = $3, adjust_points = $4,
                      gold_medals = $5, silver_medals = $6, bronze_medals = $7 WHERE id = $8`,
    [wins - derived.w, losses - derived.l, draws - derived.d, adjustPoints, gold, silver, bronze, teamId]
  );
  await recomputeTeams(client, [teamId]);
}

// Start of a new tournament: standings and medals go to zero; matches and fixtures are untouched.
async function resetStandings(client, { sportId = null } = {}) {
  const ids = (
    await client.query('SELECT id FROM teams WHERE ($1::int IS NULL OR sport_id = $1)', [sportId])
  ).rows.map((x) => x.id);
  if (!ids.length) return { teams: 0 };
  const derived = (await client.query(DERIVED_SQL, [ids])).rows;
  for (const d of derived) {
    await client.query(
      `UPDATE teams SET adjust_wins = $1, adjust_losses = $2, adjust_draws = $3, adjust_points = 0,
                        gold_medals = 0, silver_medals = 0, bronze_medals = 0 WHERE id = $4`,
      [-d.w, -d.l, -d.d, d.id]
    );
  }
  if (sportId === null) await client.query('DELETE FROM college_rank_overrides');
  await recomputeTeams(client, ids);
  return { teams: ids.length };
}

async function getRankOverrides(client) {
  return (await client.query('SELECT college_name, rank FROM college_rank_overrides ORDER BY rank')).rows;
}

async function setRankOverrides(client, items) {
  await client.query('DELETE FROM college_rank_overrides');
  for (const it of items) {
    const rank = parseInt(it.rank, 10);
    if (!it.college_name || !(rank >= 1)) throw { statusCode: 400, message: 'Each override needs a college and a rank of 1 or more' };
    await client.query(
      'INSERT INTO college_rank_overrides (college_name, rank) VALUES ($1, $2) ON CONFLICT (college_name) DO UPDATE SET rank = EXCLUDED.rank',
      [it.college_name, rank]
    );
  }
}

// Pure helper: places pinned items at their requested rank, everyone else keeps relative order.
// `pins` is [{ key, rank }], matched against keyOf(item). Returns the list with `rank` set.
function placePinned(items, keyOf, pins) {
  if (!pins || !pins.length) return items;
  const keys = new Set(items.map(keyOf));
  const pinned = pins
    .filter((p) => keys.has(p.key))
    .map((p) => ({ key: p.key, rank: Math.min(Math.max(1, p.rank), items.length) }))
    .sort((a, b) => a.rank - b.rank);
  if (!pinned.length) return items;
  const slots = new Array(items.length).fill(null);
  const pinnedKeys = new Set(pinned.map((p) => p.key));
  for (const p of pinned) {
    let i = p.rank - 1;
    while (i < slots.length && slots[i]) i += 1;
    if (i >= slots.length) i = slots.indexOf(null);
    slots[i] = items.find((c) => keyOf(c) === p.key);
  }
  const rest = items.filter((c) => !pinnedKeys.has(keyOf(c)));
  let k = 0;
  return slots.map((c) => c || rest[k++]).map((c, i) => ({ ...c, rank: i + 1 }));
}

// Places pinned colleges at their requested rank.
function applyRankOverrides(colleges, overrides) {
  return placePinned(
    colleges,
    (c) => c.college_name,
    (overrides || []).map((o) => ({ key: o.college_name, rank: o.rank }))
  );
}

module.exports = {
  DERIVED_SQL,
  activeRules,
  recomputeTeams,
  recomputeAll,
  setTotals,
  resetStandings,
  getRankOverrides,
  setRankOverrides,
  applyRankOverrides,
  placePinned
};
