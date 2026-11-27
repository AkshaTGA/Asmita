// Qualification rules between matches.
//
// A match slot may carry a source describing where its team comes from:
//   { type: 'winner', match_id }   winner of another match
//   { type: 'loser',  match_id }   loser of another match (e.g. bronze final)
//   { type: 'rank', stage_id, rank } N-th placed team of a finished round-robin/group stage
// When the source finishes, the team is filled in automatically; until then the slot stays TBD.
const standings = require('./standings.service');

const SOURCE_TYPES = ['winner', 'loser', 'rank'];

function validateSourceShape(source) {
  if (source === null || source === undefined) return null;
  if (!SOURCE_TYPES.includes(source.type)) {
    throw { statusCode: 400, message: `Source type must be one of: ${SOURCE_TYPES.join(', ')}` };
  }
  if (source.type === 'rank') {
    const stageId = parseInt(source.stage_id, 10);
    const rank = parseInt(source.rank, 10);
    if (!(stageId > 0) || !(rank >= 1)) throw { statusCode: 400, message: 'A rank source needs stage_id and rank (1 or more)' };
    return { type: 'rank', stage_id: stageId, rank };
  }
  const matchId = parseInt(source.match_id, 10);
  if (!(matchId > 0)) throw { statusCode: 400, message: 'A winner/loser source needs match_id' };
  return { type: source.type, match_id: matchId };
}

// Ensures the referenced match/stage exists in the same sport and that no cycle is created.
async function assertSourceValid(client, matchId, sportId, source) {
  if (!source) return;
  if (source.type === 'rank') {
    const st = (await client.query('SELECT sport_id FROM tournament_stages WHERE id = $1', [source.stage_id])).rows[0];
    if (!st || st.sport_id !== sportId) throw { statusCode: 400, message: 'Source stage not found for this sport' };
    return;
  }
  if (source.match_id === matchId) throw { statusCode: 400, message: 'A match cannot take its team from itself' };
  const src = (await client.query('SELECT id, sport_id FROM matches WHERE id = $1', [source.match_id])).rows[0];
  if (!src || src.sport_id !== sportId) throw { statusCode: 400, message: 'Source match not found for this sport' };

  // walk upstream from the source; reaching matchId means a cycle
  const seen = new Set();
  const stack = [source.match_id];
  while (stack.length) {
    const id = stack.pop();
    if (id === matchId) throw { statusCode: 400, message: 'That qualification rule would create a loop' };
    if (seen.has(id)) continue;
    seen.add(id);
    const up = (await client.query('SELECT team_a_source, team_b_source FROM matches WHERE id = $1', [id])).rows[0];
    for (const s of [up && up.team_a_source, up && up.team_b_source]) {
      if (s && s.match_id) stack.push(parseInt(s.match_id, 10));
    }
  }
}

// Final table of a round-robin/group stage once every match in it is COMPLETED, else null.
async function stageTable(client, stageId) {
  const ms = (
    await client.query(
      'SELECT team_a_id, team_b_id, winner_team_id, status, current_score_a, current_score_b FROM matches WHERE stage_id = $1',
      [stageId]
    )
  ).rows;
  if (!ms.length || ms.some((m) => m.status !== 'COMPLETED' || !m.team_a_id || !m.team_b_id)) return null;
  const rules = await standings.activeRules(client);
  const row = (id) => table.get(id) || table.set(id, { id, pts: 0, wins: 0, diff: 0 }).get(id);
  const table = new Map();
  for (const m of ms) {
    const a = row(m.team_a_id);
    const b = row(m.team_b_id);
    const sa = parseFloat(m.current_score_a);
    const sb = parseFloat(m.current_score_b);
    if (!Number.isNaN(sa) && !Number.isNaN(sb)) {
      a.diff += sa - sb;
      b.diff += sb - sa;
    }
    if (!m.winner_team_id) {
      a.pts += rules.draw_points;
      b.pts += rules.draw_points;
    } else {
      const w = m.winner_team_id === m.team_a_id ? a : b;
      const l = w === a ? b : a;
      w.pts += rules.win_points;
      w.wins += 1;
      l.pts += rules.loss_points;
    }
  }
  return [...table.values()].sort((x, y) => y.pts - x.pts || y.wins - x.wins || y.diff - x.diff || x.id - y.id);
}

// Returns a team id, null (not decided yet) or undefined (no source configured).
async function resolveSource(client, source) {
  if (!source || !source.type) return undefined;
  if (source.type === 'rank') {
    const table = await stageTable(client, source.stage_id);
    return table && table[source.rank - 1] ? table[source.rank - 1].id : null;
  }
  const m = (await client.query('SELECT team_a_id, team_b_id, winner_team_id, status FROM matches WHERE id = $1', [source.match_id])).rows[0];
  if (!m || m.status !== 'COMPLETED' || !m.winner_team_id) return null;
  if (source.type === 'winner') return m.winner_team_id;
  return m.winner_team_id === m.team_a_id ? m.team_b_id : m.team_a_id;
}

async function applySources(client, match) {
  let a = match.team_a_id;
  let b = match.team_b_id;
  const ra = await resolveSource(client, match.team_a_source);
  if (ra !== undefined) a = ra;
  const rb = await resolveSource(client, match.team_b_source);
  if (rb !== undefined) b = rb;
  if (a === match.team_a_id && b === match.team_b_id) return false;
  if (match.status === 'COMPLETED' || match.status === 'LIVE') {
    throw {
      statusCode: 409,
      message: `Match #${match.id} is already ${match.status.toLowerCase()}. Reopen it before changing the match that feeds it.`
    };
  }
  await client.query('UPDATE matches SET team_a_id = $1, team_b_id = $2, updated_at = NOW() WHERE id = $3', [a, b, match.id]);
  return true;
}

const DEP_COLUMNS = 'id, status, team_a_id, team_b_id, team_a_source, team_b_source';

// Re-resolves every slot fed by this match (winner/loser sources).
async function propagateFromMatch(client, matchId) {
  const deps = await client.query(
    `SELECT ${DEP_COLUMNS} FROM matches
     WHERE (team_a_source->>'type' IN ('winner','loser') AND (team_a_source->>'match_id')::int = $1)
        OR (team_b_source->>'type' IN ('winner','loser') AND (team_b_source->>'match_id')::int = $1)
     ORDER BY id FOR UPDATE`,
    [matchId]
  );
  for (const d of deps.rows) await applySources(client, d);
}

// Re-resolves every slot fed by a group stage's final table (rank sources).
async function propagateFromStage(client, stageId) {
  if (!stageId) return;
  const deps = await client.query(
    `SELECT ${DEP_COLUMNS} FROM matches
     WHERE (team_a_source->>'type' = 'rank' AND (team_a_source->>'stage_id')::int = $1)
        OR (team_b_source->>'type' = 'rank' AND (team_b_source->>'stage_id')::int = $1)
     ORDER BY id FOR UPDATE`,
    [stageId]
  );
  for (const d of deps.rows) await applySources(client, d);
}

module.exports = { validateSourceShape, assertSourceValid, resolveSource, applySources, propagateFromMatch, propagateFromStage, stageTable };
