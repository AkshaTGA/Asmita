const express = require('express');
const router = express.Router();
const c = require('../controllers/tournament.controller');
const { authenticate, requireAdmin } = require('../../../middleware/auth.middleware');

// Tournament management is administrator-only.
router.use(authenticate, requireAdmin);

// Stages (any number, any names, any order, per sport)
router.get('/stages', c.listStages);
router.post('/stages', c.createStage);
router.put('/stages/:id', c.updateStage);
router.delete('/stages/:id', c.deleteStage);
router.put('/sports/:sportId/stages/order', c.reorderStages);
router.post('/stages/:id/generate', c.generateStage);
router.post('/stages/:id/round-robin', c.generateRoundRobin);

// Fixture / bracket editor
router.get('/overview', c.overview);
router.put('/matches/:id/slots', c.setMatchSlots);
router.put('/matches/:id/entries', c.setMatchEntries);
router.put('/matches/:id/complete', c.completeMatch);
router.put('/matches/:id/reopen', c.reopenMatch);
router.delete('/matches/:id', c.deleteMatch);

// Standings
router.put('/teams/:id/totals', c.setTeamTotals);
router.post('/standings/recalculate', c.recalculateStandings);
router.post('/standings/reset', c.resetStandings);
router.get('/standings/rank-overrides', c.getRankOverrides);
router.put('/standings/rank-overrides', c.setRankOverrides);

module.exports = router;
