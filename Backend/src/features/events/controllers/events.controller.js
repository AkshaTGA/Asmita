const { isAdminUser } = require('../../../middleware/auth.middleware');
const eventsService = require('../services/events.service');

class EventsController {
  async getAllEvents(req, res, next) {
    try {
      const includeUnpublished = req.query.includeUnpublished === 'true' && isAdminUser(req.user);
      const events = await eventsService.getAllEvents(includeUnpublished);
      res.json({
        success: true,
        count: events.length,
        data: events
      });
    } catch (err) {
      next(err);
    }
  }

  async getEventById(req, res, next) {
    try {
      const event = await eventsService.getEventById(req.params.id);
      res.json({
        success: true,
        data: event
      });
    } catch (err) {
      next(err);
    }
  }

  async createEvent(req, res, next) {
    try {
      const event = await eventsService.createEvent(
        req.body,
        req.user?.id ?? null,
        req.ip
      );
      res.status(201).json({
        success: true,
        message: 'Event created and persisted successfully',
        data: event
      });
    } catch (err) {
      next(err);
    }
  }

  async updateEvent(req, res, next) {
    try {
      const event = await eventsService.updateEvent(
        req.params.id,
        req.body,
        req.user?.id ?? null,
        req.ip
      );
      res.json({
        success: true,
        message: 'Event updated and persisted successfully',
        data: event
      });
    } catch (err) {
      next(err);
    }
  }

  async deleteEvent(req, res, next) {
    try {
      const event = await eventsService.deleteEvent(
        req.params.id,
        req.user?.id ?? null,
        req.ip
      );
      res.json({
        success: true,
        message: 'Event deleted successfully',
        data: event
      });
    } catch (err) {
      next(err);
    }
  }

  // --- Schedules Endpoints ---
  async getAllSchedules(req, res, next) {
    try {
      const eventId = req.params.eventId || req.query.eventId;
      const includeUnpublished = req.query.includeUnpublished === 'true' && isAdminUser(req.user);
      const schedules = await eventsService.getAllSchedules(eventId, includeUnpublished);
      res.json({
        success: true,
        count: schedules.length,
        data: schedules
      });
    } catch (err) {
      next(err);
    }
  }

  async createSchedule(req, res, next) {
    try {
      const payload = {
        ...req.body,
        event_id: req.params.eventId || req.body.event_id
      };
      const schedule = await eventsService.createSchedule(
        payload,
        req.user?.id ?? null,
        req.ip
      );
      res.status(201).json({
        success: true,
        message: 'Event schedule slot created successfully',
        data: schedule
      });
    } catch (err) {
      next(err);
    }
  }

  async updateSchedule(req, res, next) {
    try {
      const schedule = await eventsService.updateSchedule(
        req.params.id,
        req.body,
        req.user?.id ?? null,
        req.ip
      );
      res.json({
        success: true,
        message: 'Event schedule slot updated successfully',
        data: schedule
      });
    } catch (err) {
      next(err);
    }
  }

  async deleteSchedule(req, res, next) {
    try {
      const schedule = await eventsService.deleteSchedule(
        req.params.id,
        req.user?.id ?? null,
        req.ip
      );
      res.json({
        success: true,
        message: 'Event schedule slot deleted successfully',
        data: schedule
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new EventsController();
