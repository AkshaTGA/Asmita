const express = require('express');
const router = express.Router();
const accommodationController = require('../controllers/accommodation.controller');
const { authenticate, optionalAuthenticate, requireAdmin } = require('../../../middleware/auth.middleware');

// Public endpoints
router.get('/overview', accommodationController.getOverview);
router.get('/blocks', optionalAuthenticate, accommodationController.getAllBlocks);
router.get('/blocks/:id', accommodationController.getBlockById);
router.get('/steps', optionalAuthenticate, accommodationController.getAllSteps);
router.get('/steps/:id', accommodationController.getStepById);

// Admin controls
router.post('/blocks', authenticate, requireAdmin, accommodationController.createBlock);
router.put('/blocks/:id', authenticate, requireAdmin, accommodationController.updateBlock);
router.delete('/blocks/:id', authenticate, requireAdmin, accommodationController.deleteBlock);

router.post('/steps', authenticate, requireAdmin, accommodationController.createStep);
router.put('/steps/:id', authenticate, requireAdmin, accommodationController.updateStep);
router.delete('/steps/:id', authenticate, requireAdmin, accommodationController.deleteStep);

module.exports = router;
