const db = require('../../../database/db');
const { withTransaction } = require('../../../database/transaction');
const standings = require('./standings.service');
const advancement = require('./advancement.service');
const matchesRepository = require('../../matches/repositories/matches.repository');
const auditService = require('../../audit/services/audit.service');
const {
  resolveEntries,
  mergeEntryUpdates,
  summarizeEntries,
  computeAwards,
  applyAwardsDelta
} = require('../../matches/utils/multiEntry');

// Every tournament write takes this lock first (admin-only, low volume): a result entry, a fixture edit
// and a stage rename can then never lock the same matches in opposite order and deadlock.
const TOURNAMENT_LOCK = 482001;
const tx = (fn) => withTransaction(fn, { lockKey: TOURNAMENT_LOCK });

const FORMATS = ['knockout', 'round_robin', 'custom'];
const q = (client, sql, params) => client.query(sql, params);

const requireInt = (v, label) => {
  const n = parseInt(v, 10);
  if (!(n > 0)) throw { statusCode: 400, message: `${label} is required` };
  return n;
};

// Public pages read matches.round_name, so the stage name (+ slot number) is written there.
// Names that contain digits ("Round of 16") get the slot first so numbers parse unambiguously.
function roundNameFor(stageName, slot, stageMatchCount) {
  if (!slot || stageMatchCount <= 1) return stageName;
  return /\d/.test(stageName) ? `Match ${slot} – ${stageName}` : `${stageName} ${slot}`;
}

async function syncRoundNames(client, stageId) {
  if (!stageId) return;
  const st = (await q(client, 'SELECT name FROM tournament_stages WHERE id = $1', [stageId])).rows[0];
  if (!st) return;
  const ms = (await q(client, 'SELECT id, stage_slot FROM matches WHERE stage_id = $1', [stageId])).rows;
  for (const m of ms) {
    await q(client, 'UPDATE matches SET round_name = $1 WHERE id = $2', [roundNameFor(st.name, m.stage_slot, ms.length), m.id]);
  }
}

class TournamentService {
  // ---------- Stages ----------
  async listStages(sportId) {
    const res = await db.query(
      `SELECT st.*, COUNT(m.id)::int AS match_count
       FROM tournament_stages st LEFT JOIN matches m ON m.stage_id = st.id
       WHERE ($1::int IS NULL OR st.sport_id = $1)
       GROUP BY st.id ORDER BY st.sport_id, st.stage_order, st.id`,
      [sportId ? parseInt(sportId, 10) : null]
    );
    return res.rows;
  }

  async createStage(data, userId, ip) {
    const sportId = requireInt(data.sport_id, 'Sport');
    const name = String(data.name || '').trim();
    if (!name) throw { statusCode: 400, message: 'Stage name is required' };
    const format = data.format || 'knockout';
    if (!FORMATS.includes(format)) throw { statusCode: 400, message: `Format must be one of: ${FORMATS.join(', ')}` };
    try {
      const order = data.stage_order !== undefined && data.stage_order !== ''
        ? parseInt(data.stage_order, 10)
        : (await db.query('SELECT COALESCE(MAX(stage_order), 0) + 1 AS n FROM tournament_stages WHERE sport_id = $1', [sportId])).rows[0].n;
      const res = await db.query(
        'INSERT INTO tournament_stages (sport_id, name, stage_order, format, is_active) VALUES ($1,$2,$3,$4,$5) RETURNING *',
        [sportId, name, order, format, data.is_active !== false]
      );
      await auditService.recordLog({ userId, action: 'CREATE_STAGE', entity: 'STAGE', entityId: res.rows[0].id, details: { name }, ipAddress: ip });
      return res.rows[0];
    } catch (err) {
      if (err.code === '23505') throw { statusCode: 409, message: 'This sport already has a stage with that name' };
      if (err.code === '23503') throw { statusCode: 400, message: 'Sport not found' };
      throw err;
    }
  }

