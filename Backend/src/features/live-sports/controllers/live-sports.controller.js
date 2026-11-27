const liveSportsService = require('../services/live-sports.service');

class LiveSportsController {
  async getLiveMatches(req, res, next) {
    try {
      const { sportId } = req.query;
      const liveMatches = await liveSportsService.getLiveMatches(sportId);
      res.json({
        success: true,
        count: liveMatches.length,
        demoNotice: 'Live dashboard sample feed. Only matches with stored status LIVE appear here.',
        data: liveMatches
      });
    } catch (err) {
      next(err);
    }
  }

  async updateScore(req, res, next) {
    try {
      const match = await liveSportsService.updateLiveScore(
        req.params.id,
        req.body,
        req.user.id,
        req.ip
      );
      res.json({
        success: true,
        message: 'Live score updated and broadcasted successfully',
        data: match
      });
    } catch (err) {
      next(err);
    }
  }

  async updateStatus(req, res, next) {
    try {
      const { status, winnerTeamId } = req.body;
      const match = await liveSportsService.updateMatchStatus(
        req.params.id,
        status,
        req.user.id,
        req.ip,
        winnerTeamId
      );
      res.json({
        success: true,
        message: `Match status updated to ${status}`,
        data: match
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new LiveSportsController();
