const { isAdminUser } = require('../../../middleware/auth.middleware');
const teamsService = require('../services/teams.service');

class TeamsController {
  async getAllTeams(req, res, next) {
    try {
      const { sportId } = req.query;
      const includeUnpublished = req.query.includeUnpublished === 'true' && isAdminUser(req.user);
      const teams = await teamsService.getAllTeams({ sportId, includeUnpublished });
      res.json({
        success: true,
        count: teams.length,
        data: teams
      });
    } catch (err) {
      next(err);
    }
  }

  async getTeamById(req, res, next) {
    try {
      const includeUnpublished = req.query.includeUnpublished === 'true' && isAdminUser(req.user);
      const team = await teamsService.getVisibleTeamById(req.params.id, includeUnpublished);
      res.json({
        success: true,
        data: team
      });
    } catch (err) {
      next(err);
    }
  }

  async createTeam(req, res, next) {
    try {
      const team = await teamsService.createTeam(
        req.body,
        req.user ? req.user.id : null,
        req.ip
      );
      res.status(201).json({
        success: true,
        message: 'Team registered successfully',
        data: team
      });
    } catch (err) {
      next(err);
    }
  }

  async updateTeam(req, res, next) {
    try {
      const team = await teamsService.updateTeam(
        req.params.id,
        req.body,
        req.user ? req.user.id : null,
        req.ip
      );
      res.json({
        success: true,
        message: 'Team updated successfully',
        data: team
      });
    } catch (err) {
      next(err);
    }
  }

  async deleteTeam(req, res, next) {
    try {
      const team = await teamsService.deleteTeam(
        req.params.id,
        req.user ? req.user.id : null,
        req.ip
      );
      res.json({
        success: true,
        message: 'Team deleted successfully',
        data: team
      });
    } catch (err) {
      next(err);
    }
  }

  async getParticipantsByTeam(req, res, next) {
    try {
      const list = await teamsService.getParticipantsByTeam(req.params.id);
      res.json({ success: true, count: list.length, data: list });
    } catch (err) {
      next(err);
    }
  }

  async getAllParticipants(req, res, next) {
    try {
      const list = await teamsService.getAllParticipants();
      res.json({ success: true, count: list.length, data: list });
    } catch (err) {
      next(err);
    }
  }

  async addParticipant(req, res, next) {
    try {
      const p = await teamsService.addParticipant(req.params.id, req.body, req.user?.id, req.ip);
      res.status(201).json({ success: true, message: 'Participant added', data: p });
    } catch (err) {
      next(err);
    }
  }

  async updateParticipant(req, res, next) {
    try {
      const p = await teamsService.updateParticipant(req.params.participantId, req.body, req.user?.id, req.ip);
      res.json({ success: true, message: 'Participant updated', data: p });
    } catch (err) {
      next(err);
    }
  }

  async deleteParticipant(req, res, next) {
    try {
      const p = await teamsService.deleteParticipant(req.params.participantId, req.user?.id, req.ip);
      res.json({ success: true, message: 'Participant deleted', data: p });
    } catch (err) {
      next(err);
    }
  }

  async updateRegistrationStatus(req, res, next) {
    try {
      const status = req.body.status || req.body.registration_status;
      const team = await teamsService.updateRegistrationStatus(req.params.id, status, req.user?.id, req.ip);
      res.json({ success: true, message: 'Registration status updated', data: team });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new TeamsController();
