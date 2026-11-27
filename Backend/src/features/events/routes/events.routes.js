const express = require('express');
const router = express.Router();
const eventsController = require('../controllers/events.controller');
const { authenticate, optionalAuthenticate, requireAdmin } = require('../../../middleware/auth.middleware');

// Public access for general events & schedules
router.get('/', optionalAuthenticate, eventsController.getAllEvents);
router.get('/schedules', optionalAuthenticate, eventsController.getAllSchedules);
router.get('/:id', eventsController.getEventById);
router.get('/:eventId/schedules', optionalAuthenticate, eventsController.getAllSchedules);

// Admin controls for general events
router.post('/', authenticate, requireAdmin, eventsController.createEvent);
router.put('/:id', authenticate, requireAdmin, eventsController.updateEvent);
router.delete('/:id', authenticate, requireAdmin, eventsController.deleteEvent);

// Admin controls for general event schedules
router.post('/schedules', authenticate, requireAdmin, eventsController.createSchedule);
router.post('/:eventId/schedules', authenticate, requireAdmin, eventsController.createSchedule);
router.put('/schedules/:id', authenticate, requireAdmin, eventsController.updateSchedule);
router.delete('/schedules/:id', authenticate, requireAdmin, eventsController.deleteSchedule);

module.exports = router;
