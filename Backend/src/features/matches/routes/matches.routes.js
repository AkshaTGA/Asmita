const express = require('express');
const router = express.Router();
const matchesController = require('../controllers/matches.controller');
const { authenticate, optionalAuthenticate, requireAdmin } = require('../../../middleware/auth.middleware');

// Public access
router.get('/', optionalAuthenticate, matchesController.getAllMatches);
router.get('/:id', optionalAuthenticate, matchesController.getMatchById);

// Protected admin access: ADMIN
router.post('/', authenticate, requireAdmin, matchesController.createMatch);
router.put('/:id', authenticate, requireAdmin, matchesController.updateMatch);
router.put('/:id/entries', authenticate, requireAdmin, matchesController.setMatchEntries);
router.delete('/:id', authenticate, requireAdmin, matchesController.deleteMatch);

module.exports = router;