  async updateStage(id, data, userId, ip) {
    return tx(async (client) => {
      const cur = (await q(client, 'SELECT * FROM tournament_stages WHERE id = $1 FOR UPDATE', [id])).rows[0];
      if (!cur) throw { statusCode: 404, message: 'Stage not found' };
      const name = data.name !== undefined ? String(data.name).trim() : cur.name;
      if (!name) throw { statusCode: 400, message: 'Stage name is required' };
      const format = data.format || cur.format;
      if (!FORMATS.includes(format)) throw { statusCode: 400, message: `Format must be one of: ${FORMATS.join(', ')}` };
      try {
        const res = await q(
          client,
          'UPDATE tournament_stages SET name=$1, format=$2, stage_order=$3, is_active=$4 WHERE id=$5 RETURNING *',
          [name, format, data.stage_order !== undefined ? parseInt(data.stage_order, 10) : cur.stage_order,
           data.is_active !== undefined ? Boolean(data.is_active) : cur.is_active, id]
        );
        await syncRoundNames(client, id);
        await auditService.recordLog({ userId, action: 'UPDATE_STAGE', entity: 'STAGE', entityId: id, details: { name }, ipAddress: ip });
        return res.rows[0];
      } catch (err) {
        if (err.code === '23505') throw { statusCode: 409, message: 'This sport already has a stage with that name' };
        throw err;
      }
    });
  }

  async reorderStages(sportId, orderedIds, userId, ip) {
    if (!Array.isArray(orderedIds) || !orderedIds.length) throw { statusCode: 400, message: 'ids must be a non-empty array' };
    return tx(async (client) => {
      for (let i = 0; i < orderedIds.length; i += 1) {
        await q(client, 'UPDATE tournament_stages SET stage_order = $1 WHERE id = $2 AND sport_id = $3', [i + 1, parseInt(orderedIds[i], 10), parseInt(sportId, 10)]);
      }
      await auditService.recordLog({ userId, action: 'REORDER_STAGES', entity: 'STAGE', entityId: parseInt(sportId, 10), details: { orderedIds }, ipAddress: ip });
      return this.listStagesWith(client, sportId);
    });
  }

  async listStagesWith(client, sportId) {
    return (await q(client, 'SELECT * FROM tournament_stages WHERE sport_id = $1 ORDER BY stage_order, id', [parseInt(sportId, 10)])).rows;
  }

  // Deleting a stage keeps its matches (they become stage-less fixtures with their last round name).
  async deleteStage(id, userId, ip) {
    return tx(async (client) => {
      const res = await q(client, 'DELETE FROM tournament_stages WHERE id = $1 RETURNING *', [id]);
      if (!res.rows[0]) throw { statusCode: 404, message: 'Stage not found' };
      // rank rules pointing at this stage can no longer resolve: drop them, keep any team already placed
      await q(client, `UPDATE matches SET team_a_source = NULL WHERE team_a_source->>'type' = 'rank' AND (team_a_source->>'stage_id')::int = $1`, [id]);
      await q(client, `UPDATE matches SET team_b_source = NULL WHERE team_b_source->>'type' = 'rank' AND (team_b_source->>'stage_id')::int = $1`, [id]);
      await auditService.recordLog({ userId, action: 'DELETE_STAGE', entity: 'STAGE', entityId: id, details: { name: res.rows[0].name }, ipAddress: ip });
      return res.rows[0];
    });
  }

  // Everything the fixture/bracket editor needs for one sport.
  async overview(sportId) {
    const sid = requireInt(sportId, 'sportId');
    const [stages, matches, participantsRes] = await Promise.all([
      this.listStages(sid),
      matchesRepository.getAll({ sportId: sid, includeUnpublished: true }),
      db.query(
        `SELECT p.id, p.team_id, p.full_name, p.role, t.name AS team_name, t.college_name
         FROM participants p
         JOIN teams t ON t.id = p.team_id
         WHERE t.sport_id = $1
         ORDER BY t.name ASC, p.full_name ASC`,
        [sid]
      )
    ]);
    return { stages, matches, participants: participantsRes.rows || [] };
  }

