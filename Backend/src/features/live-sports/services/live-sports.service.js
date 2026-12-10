const db = require('../../../database/db');
const tournamentService = require('../../tournament/services/tournament.service');
const matchesRepository = require('../../matches/repositories/matches.repository');
const auditService = require('../../audit/services/audit.service');
const { mergeEntryUpdates, resolveEntries, summarizeEntries } = require('../../matches/utils/multiEntry');

class LiveSportsService {
  async getLiveMatches(sportId = null) {
    const matches = await matchesRepository.getAll({
      status: 'LIVE',
      sportId: sportId ? parseInt(sportId, 10) : undefined
    });
    return matches;
  }

  async updateLiveScore(matchId, scoreData, userId, ipAddress) {
    const targetId = parseInt(matchId, 10);
    const existing = await matchesRepository.getById(targetId);

    if (!existing) {
      throw { statusCode: 404, message: 'Match not found' };
    }

    if (existing.status !== 'LIVE') {
      if (!(scoreData.auto_live === true && existing.status === 'UPCOMING')) {
        throw {
          statusCode: 400,
          message: `Cannot update score: Match status is '${existing.status}'. Match must be LIVE to update scores.`
        };
      }
    }

    const { current_score_a, current_score_b, delta_a, delta_b, score_details, entries, auto_live } = scoreData;
    const incomingEntries = entries !== undefined ? entries : score_details?.entries;
    const existingEntries = Array.isArray(existing.score_details?.entries) ? existing.score_details.entries : [];

    let nextDetails = score_details ? { ...(existing.score_details || {}), ...score_details } : existing.score_details;
    let nextScoreA = current_score_a;
    let nextScoreB = current_score_b;

    if (delta_a !== undefined || delta_b !== undefined) {
      const baseA = parseInt(existing.current_score_a, 10) || 0;
      const baseB = parseInt(existing.current_score_b, 10) || 0;
      const dA = delta_a !== undefined ? parseInt(delta_a, 10) : 0;
      const dB = delta_b !== undefined ? parseInt(delta_b, 10) : 0;
      if (Number.isNaN(dA) || Number.isNaN(dB)) {
        throw { statusCode: 400, message: 'delta_a and delta_b must be integers' };
      }
      if (nextScoreA === undefined) nextScoreA = String(Math.max(0, baseA + dA));
      if (nextScoreB === undefined) nextScoreB = String(Math.max(0, baseB + dB));
    }

    if (incomingEntries !== undefined) {
      const merged = mergeEntryUpdates(existingEntries, incomingEntries);
      const resolved = await resolveEntries(db.isMemoryMode ? null : db, merged, db.isMemoryMode ? db.memoryStorage : null);
      nextDetails = { ...(nextDetails || {}), event_type: 'multi', entries: resolved };
      if (nextScoreA === undefined || nextScoreB === undefined) {
        const summary = summarizeEntries(resolved);
        if (nextScoreA === undefined) nextScoreA = summary.scoreA;
        if (nextScoreB === undefined) nextScoreB = summary.scoreB;
      }
    } else if (nextScoreA === undefined && nextScoreB === undefined) {
      throw { statusCode: 400, message: 'current_score_a/current_score_b, delta_a/delta_b, or entries is required' };
    } else {
      if (nextScoreA === undefined) nextScoreA = existing.current_score_a ?? '0';
      if (nextScoreB === undefined) nextScoreB = existing.current_score_b ?? '0';
    }

    // Persist to database
    const updatePatch = {
      current_score_a: String(nextScoreA),
      current_score_b: String(nextScoreB),
      score_details: nextDetails,
      last_score_update: new Date().toISOString()
    };
    if (auto_live === true && existing.status === 'UPCOMING') {
      updatePatch.status = 'LIVE';
    }
    const updated = await matchesRepository.update(targetId, updatePatch);

    const fullMatch = await matchesRepository.getById(targetId);

    // Record audit log
    await auditService.recordLog({
      userId,
      action: 'UPDATE_LIVE_SCORE',
      entity: 'MATCH',
      entityId: targetId,
      details: {
        scoreA: nextScoreA,
        scoreB: nextScoreB,
        scoreDetails: nextDetails
      },
      ipAddress
    });

    return fullMatch;
  }

  async updateMatchStatus(matchId, newStatus, userId, ipAddress, winnerTeamId = null) {
    const targetId = parseInt(matchId, 10);
    const validStatuses = ['UPCOMING', 'LIVE', 'COMPLETED', 'POSTPONED', 'CANCELLED'];

    if (!validStatuses.includes(newStatus)) {
      throw { statusCode: 400, message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` };
    }

    const existing = await matchesRepository.getById(targetId);
    if (!existing) {
      throw { statusCode: 404, message: 'Match not found' };
    }

    if (!db.isMemoryMode) {
      // Completing/reopening changes standings and feeds later rounds: use the transactional engine.
      if (newStatus === 'COMPLETED') {
        return tournamentService.completeMatch(
          targetId,
          { score_a: existing.current_score_a, score_b: existing.current_score_b, winner_team_id: winnerTeamId || undefined },
          userId,
          ipAddress
        );
      }
      if (existing.status === 'COMPLETED') {
        return tournamentService.reopenMatch(targetId, { status: newStatus }, userId, ipAddress);
      }
    }

    const updated = await matchesRepository.update(targetId, {
      status: newStatus,
      winner_team_id: winnerTeamId || existing.winner_team_id
    });

    const fullMatch = await matchesRepository.getById(targetId);

    await auditService.recordLog({
      userId,
      action: 'UPDATE_MATCH_STATUS',
      entity: 'MATCH',
      entityId: targetId,
      details: { previousStatus: existing.status, newStatus, winnerTeamId },
      ipAddress
    });

    return fullMatch;
  }
}

module.exports = new LiveSportsService();
