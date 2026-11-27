const db = require('../../../database/db');
const tournamentService = require('../../tournament/services/tournament.service');
const matchesRepository = require('../../matches/repositories/matches.repository');
const auditService = require('../../audit/services/audit.service');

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
      throw {
        statusCode: 400,
        message: `Cannot update score: Match status is '${existing.status}'. Match must be LIVE to update scores.`
      };
    }

    const { current_score_a, current_score_b, score_details } = scoreData;

    if (current_score_a === undefined || current_score_b === undefined) {
      throw { statusCode: 400, message: 'current_score_a and current_score_b are required' };
    }

    // Persist to database
    const updated = await matchesRepository.update(targetId, {
      current_score_a: String(current_score_a),
      current_score_b: String(current_score_b),
      score_details: score_details || existing.score_details,
      last_score_update: new Date().toISOString()
    });

    const fullMatch = await matchesRepository.getById(targetId);

    // Record audit log
    await auditService.recordLog({
      userId,
      action: 'UPDATE_LIVE_SCORE',
      entity: 'MATCH',
      entityId: targetId,
      details: {
        scoreA: current_score_a,
        scoreB: current_score_b,
        scoreDetails: score_details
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