  // ---------- Fixture generation ----------
  /**
   * Creates `count` empty (TBD) matches in a stage.
   * feed: { from_stage_id, outcome: 'winner'|'loser', mode: 'pairs'|'single' } wires the new matches to the
   *   previous stage so winners advance automatically ('pairs': match k takes matches 2k-1 and 2k).
   */
  async generateStage(stageId, body, userId, ip) {
    const count = parseInt(body.count, 10);
    if (!(count >= 1 && count <= 128)) throw { statusCode: 400, message: 'count must be between 1 and 128' };
    return tx(async (client) => {
      const st = (await q(client, 'SELECT * FROM tournament_stages WHERE id = $1 FOR UPDATE', [stageId])).rows[0];
      if (!st) throw { statusCode: 404, message: 'Stage not found' };
      const start = body.base_start ? new Date(body.base_start) : null;
      if (!start || Number.isNaN(start.getTime())) throw { statusCode: 400, message: 'base_start (date and time of the first match) is required' };
      const interval = parseInt(body.interval_minutes ?? 90, 10);

      let sources = [];
      if (body.feed && body.feed.from_stage_id) {
        const outcome = body.feed.outcome === 'loser' ? 'loser' : 'winner';
        const upstream = (await q(client, 'SELECT id FROM matches WHERE stage_id = $1 ORDER BY stage_slot, id', [parseInt(body.feed.from_stage_id, 10)])).rows;
        const mode = body.feed.mode === 'single' ? 'single' : 'pairs';
        for (let k = 0; k < count; k += 1) {
          const picks = mode === 'single' ? [upstream[k]] : [upstream[2 * k], upstream[2 * k + 1]];
          sources.push(picks.map((u) => (u ? { type: outcome, match_id: u.id } : null)));
        }
      }

      let slot = (await q(client, 'SELECT COALESCE(MAX(stage_slot), 0) AS n FROM matches WHERE stage_id = $1', [stageId])).rows[0].n;
      const created = [];
      for (let k = 0; k < count; k += 1) {
        slot += 1;
        const [sa, sb] = sources[k] || [null, null];
        const when = new Date(start.getTime() + k * interval * 60000);
        const res = await q(
          client,
          `INSERT INTO matches (sport_id, stage_id, stage_slot, scheduled_start, venue_id, status, round_name, team_a_source, team_b_source, current_score_a, current_score_b, score_details)
           VALUES ($1,$2,$3,$4,$5,'UPCOMING',$6,$7,$8,'0','0','{}') RETURNING id`,
          [st.sport_id, stageId, slot, when.toISOString(), body.venue_id || null, st.name,
           sa ? JSON.stringify(sa) : null, sb ? JSON.stringify(sb) : null]
        );
        created.push(res.rows[0].id);
      }
      await syncRoundNames(client, stageId);
      // sources may already be decidable (feeders completed earlier)
      for (const id of created) {
        const m = (await q(client, `SELECT id, status, team_a_id, team_b_id, team_a_source, team_b_source FROM matches WHERE id = $1`, [id])).rows[0];
        await advancement.applySources(client, m);
      }
      await auditService.recordLog({ userId, action: 'GENERATE_FIXTURES', entity: 'STAGE', entityId: stageId, details: { count }, ipAddress: ip });
      return { created };
    });
  }

