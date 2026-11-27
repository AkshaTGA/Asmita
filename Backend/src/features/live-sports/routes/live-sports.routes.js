const express = require('express');
const router = express.Router();
const liveSportsController = require('../controllers/live-sports.controller');
const { authenticate, requireAdmin } = require('../../../middleware/auth.middleware');

// Public live feed
router.get('/', liveSportsController.getLiveMatches);

// Protected score update: Admin
router.put('/:id/score', authenticate, requireAdmin, liveSportsController.updateScore);

// Protected match status transition: Admin
router.put('/:id/status', authenticate, requireAdmin, liveSportsController.updateStatus);

module.exports = router;
