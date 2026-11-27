const express = require('express');
const router = express.Router();
const teamsController = require('../controllers/teams.controller');
const { authenticate, optionalAuthenticate, requireAdmin } = require('../../../middleware/auth.middleware');

// Public access
router.get('/', optionalAuthenticate, teamsController.getAllTeams);
router.get('/participants/all', teamsController.getAllParticipants);
router.get('/:id', optionalAuthenticate, teamsController.getTeamById);
router.get('/:id/participants', teamsController.getParticipantsByTeam);

// Protected admin access: ADMIN
router.post('/', authenticate, requireAdmin, teamsController.createTeam);
router.put('/:id', authenticate, requireAdmin, teamsController.updateTeam);
router.delete('/:id', authenticate, requireAdmin, teamsController.deleteTeam);

// Registration & participant management
router.put('/:id/status', authenticate, requireAdmin, teamsController.updateRegistrationStatus);
router.patch('/:id/status', authenticate, requireAdmin, teamsController.updateRegistrationStatus);
router.post('/:id/participants', authenticate, requireAdmin, teamsController.addParticipant);
router.put('/:id/participants/:participantId', authenticate, requireAdmin, teamsController.updateParticipant);
router.delete('/:id/participants/:participantId', authenticate, requireAdmin, teamsController.deleteParticipant);
router.put('/participants/:participantId', authenticate, requireAdmin, teamsController.updateParticipant);
router.delete('/participants/:participantId', authenticate, requireAdmin, teamsController.deleteParticipant);

module.exports = router;
