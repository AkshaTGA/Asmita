const db = require('../../../database/db');
const matchesRepository = require('../repositories/matches.repository');
const auditService = require('../../audit/services/audit.service');
const tournamentService = require('../../tournament/services/tournament.service');
const { resolveEntries } = require('../utils/multiEntry');

// Forms send '' for "not chosen"; the database wants NULL (e.g. a TBD team).
const NULLABLE_KEYS = ['team_a_id', 'team_b_id', 'venue_id', 'stage_id', 'stage_slot', 'scheduled_end'];
function normalize(data) {
  const out = { ...data };
  for (const k of NULLABLE_KEYS) {
    if (out[k] === '') out[k] = null;
  }
  return out;
}

async function attachResolvedEntries(data, existingDetails = {}) {
  const rawEntries = data.entries !== undefined ? data.entries : data.score_details?.entries;
  if (rawEntries === undefined) return data;
  const resolved = await resolveEntries(db.isMemoryMode ? null : db, rawEntries, db.isMemoryMode ? db.memoryStorage : null);
  const { entries: _ignored, ...rest } = data;
  return {
    ...rest,
    score_details: {
      ...(existingDetails || {}),
      ...(data.score_details || {}),
      event_type: 'multi',
      entries: resolved
    }
  };
}

class MatchesService {
  async getAllMatches(filter) {
    return matchesRepository.getAll(filter);
  }

  // Public callers get 404 for hidden fixtures; admins opt in with includeUnpublished.
  async getMatchById(id, includeUnpublished = false) {
    const match = await matchesRepository.getById(id);
    if (!match || (match.is_published === false && !includeUnpublished)) {
      throw { statusCode: 404, message: 'Match not found' };
    }
    return match;
  }

  async createMatch(rawData, userId, ipAddress, allowOverride = false) {
    const data = await attachResolvedEntries(normalize(rawData));
    if (!data.sport_id || !data.scheduled_start) {
      throw { statusCode: 400, message: 'Sport and scheduled start time are required' };
    }

    // Teams may be undecided (TBD), but two chosen teams must differ.
    if (data.team_a_id && data.team_b_id && parseInt(data.team_a_id, 10) === parseInt(data.team_b_id, 10)) {
      throw { statusCode: 400, message: 'Team A and Team B must be distinct teams' };
    }

    // Schedule conflict check
    if (!allowOverride) {
      const conflict = await matchesRepository.checkConflicts(
        data.venue_id,
        data.team_a_id,
        data.team_b_id,
        data.scheduled_start
      );

      if (conflict.hasConflict) {
        throw {
          statusCode: 409,
          message: `Scheduling Conflict: ${conflict.reason} Provide override flag if intentional.`
        };
      }
    }

    const created = await matchesRepository.create(data);
    if (!db.isMemoryMode && (created.stage_id || created.team_a_source || created.team_b_source)) {
      await tournamentService.reconcileMatch(created.id);
    }

    await auditService.recordLog({
      userId,
      action: 'SCHEDULE_MATCH',
      entity: 'MATCH',
      entityId: created.id,
      details: {
        sport_id: created.sport_id,
        team_a: created.team_a_id,
        team_b: created.team_b_id,
        start: created.scheduled_start
      },
      ipAddress
    });

    return created;
  }

  async updateMatch(id, rawData, userId, ipAddress, allowOverride = false) {
    const existing = await matchesRepository.getById(id);
    if (!existing) {
      throw { statusCode: 404, message: 'Match not found' };
    }
    const rawEntries = rawData.entries !== undefined ? rawData.entries : rawData.score_details?.entries;
    const data = await attachResolvedEntries(normalize(rawData), existing.score_details);

    if (data.scheduled_start && !allowOverride) {
      const conflict = await matchesRepository.checkConflicts(
        data.venue_id || existing.venue_id,
        data.team_a_id || existing.team_a_id,
        data.team_b_id || existing.team_b_id,
        data.scheduled_start,
        id
      );

      if (conflict.hasConflict) {
        throw {
          statusCode: 409,
          message: `Scheduling Conflict: ${conflict.reason}`
        };
      }
    }

    let updated;
    if (db.isMemoryMode) {
      updated = await matchesRepository.update(id, data);
    } else {
      // Results change standings and feed later rounds, so those transitions run transactionally.
      const completing = data.status === 'COMPLETED' && existing.status !== 'COMPLETED';
      const reopening = existing.status === 'COMPLETED' && data.status && data.status !== 'COMPLETED';
      const { status, winner_team_id, ...rest } = data;
      const plain = completing || reopening ? rest : data;
      await matchesRepository.update(id, plain);
      if (completing) {
        updated = await tournamentService.completeMatch(
          id,
          {
            score_a: data.current_score_a ?? existing.current_score_a,
            score_b: data.current_score_b ?? existing.current_score_b,
            winner_team_id,
            entries: rawEntries
          },
          userId,
          ipAddress
        );
      } else if (reopening) {
        updated = await tournamentService.reopenMatch(id, { status }, userId, ipAddress);
      } else {
        await tournamentService.reconcileMatch(id, [existing.team_a_id, existing.team_b_id]);
        updated = await matchesRepository.getById(id);
      }
    }

    await auditService.recordLog({
      userId,
      action: 'UPDATE_MATCH',
      entity: 'MATCH',
      entityId: id,
      details: data,
      ipAddress
    });

    return updated;
  }

  async setMatchEntries(id, body, userId, ipAddress) {
    if (!db.isMemoryMode) {
      return tournamentService.setMatchEntries(parseInt(id, 10), body, userId, ipAddress);
    }
    const existing = await matchesRepository.getById(id);
    if (!existing) {
      throw { statusCode: 404, message: 'Match not found' };
    }
    if (existing.status === 'COMPLETED' || existing.status === 'LIVE') {
      throw { statusCode: 409, message: 'Reopen the match before changing its entries' };
    }
    const rawEntries = body?.entries ?? body?.participants;
    const resolved = await resolveEntries(null, rawEntries, db.memoryStorage);
    const updated = await matchesRepository.update(id, {
      score_details: {
        ...(existing.score_details || {}),
        event_type: 'multi',
        entries: resolved
      }
    });
    await auditService.recordLog({
      userId,
      action: 'SET_MATCH_ENTRIES',
      entity: 'MATCH',
      entityId: parseInt(id, 10),
      details: { count: resolved.length },
      ipAddress
    });
    return matchesRepository.getById(updated.id);
  }

  async deleteMatch(id, userId, ipAddress) {
    if (!db.isMemoryMode) {
      return tournamentService.deleteMatch(parseInt(id, 10), userId, ipAddress);
    }
    const deleted = await matchesRepository.delete(id);
    if (!deleted) {
      throw { statusCode: 404, message: 'Match not found' };
    }

    await auditService.recordLog({
      userId,
      action: 'DELETE_MATCH',
      entity: 'MATCH',
      entityId: id,
      details: { match_id: id },
      ipAddress
    });

    return deleted;
  }
}

module.exports = new MatchesService();