  // Every team plays every other team (once, or twice with rounds=2).
  async generateRoundRobin(stageId, body, userId, ip) {
    const teamIds = [...new Set((body.team_ids || []).map(Number))];
    if (teamIds.length < 2) throw { statusCode: 400, message: 'Choose at least two teams' };
    const rounds = body.rounds === 2 ? 2 : 1;
    const start = body.base_start ? new Date(body.base_start) : null;
    if (!start || Number.isNaN(start.getTime())) throw { statusCode: 400, message: 'base_start is required' };
    const interval = parseInt(body.interval_minutes ?? 90, 10);
    return tx(async (client) => {
      const st = (await q(client, 'SELECT * FROM tournament_stages WHERE id = $1 FOR UPDATE', [stageId])).rows[0];
      if (!st) throw { statusCode: 404, message: 'Stage not found' };
      const teams = (await q(client, 'SELECT id, sport_id FROM teams WHERE id = ANY($1::int[])', [teamIds])).rows;
      if (teams.length !== teamIds.length || teams.some((t) => t.sport_id !== st.sport_id)) {
        throw { statusCode: 400, message: 'All teams must exist and belong to this stage\'s sport' };
      }
      let slot = (await q(client, 'SELECT COALESCE(MAX(stage_slot), 0) AS n FROM matches WHERE stage_id = $1', [stageId])).rows[0].n;
      let i = 0;
      const created = [];
      for (let r = 0; r < rounds; r += 1) {
        for (let a = 0; a < teamIds.length; a += 1) {
          for (let b = a + 1; b < teamIds.length; b += 1) {
            slot += 1;
            const [home, away] = r === 0 ? [teamIds[a], teamIds[b]] : [teamIds[b], teamIds[a]];
            const when = new Date(start.getTime() + i * interval * 60000);
            i += 1;
            const res = await q(
              client,
              `INSERT INTO matches (sport_id, stage_id, stage_slot, team_a_id, team_b_id, scheduled_start, venue_id, status, round_name, current_score_a, current_score_b, score_details)
               VALUES ($1,$2,$3,$4,$5,$6,$7,'UPCOMING',$8,'0','0','{}') RETURNING id`,
              [st.sport_id, stageId, slot, home, away, when.toISOString(), body.venue_id || null, st.name]
            );
            created.push(res.rows[0].id);
          }
        }
      }
      await syncRoundNames(client, stageId);
      await auditService.recordLog({ userId, action: 'GENERATE_ROUND_ROBIN', entity: 'STAGE', entityId: stageId, details: { matches: created.length }, ipAddress: ip });
      return { created };
    });
  }

