const VALID_MEDALS = new Set(['gold', 'silver', 'bronze']);
const RANK_TO_MEDAL = { 1: 'gold', 2: 'silver', 3: 'bronze' };

function normalizeMedal(value) {
  if (value === undefined || value === null || value === '') return null;
  const m = String(value).trim().toLowerCase();
  if (!VALID_MEDALS.has(m)) {
    throw { statusCode: 400, message: `Invalid medal '${value}'. Must be gold, silver, or bronze.` };
  }
  return m;
}

function parseOptionalInt(value, label, min = 1) {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  if (!Number.isInteger(num) || num < min) {
    throw { statusCode: 400, message: `${label} must be a whole number >= ${min}` };
  }
  return num;
}

function normalizeEntry(raw, index = 0, { allowPartial = false } = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw { statusCode: 400, message: `Entry at index ${index} must be an object` };
  }

  const lane = parseOptionalInt(raw.lane, 'lane', 1);
  const participantId = parseOptionalInt(raw.participant_id, 'participant_id', 1);
  const teamId = parseOptionalInt(raw.team_id, 'team_id', 1);
  const name = raw.name !== undefined ? String(raw.name || '').trim()
    : raw.full_name !== undefined ? String(raw.full_name || '').trim() : undefined;
  const college = raw.college !== undefined ? String(raw.college || '').trim()
    : raw.college_name !== undefined ? String(raw.college_name || '').trim() : undefined;
  const rank = raw.rank !== undefined ? parseOptionalInt(raw.rank, 'rank', 1) : undefined;
  const medal = raw.medal !== undefined ? normalizeMedal(raw.medal) : undefined;
  const points = raw.points !== undefined ? (parseOptionalInt(raw.points, 'points', 0) ?? 0) : undefined;
  const score = raw.score !== undefined ? (raw.score === null ? '' : String(raw.score).trim()) : undefined;

  if (!allowPartial && !participantId && !name) {
    throw { statusCode: 400, message: `Entry at index ${index} requires participant_id or name` };
  }

  const out = {};
  if (!allowPartial || lane !== null) out.lane = lane ?? index + 1;
  if (!allowPartial || participantId !== null) out.participant_id = participantId;
  if (!allowPartial || teamId !== null) out.team_id = teamId;
  if (!allowPartial || name !== undefined) out.name = name || '';
  if (!allowPartial || college !== undefined) out.college = college || '';
  if (!allowPartial || score !== undefined) out.score = score ?? '';
  if (!allowPartial || rank !== undefined) out.rank = rank ?? null;
  if (!allowPartial || medal !== undefined) out.medal = medal ?? null;
  if (!allowPartial || points !== undefined) out.points = points ?? 0;
  return out;
}

function normalizeEntries(rawEntries, opts = {}) {
  if (!Array.isArray(rawEntries)) {
    throw { statusCode: 400, message: 'entries must be an array' };
  }
  return rawEntries.map((entry, idx) => normalizeEntry(entry, idx, opts));
}

function findMatchingEntryIndex(list, target) {
  if (target.participant_id) {
    const byPid = list.findIndex((e) => e.participant_id === target.participant_id);
    if (byPid !== -1) return byPid;
  }
  if (target.lane) {
    const byLane = list.findIndex((e) => e.lane === target.lane && (!target.name || e.name.toLowerCase() === target.name.toLowerCase()));
    if (byLane !== -1) return byLane;
  }
  if (target.name) {
    const needle = target.name.toLowerCase();
    const byName = list.findIndex((e) => (e.name || '').toLowerCase() === needle && (!target.college || (e.college || '').toLowerCase() === target.college.toLowerCase()));
    if (byName !== -1) return byName;
  }
  return -1;
}

function mergeEntryUpdates(existingEntries, incomingEntries) {
  const base = Array.isArray(existingEntries) ? existingEntries.map((e, i) => normalizeEntry(e, i)) : [];
  if (!Array.isArray(incomingEntries)) return base;

  const patches = normalizeEntries(incomingEntries, { allowPartial: true });
  for (let i = 0; i < patches.length; i += 1) {
    const patch = patches[i];
    const idx = findMatchingEntryIndex(base, patch);
    if (idx !== -1) {
      base[idx] = { ...base[idx], ...patch };
    } else {
      base.push(normalizeEntry(incomingEntries[i], base.length));
    }
  }
  return base;
}

function formatEntryShort(entry) {
  const label = entry.college ? `${entry.name} (${entry.college})` : (entry.name || 'TBD');
  const prefix = entry.rank ? `${entry.rank}. ` : '';
  const suffix = entry.score ? ` (${entry.score})` : '';
  return `${prefix}${label}${suffix}`.slice(0, 50);
}

