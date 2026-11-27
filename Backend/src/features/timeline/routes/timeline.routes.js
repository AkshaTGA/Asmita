const express = require('express');
const router = express.Router();
const timelineController = require('../controllers/timeline.controller');
const { authenticate, requireAdmin } = require('../../../middleware/auth.middleware');

// Public access
router.get('/', timelineController.getEvents);
router.get('/:id', timelineController.getEventById);

// Admin controls
router.post('/', authenticate, requireAdmin, timelineController.createEvent);
router.put('/:id', authenticate, requireAdmin, timelineController.updateEvent);
router.delete('/:id', authenticate, requireAdmin, timelineController.deleteEvent);

module.exports = router;
