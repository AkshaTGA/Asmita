const { isAdminUser } = require('../../../middleware/auth.middleware');
const matchesService = require('../services/matches.service');

class MatchesController {
  async getAllMatches(req, res, next) {
    try {
      const { sportId, venueId, status, stageId } = req.query;
      const includeUnpublished = req.query.includeUnpublished === 'true' && isAdminUser(req.user);
      const matches = await matchesService.getAllMatches({ sportId, venueId, status, stageId, includeUnpublished });
      res.json({
        success: true,
        count: matches.length,
        data: matches
      });
    } catch (err) {
      next(err);
    }
  }

  async getMatchById(req, res, next) {
    try {
      const includeUnpublished = req.query.includeUnpublished === 'true' && isAdminUser(req.user);
      const match = await matchesService.getMatchById(req.params.id, includeUnpublished);
      res.json({
        success: true,
        data: match
      });
    } catch (err) {
      next(err);
    }
  }

  async createMatch(req, res, next) {
    try {
      const allowOverride = req.body.allowOverride === true;
      const match = await matchesService.createMatch(
        req.body,
        req.user ? req.user.id : null,
        req.ip,
        allowOverride
      );
      res.status(201).json({
        success: true,
        message: 'Match fixture created successfully',
        data: match
      });
    } catch (err) {
      next(err);
    }
  }

  async updateMatch(req, res, next) {
    try {
      const allowOverride = req.body.allowOverride === true;
      const match = await matchesService.updateMatch(
        req.params.id,
        req.body,
        req.user ? req.user.id : null,
        req.ip,
        allowOverride
      );
      res.json({
        success: true,
        message: 'Match fixture updated successfully',
        data: match
      });
    } catch (err) {
      next(err);
    }
  }

  async setMatchEntries(req, res, next) {
    try {
      const match = await matchesService.setMatchEntries(
        req.params.id,
        req.body,
        req.user ? req.user.id : null,
        req.ip
      );
      res.json({
        success: true,
        message: 'Match entries updated successfully',
        data: match
      });
    } catch (err) {
      next(err);
    }
  }

  async deleteMatch(req, res, next) {
    try {
      const match = await matchesService.deleteMatch(
        req.params.id,
        req.user ? req.user.id : null,
        req.ip
      );
      res.json({
        success: true,
        message: 'Match fixture removed successfully',
        data: match
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new MatchesController();