function summarizeEntries(entries) {
  if (!Array.isArray(entries) || entries.length === 0) {
    return { scoreA: '0', scoreB: '0' };
  }
  const ordered = [...entries].sort((a, b) => {
    const ra = a.rank ?? Number.MAX_SAFE_INTEGER;
    const rb = b.rank ?? Number.MAX_SAFE_INTEGER;
    return ra - rb || (a.lane ?? 0) - (b.lane ?? 0);
  });
  return {
    scoreA: formatEntryShort(ordered[0]),
    scoreB: ordered[1] ? formatEntryShort(ordered[1]) : '-'
  };
}

function computeAwards(entries, { awardMedalsByRank = true } = {}) {
  const teams = {};
  const participants = {};

  for (const entry of entries || []) {
    const medal = entry.medal || (awardMedalsByRank && entry.rank ? RANK_TO_MEDAL[entry.rank] || null : null);
    if (entry.team_id && medal) {
      const tid = String(entry.team_id);
      if (!teams[tid]) teams[tid] = { gold: 0, silver: 0, bronze: 0 };
      teams[tid][medal] += 1;
    }
    if (entry.participant_id && entry.points > 0) {
      const pid = String(entry.participant_id);
      participants[pid] = (participants[pid] || 0) + entry.points;
    }
  }

  return { teams, participants };
}

async function applyAwardsDelta(client, awards, sign, standingsService) {
  if (!awards) return;
  const teamIds = [];
  for (const [tidStr, counts] of Object.entries(awards.teams || {})) {
    const tid = parseInt(tidStr, 10);
    if (!tid) continue;
    teamIds.push(tid);
    await client.query(
      `UPDATE teams
       SET gold_medals = GREATEST(0, gold_medals + $1),
           silver_medals = GREATEST(0, silver_medals + $2),
           bronze_medals = GREATEST(0, bronze_medals + $3)
       WHERE id = $4`,
      [sign * (counts.gold || 0), sign * (counts.silver || 0), sign * (counts.bronze || 0), tid]
    );
  }
  for (const [pidStr, pts] of Object.entries(awards.participants || {})) {
    const pid = parseInt(pidStr, 10);
    if (!pid || !pts) continue;
    await client.query(
      `UPDATE participants SET points = GREATEST(0, points + $1) WHERE id = $2`,
      [sign * pts, pid]
    );
  }
  if (teamIds.length && standingsService) {
    await standingsService.recomputeTeams(client, teamIds);
  }
}

async function resolveEntries(dbOrClient, rawEntries, memoryStorage = null) {
  const entries = normalizeEntries(rawEntries);
  const pids = [...new Set(entries.map((e) => e.participant_id).filter(Boolean))];
  const tids = [...new Set(entries.map((e) => e.team_id).filter(Boolean))];
  if (!pids.length && !tids.length) return entries;

  const participantMap = new Map();
  const teamMap = new Map();

  if (memoryStorage) {
    for (const t of memoryStorage.teams || []) teamMap.set(t.id, t);
    for (const p of memoryStorage.participants || []) {
      const t = teamMap.get(p.team_id);
      participantMap.set(p.id, { ...p, college_name: t ? t.college_name : '' });
    }
  } else if (dbOrClient) {
    if (pids.length) {
      const pRes = await dbOrClient.query(
        `SELECT p.id, p.team_id, p.full_name, t.name AS team_name, t.college_name
         FROM participants p
         LEFT JOIN teams t ON t.id = p.team_id
         WHERE p.id = ANY($1::int[])`,
        [pids]
      );
      for (const row of pRes.rows) {
        participantMap.set(row.id, row);
        if (row.team_id && !teamMap.has(row.team_id)) {
          teamMap.set(row.team_id, { id: row.team_id, name: row.team_name, college_name: row.college_name });
        }
      }
    }
    if (tids.length) {
      const tRes = await dbOrClient.query(
        'SELECT id, name, college_name FROM teams WHERE id = ANY($1::int[])',
        [tids]
      );
      for (const row of tRes.rows) teamMap.set(row.id, row);
    }
  }

  return entries.map((e) => {
    const p = e.participant_id ? participantMap.get(e.participant_id) : null;
    if (e.participant_id && !p && (memoryStorage || dbOrClient)) {
      throw { statusCode: 404, message: `Participant #${e.participant_id} not found` };
    }
    const resolvedTeamId = e.team_id ?? (p ? p.team_id : null);
    const t = resolvedTeamId ? teamMap.get(resolvedTeamId) : null;
    if (resolvedTeamId && !t && (memoryStorage || dbOrClient)) {
      throw { statusCode: 404, message: `Team #${resolvedTeamId} not found` };
    }
    return {
      ...e,
      team_id: resolvedTeamId,
      name: e.name || (p ? p.full_name : '') || (t ? t.name : ''),
      college: e.college || (p ? p.college_name : '') || (t ? t.college_name : '') || ''
    };
  });
}

module.exports = {
  normalizeMedal,
  normalizeEntry,
  normalizeEntries,
  resolveEntries,
  mergeEntryUpdates,
  summarizeEntries,
  computeAwards,
  applyAwardsDelta
};