  // ---------- Match wiring ----------
  /**
   * Sets who plays: a fixed team, TBD (null), or a qualification source for each side.
   * body: { team_a_id, team_b_id, team_a_source, team_b_source, stage_id, stage_slot } (only present keys change)
   */
  async setMatchSlots(matchId, body, userId, ip) {
    const id = await tx(async (client) => {
      const m = (await q(client, 'SELECT * FROM matches WHERE id = $1 FOR UPDATE', [matchId])).rows[0];
      if (!m) throw { statusCode: 404, message: 'Match not found' };
      if (m.status === 'COMPLETED' || m.status === 'LIVE') {
        throw { statusCode: 409, message: 'Reopen the match before changing its teams' };
      }
      const next = {
        team_a_id: m.team_a_id, team_b_id: m.team_b_id, team_a_source: m.team_a_source, team_b_source: m.team_b_source,
        stage_id: m.stage_id, stage_slot: m.stage_slot
      };
      for (const side of ['a', 'b']) {
        const teamKey = `team_${side}_id`;
        const srcKey = `team_${side}_source`;
        if (body[srcKey] !== undefined) {
          const src = advancement.validateSourceShape(body[srcKey]);
          await advancement.assertSourceValid(client, m.id, m.sport_id, src);
          next[srcKey] = src;
          if (src === null && body[teamKey] === undefined) next[teamKey] = null; // removing a rule frees the slot
        }
        if (body[teamKey] !== undefined) {
          const id = body[teamKey] === null || body[teamKey] === '' ? null : parseInt(body[teamKey], 10);
          if (id) {
            const t = (await q(client, 'SELECT sport_id FROM teams WHERE id = $1', [id])).rows[0];
            if (!t || t.sport_id !== m.sport_id) throw { statusCode: 400, message: 'Team not found in this sport' };
          }
          next[teamKey] = id;
          if (body[srcKey] === undefined) next[srcKey] = null; // picking a fixed team replaces the rule
        }
      }
      if (body.stage_id !== undefined) next.stage_id = body.stage_id ? parseInt(body.stage_id, 10) : null;
      if (body.stage_slot !== undefined) next.stage_slot = body.stage_slot ? parseInt(body.stage_slot, 10) : null;
      if (next.team_a_id && next.team_a_id === next.team_b_id) throw { statusCode: 400, message: 'Team A and Team B must be distinct teams' };

      try {
        await q(
          client,
          `UPDATE matches SET team_a_id=$1, team_b_id=$2, team_a_source=$3, team_b_source=$4, stage_id=$5, stage_slot=$6, updated_at=NOW() WHERE id=$7`,
          [next.team_a_id, next.team_b_id, next.team_a_source ? JSON.stringify(next.team_a_source) : null,
           next.team_b_source ? JSON.stringify(next.team_b_source) : null, next.stage_id, next.stage_slot, m.id]
        );
      } catch (err) {
        if (err.code === '23505') throw { statusCode: 409, message: 'Another match already uses that slot in this stage' };
        throw err;
      }
      // sources win over manual values when they can already be resolved
      const fresh = (await q(client, 'SELECT id, status, team_a_id, team_b_id, team_a_source, team_b_source FROM matches WHERE id = $1', [m.id])).rows[0];
      await advancement.applySources(client, fresh);
      if (m.stage_id !== next.stage_id) await syncRoundNames(client, m.stage_id);
      await syncRoundNames(client, next.stage_id);
      await auditService.recordLog({ userId, action: 'SET_MATCH_SLOTS', entity: 'MATCH', entityId: m.id, details: body, ipAddress: ip });
      return m.id;
    });
    return matchesRepository.getById(id);
  }

  async setMatchEntries(matchId, body, userId, ip) {
    const rawEntries = body && (body.entries !== undefined ? body.entries : body.participants);
    if (!Array.isArray(rawEntries)) {
      throw { statusCode: 400, message: 'entries array is required' };
    }
    const id = await tx(async (client) => {
      const m = (await q(client, 'SELECT * FROM matches WHERE id = $1 FOR UPDATE', [matchId])).rows[0];
      if (!m) throw { statusCode: 404, message: 'Match not found' };
      if (m.status === 'COMPLETED' || m.status === 'LIVE') {
        throw { statusCode: 409, message: 'Reopen the match before changing its entries' };
      }
      const resolved = await resolveEntries(client, rawEntries);
      const nextDetails = {
        ...(m.score_details || {}),
        event_type: 'multi',
        entries: resolved
      };
      if (body.event_label !== undefined) nextDetails.event_label = String(body.event_label || '').trim();
      await q(
        client,
        'UPDATE matches SET score_details = $1, updated_at = NOW() WHERE id = $2',
        [JSON.stringify(nextDetails), m.id]
      );
      await auditService.recordLog({ userId, action: 'SET_MATCH_ENTRIES', entity: 'MATCH', entityId: m.id, details: { count: resolved.length }, ipAddress: ip });
      return m.id;
    });
    return matchesRepository.getById(id);
  }

