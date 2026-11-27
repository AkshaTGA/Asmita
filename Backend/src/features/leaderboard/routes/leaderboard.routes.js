const express = require('express');
const router = express.Router();
const leaderboardController = require('../controllers/leaderboard.controller');
const { authenticate, requireAdmin } = require('../../../middleware/auth.middleware');

// Public endpoints
router.get('/', leaderboardController.getOverallLeaderboard);
router.get('/sport/:sportId', leaderboardController.getSportLeaderboard);
router.get('/rules', leaderboardController.getAllRules);
router.get('/users', leaderboardController.getUsersLeaderboard);

// Admin controls for user points and tier management
router.patch('/users/:id/points', authenticate, requireAdmin, leaderboardController.adjustUserPoints);
router.post('/users/:id/points', authenticate, requireAdmin, leaderboardController.adjustUserPoints);
router.patch('/users/:id/tier', authenticate, requireAdmin, leaderboardController.updateUserTier);
router.post('/users/:id/tier', authenticate, requireAdmin, leaderboardController.updateUserTier);
router.patch('/users/:id/standing', authenticate, requireAdmin, leaderboardController.updateUserStanding);

// Team standings (team points/rank) and participant standings (individual points/rank) are edited separately.
router.get('/participants', authenticate, requireAdmin, leaderboardController.getParticipantStandingsAdmin);
router.patch('/participants/:id', authenticate, requireAdmin, leaderboardController.updateParticipantStanding);
router.patch('/teams/:id/standing', authenticate, requireAdmin, leaderboardController.updateTeamStanding);

// Admin controls for entries & rules (strictly requires server-side admin authentication)
router.get('/entries', authenticate, requireAdmin, leaderboardController.getEntries);
router.post('/entries', authenticate, requireAdmin, leaderboardController.createEntry);
router.put('/entries/:id', authenticate, requireAdmin, leaderboardController.updateEntry);
router.delete('/entries/:id', authenticate, requireAdmin, leaderboardController.deleteEntry);
router.post('/recalculate', authenticate, requireAdmin, leaderboardController.recalculateRankings);
router.put('/rules/:id', authenticate, requireAdmin, leaderboardController.updateRule);

module.exports = router;
