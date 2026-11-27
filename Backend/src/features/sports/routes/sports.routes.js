const express = require('express');
const router = express.Router();
const sportsController = require('../controllers/sports.controller');
const { authenticate, requireAdmin } = require('../../../middleware/auth.middleware');

// Public access
router.get('/', sportsController.getAllSports);
router.get('/:id', sportsController.getSportById);

// Protected admin access: ADMIN
router.post('/', authenticate, requireAdmin, sportsController.createSport);
router.put('/:id', authenticate, requireAdmin, sportsController.updateSport);
router.delete('/:id', authenticate, requireAdmin, sportsController.deleteSport);

module.exports = router;