  // ---------- Results ----------
  async completeMatch(matchId, body, userId, ip) {
    const result = await tx(async (client) => {
      const m = (await q(client, 'SELECT m.*, st.format AS stage_format FROM matches m LEFT JOIN tournament_stages st ON st.id = m.stage_id WHERE m.id = $1 FOR UPDATE OF m', [matchId])).rows[0];
      if (!m) throw { statusCode: 404, message: 'Match not found' };

      const incomingEntries = body.entries !== undefined ? body.entries : body.score_details?.entries;
      const existingEntries = Array.isArray(m.score_details?.entries) ? m.score_details.entries : [];
      const isMultiEntry = (!m.team_a_id || !m.team_b_id) && (
        (Array.isArray(incomingEntries) && incomingEntries.length >= 2) ||
        existingEntries.length >= 2
      );

      if (isMultiEntry) {
        const merged = incomingEntries !== undefined
          ? mergeEntryUpdates(existingEntries, incomingEntries)
          : existingEntries;
        const resolved = await resolveEntries(client, merged);
        if (resolved.length < 2) {
          throw { statusCode: 400, message: 'At least 2 entries are required to complete a multi-entry match' };
        }

        if (m.score_details?.applied_awards) {
          await applyAwardsDelta(client, m.score_details.applied_awards, -1, standings);
        }
        const awards = computeAwards(resolved, { awardMedalsByRank: body.award_medals !== false });
        await applyAwardsDelta(client, awards, 1, standings);

        const summary = summarizeEntries(resolved);
        const scoreA = String(body.score_a ?? body.current_score_a ?? summary.scoreA).trim().slice(0, 50);
        const scoreB = String(body.score_b ?? body.current_score_b ?? summary.scoreB).trim().slice(0, 50);
        const details = {
          ...(m.score_details || {}),
          ...(body.score_details || {}),
          event_type: 'multi',
          entries: resolved,
          applied_awards: awards
        };

        await q(
          client,
          `UPDATE matches SET status='COMPLETED', current_score_a=$1, current_score_b=$2, winner_team_id=NULL, score_details=$3,
                  last_score_update=NOW(), updated_at=NOW() WHERE id=$4`,
          [scoreA, scoreB, JSON.stringify(details), m.id]
        );
        await q(
          client,
          `INSERT INTO results (match_id, final_score_a, final_score_b, winner_team_id, is_draw, submitted_by, approved_by, approval_status, remarks, submitted_at, reviewed_at)
           VALUES ($1,$2,$3,NULL,FALSE,$4,$4,'APPROVED',$5,NOW(),NOW())
           ON CONFLICT (match_id) DO UPDATE SET final_score_a=EXCLUDED.final_score_a, final_score_b=EXCLUDED.final_score_b,
             winner_team_id=NULL, is_draw=FALSE, approved_by=EXCLUDED.approved_by,
             approval_status='APPROVED', remarks=EXCLUDED.remarks, reviewed_at=NOW()`,
          [m.id, scoreA, scoreB, userId || null, body.remarks || null]
        );
        return m.id;
      }

      if (!m.team_a_id || !m.team_b_id) throw { statusCode: 400, message: 'Both teams must be decided (not TBD) before a result can be recorded' };

      const scoreA = String(body.score_a ?? body.current_score_a ?? '').trim();
      const scoreB = String(body.score_b ?? body.current_score_b ?? '').trim();
      if (scoreA === '' || scoreB === '') throw { statusCode: 400, message: 'Both scores are required' };

      let winner = null;
      if (body.winner_team_id !== undefined && body.winner_team_id !== null && body.winner_team_id !== '') {
        winner = parseInt(body.winner_team_id, 10);
        if (winner !== m.team_a_id && winner !== m.team_b_id) throw { statusCode: 400, message: 'Winner must be one of the two teams' };
      } else if (body.winner_team_id === undefined || body.winner_team_id === '') {
        const na = parseFloat(scoreA);
        const nb = parseFloat(scoreB);
        if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) winner = na > nb ? m.team_a_id : m.team_b_id;
      }
      const isDraw = winner === null;
      if (isDraw && m.stage_format === 'knockout') {
        throw { statusCode: 400, message: 'Knockout matches need a winner. Select the winning team (e.g. after a shoot-out).' };
      }

      const details = { ...(m.score_details || {}), ...(body.score_details || {}) };
      await q(
        client,
        `UPDATE matches SET status='COMPLETED', current_score_a=$1, current_score_b=$2, winner_team_id=$3, score_details=$4,
                last_score_update=NOW(), updated_at=NOW() WHERE id=$5`,
        [scoreA, scoreB, winner, JSON.stringify(details), m.id]
      );
      await q(
        client,
        `INSERT INTO results (match_id, final_score_a, final_score_b, winner_team_id, is_draw, submitted_by, approved_by, approval_status, remarks, submitted_at, reviewed_at)
         VALUES ($1,$2,$3,$4,$5,$6,$6,'APPROVED',$7,NOW(),NOW())
         ON CONFLICT (match_id) DO UPDATE SET final_score_a=EXCLUDED.final_score_a, final_score_b=EXCLUDED.final_score_b,
           winner_team_id=EXCLUDED.winner_team_id, is_draw=EXCLUDED.is_draw, approved_by=EXCLUDED.approved_by,
           approval_status='APPROVED', remarks=EXCLUDED.remarks, reviewed_at=NOW()`,
        [m.id, scoreA, scoreB, winner, isDraw, userId || null, body.remarks || null]
      );
      await standings.recomputeTeams(client, [m.team_a_id, m.team_b_id]);
      await advancement.propagateFromMatch(client, m.id);
      if (m.stage_format === 'round_robin') await advancement.propagateFromStage(client, m.stage_id);
      return m.id;
    });
    await auditService.recordLog({ userId, action: 'COMPLETE_MATCH', entity: 'MATCH', entityId: result, details: { score: `${body.score_a ?? body.current_score_a}-${body.score_b ?? body.current_score_b}` }, ipAddress: ip });
    return matchesRepository.getById(result);
  }

  async reopenMatch(matchId, body, userId, ip) {
    const status = ['UPCOMING', 'LIVE'].includes(body && body.status) ? body.status : 'UPCOMING';
    const id = await tx(async (client) => {
      const m = (await q(client, 'SELECT m.*, st.format AS stage_format FROM matches m LEFT JOIN tournament_stages st ON st.id = m.stage_id WHERE m.id = $1 FOR UPDATE OF m', [matchId])).rows[0];
      if (!m) throw { statusCode: 404, message: 'Match not found' };
      if (m.status !== 'COMPLETED') throw { statusCode: 400, message: 'Only completed matches can be reopened' };
      if (m.score_details?.applied_awards) {
        await applyAwardsDelta(client, m.score_details.applied_awards, -1, standings);
        const nextDetails = { ...m.score_details };
        delete nextDetails.applied_awards;
        await q(client, `UPDATE matches SET status=$1, winner_team_id=NULL, score_details=$2, updated_at=NOW() WHERE id=$3`, [status, JSON.stringify(nextDetails), m.id]);
      } else {
        await q(client, `UPDATE matches SET status=$1, winner_team_id=NULL, updated_at=NOW() WHERE id=$2`, [status, m.id]);
      }
      await q(client, 'DELETE FROM results WHERE match_id = $1', [m.id]);
      await standings.recomputeTeams(client, [m.team_a_id, m.team_b_id]);
      await advancement.propagateFromMatch(client, m.id);
      if (m.stage_format === 'round_robin') await advancement.propagateFromStage(client, m.stage_id);
      return m.id;
    });
    await auditService.recordLog({ userId, action: 'REOPEN_MATCH', entity: 'MATCH', entityId: id, details: { status }, ipAddress: ip });
    return matchesRepository.getById(id);
  }

  // After any legacy edit (status change, approval): make standings and downstream slots consistent.
  async reconcileMatch(matchId, extraTeamIds = []) {
    return tx(async (client) => {
      const m = (await q(client, 'SELECT m.*, st.format AS stage_format FROM matches m LEFT JOIN tournament_stages st ON st.id = m.stage_id WHERE m.id = $1 FOR UPDATE OF m', [matchId])).rows[0];
      if (!m) return;
      await standings.recomputeTeams(client, [m.team_a_id, m.team_b_id, ...extraTeamIds]);
      await advancement.propagateFromMatch(client, m.id);
      if (m.stage_format === 'round_robin') await advancement.propagateFromStage(client, m.stage_id);
      await syncRoundNames(client, m.stage_id);
    });
  }

  async deleteMatch(matchId, userId, ip) {
    const deleted = await tx(async (client) => {
      const m = (await q(client, 'SELECT m.*, st.format AS stage_format FROM matches m LEFT JOIN tournament_stages st ON st.id = m.stage_id WHERE m.id = $1 FOR UPDATE OF m', [matchId])).rows[0];
      if (!m) throw { statusCode: 404, message: 'Match not found' };
      if (m.score_details?.applied_awards) {
        await applyAwardsDelta(client, m.score_details.applied_awards, -1, standings);
      }
      // slots fed by this match keep any team already placed, but lose the dead rule
      await q(client, `UPDATE matches SET team_a_source = NULL WHERE team_a_source->>'type' IN ('winner','loser') AND (team_a_source->>'match_id')::int = $1`, [m.id]);
      await q(client, `UPDATE matches SET team_b_source = NULL WHERE team_b_source->>'type' IN ('winner','loser') AND (team_b_source->>'match_id')::int = $1`, [m.id]);
      await q(client, 'DELETE FROM matches WHERE id = $1', [m.id]);
      await standings.recomputeTeams(client, [m.team_a_id, m.team_b_id]);
      if (m.stage_format === 'round_robin') await advancement.propagateFromStage(client, m.stage_id);
      await syncRoundNames(client, m.stage_id);
      return m;
    });
    await auditService.recordLog({ userId, action: 'DELETE_MATCH', entity: 'MATCH', entityId: deleted.id, details: { stage_id: deleted.stage_id }, ipAddress: ip });
    return deleted;
  }

  // ---------- Standings admin ----------
  async setTeamTotals(teamId, body, userId, ip) {
    await tx((client) => standings.setTotals(client, teamId, body));
    await auditService.recordLog({ userId, action: 'ADJUST_STANDINGS', entity: 'TEAM', entityId: teamId, details: body, ipAddress: ip });
    return db.query('SELECT t.*, s.name AS sport_name FROM teams t JOIN sports s ON s.id = t.sport_id WHERE t.id = $1', [teamId]).then((r) => r.rows[0]);
  }

  async recalculateStandings(userId, ip) {
    await tx((client) => standings.recomputeAll(client));
    await auditService.recordLog({ userId, action: 'RECALCULATE_STANDINGS', entity: 'LEADERBOARD', entityId: 1, details: {}, ipAddress: ip });
  }

  async resetStandings(body, userId, ip) {
    if (body.confirm !== 'RESET') throw { statusCode: 400, message: 'Type RESET to confirm' };
    const out = await tx((client) => standings.resetStandings(client, { sportId: body.sport_id ? parseInt(body.sport_id, 10) : null }));
    await auditService.recordLog({ userId, action: 'RESET_STANDINGS', entity: 'LEADERBOARD', entityId: 1, details: { sport_id: body.sport_id || 'all', ...out }, ipAddress: ip });
    return out;
  }

  async getRankOverrides() {
    return standings.getRankOverrides(db);
  }

  async setRankOverrides(items, userId, ip) {
    if (!Array.isArray(items)) throw { statusCode: 400, message: 'items must be an array' };
    await tx((client) => standings.setRankOverrides(client, items));
    await auditService.recordLog({ userId, action: 'SET_RANK_OVERRIDES', entity: 'LEADERBOARD', entityId: 1, details: { count: items.length }, ipAddress: ip });
    return standings.getRankOverrides(db);
  }
}

module.exports = new TournamentService();
module.exports.syncRoundNames = syncRoundNames;
module.exports.roundNameFor = roundNameFor;
