const tournamentService = require('../../tournament/services/tournament.service');
const resultsRepository = require('../repositories/results.repository');
const matchesRepository = require('../../matches/repositories/matches.repository');
const teamsRepository = require('../../teams/repositories/teams.repository');
const auditService = require('../../audit/services/audit.service');
const db = require('../../../database/db');
const leaderboardRepository = require('../../leaderboard/repositories/leaderboard.repository');

class ResultsService {
  async getAllResults(filter) {
    return resultsRepository.getAll(filter);
  }

  async getResultById(id) {
    const res = await resultsRepository.getById(id);
    if (!res) {
      throw { statusCode: 404, message: 'Result not found' };
    }
    return res;
  }

  async submitResult(data, userId, ipAddress) {
    const { match_id, final_score_a, final_score_b, winner_team_id, is_draw, remarks } = data;

    if (!match_id || final_score_a === undefined || final_score_b === undefined) {
      throw { statusCode: 400, message: 'match_id, final_score_a, and final_score_b are required' };
    }

    const match = await matchesRepository.getById(match_id);
    if (!match) {
      throw { statusCode: 404, message: 'Match not found' };
    }

    const existingResult = await resultsRepository.findByMatchId(match_id);
    if (existingResult) {
      throw { statusCode: 409, message: 'Result has already been submitted for this match. Await review or contact approver.' };
    }

    const created = await resultsRepository.create({
      match_id,
      final_score_a: String(final_score_a),
      final_score_b: String(final_score_b),
      winner_team_id: is_draw ? null : (winner_team_id ? parseInt(winner_team_id, 10) : null),
      is_draw: Boolean(is_draw),
      submitted_by: userId,
      approval_status: 'PENDING',
      remarks
    });

    await auditService.recordLog({
      userId,
      action: 'SUBMIT_RESULT',
      entity: 'RESULT',
      entityId: created.id,
      details: { match_id, final_score_a, final_score_b, status: 'PENDING' },
      ipAddress
    });

    return created;
  }

  async reviewResult(id, { approval_status, remarks }, userId, ipAddress) {
    if (!['APPROVED', 'REJECTED'].includes(approval_status)) {
      throw { statusCode: 400, message: "approval_status must be either 'APPROVED' or 'REJECTED'" };
    }

    const existing = await resultsRepository.getById(id);
    if (!existing) {
      throw { statusCode: 404, message: 'Result record not found' };
    }

    const reviewed = await resultsRepository.updateApproval(id, {
      approval_status,
      approved_by: userId,
      remarks
    });

    // If APPROVED, update match status and team points
    if (approval_status === 'APPROVED' && !db.isMemoryMode) {
      // Standings are derived from completed matches (plus manual adjustments); winners advance automatically.
      await tournamentService.completeMatch(
        existing.match_id,
        {
          score_a: existing.final_score_a,
          score_b: existing.final_score_b,
          winner_team_id: existing.is_draw ? null : existing.winner_team_id,
          remarks
        },
        userId,
        ipAddress
      );
    } else if (approval_status === 'APPROVED') {
      const match = await matchesRepository.getById(existing.match_id);
      if (match) {
        await matchesRepository.update(match.id, {
          status: 'COMPLETED',
          current_score_a: existing.final_score_a,
          current_score_b: existing.final_score_b,
          winner_team_id: existing.winner_team_id
        });

        // Recalculate team points based on active rules
        const activeRule = db.memoryStorage.leaderboard_rules.find(r => r.is_active) || {
          win_points: 3,
          draw_points: 1,
          loss_points: 0
        };

        const teamA = await teamsRepository.getById(match.team_a_id);
        const teamB = await teamsRepository.getById(match.team_b_id);

        if (teamA && teamB) {
          if (existing.is_draw) {
            await teamsRepository.update(teamA.id, {
              matches_played: (teamA.matches_played || 0) + 1,
              draws: (teamA.draws || 0) + 1,
              points: (teamA.points || 0) + activeRule.draw_points
            });
            await teamsRepository.update(teamB.id, {
              matches_played: (teamB.matches_played || 0) + 1,
              draws: (teamB.draws || 0) + 1,
              points: (teamB.points || 0) + activeRule.draw_points
            });
          } else if (existing.winner_team_id === teamA.id) {
            await teamsRepository.update(teamA.id, {
              matches_played: (teamA.matches_played || 0) + 1,
              wins: (teamA.wins || 0) + 1,
              points: (teamA.points || 0) + activeRule.win_points
            });
            await teamsRepository.update(teamB.id, {
              matches_played: (teamB.matches_played || 0) + 1,
              losses: (teamB.losses || 0) + 1
            });
          } else if (existing.winner_team_id === teamB.id) {
            await teamsRepository.update(teamB.id, {
              matches_played: (teamB.matches_played || 0) + 1,
              wins: (teamB.wins || 0) + 1,
              points: (teamB.points || 0) + activeRule.win_points
            });
            await teamsRepository.update(teamA.id, {
              matches_played: (teamA.matches_played || 0) + 1,
              losses: (teamA.losses || 0) + 1
            });
          }
        }
      }
    }

    await auditService.recordLog({
      userId,
      action: `RESULT_${approval_status}`,
      entity: 'RESULT',
      entityId: id,
      details: { approval_status, remarks },
      ipAddress
    });

    return reviewed;
  }
}

module.exports = new ResultsService();
