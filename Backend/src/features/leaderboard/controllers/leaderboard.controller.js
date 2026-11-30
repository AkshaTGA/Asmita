const leaderboardService = require('../services/leaderboard.service');

class LeaderboardController {
  async getOverallLeaderboard(req, res, next) {
    try {
      const data = await leaderboardService.getOverallLeaderboard();
      res.json({
        success: true,
        data
      });
    } catch (err) {
      next(err);
    }
  }

  async getSportLeaderboard(req, res, next) {
    try {
      const data = await leaderboardService.getSportLeaderboard(req.params.sportId);
      res.json({
        success: true,
        data
      });
    } catch (err) {
      next(err);
    }
  }

  async getAllRules(req, res, next) {
    try {
      const rules = await leaderboardService.getAllRules();
      res.json({
        success: true,
        data: rules
      });
    } catch (err) {
      next(err);
    }
  }

  async updateRule(req, res, next) {
    try {
      const rule = await leaderboardService.updateRule(
        req.params.id,
        req.body,
        req.user.id,
        req.ip
      );
      res.json({
        success: true,
        message: 'Tournament scoring rules updated successfully',
        data: rule
      });
    } catch (err) {
      next(err);
    }
  }

  async getEntries(req, res, next) {
    try {
      const data = await leaderboardService.getEntries();
      res.json({ success: true, count: data.length, data });
    } catch (err) {
      next(err);
    }
  }

  async createEntry(req, res, next) {
    try {
      const data = await leaderboardService.createEntry(req.body, req.user?.id, req.ip);
      res.status(201).json({ success: true, message: 'Leaderboard entry created successfully', data });
    } catch (err) {
      next(err);
    }
  }

  async updateEntry(req, res, next) {
    try {
      const data = await leaderboardService.updateEntry(req.params.id, req.body, req.user?.id, req.ip);
      res.json({ success: true, message: 'Leaderboard entry updated successfully', data });
    } catch (err) {
      next(err);
    }
  }

  async deleteEntry(req, res, next) {
    try {
      const data = await leaderboardService.deleteEntry(req.params.id, req.user?.id, req.ip);
      res.json({ success: true, message: 'Leaderboard entry deleted successfully', data });
    } catch (err) {
      next(err);
    }
  }

  async recalculateRankings(req, res, next) {
    try {
      const data = await leaderboardService.recalculateRankings(req.user?.id, req.ip);
      res.json({ success: true, message: 'Leaderboard rankings recalculated successfully', data });
    } catch (err) {
      next(err);
    }
  }

  // --- User Leaderboard Endpoints ---
  async getUsersLeaderboard(req, res, next) {
    try {
      const data = await leaderboardService.getUsersLeaderboard();
      res.json({ success: true, count: data.length, data });
    } catch (err) {
      next(err);
    }
  }

  async adjustUserPoints(req, res, next) {
    try {
      const data = await leaderboardService.adjustUserPoints(
        req.params.id,
        req.body,
        req.user?.id ?? null,
        req.ip
      );
      res.json({
        success: true,
        message: 'User points adjusted and persisted successfully',
        data
      });
    } catch (err) {
      next(err);
    }
  }

  async updateUserTier(req, res, next) {
    try {
      const data = await leaderboardService.updateUserTier(
        req.params.id,
        req.body,
        req.user?.id ?? null,
        req.ip
      );
      res.json({
        success: true,
        message: 'User tier updated and persisted successfully',
        data
      });
    } catch (err) {
      next(err);
    }
  }

  async getParticipantStandingsAdmin(req, res, next) {
    try {
      res.json({ success: true, data: await leaderboardService.getParticipantStandingsAdmin() });
    } catch (err) {
      next(err);
    }
  }

  async updateParticipantStanding(req, res, next) {
    try {
      const data = await leaderboardService.updateParticipantStanding(req.params.id, req.body, req.user?.id, req.ip);
      res.json({ success: true, message: 'Participant standing updated', data });
    } catch (err) {
      next(err);
    }
  }

  async updateTeamStanding(req, res, next) {
    try {
      const data = await leaderboardService.updateTeamStanding(req.params.id, req.body, req.user?.id, req.ip);
      res.json({ success: true, message: 'Team standing updated', data });
    } catch (err) {
      next(err);
    }
  }

  async updateUserStanding(req, res, next) {
    try {
      const data = await leaderboardService.updateUserStanding(
        req.params.id,
        req.body,
        req.user?.id ?? null,
        req.ip
      );
      res.json({
        success: true,
        message: 'User standing updated and persisted successfully',
        data
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new LeaderboardController();
