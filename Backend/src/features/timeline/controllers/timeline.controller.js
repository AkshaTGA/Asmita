const timelineService = require('../services/timeline.service');

class TimelineController {
  async getEvents(req, res, next) {
    try {
      const includeUnpublished = req.query.includeUnpublished === 'true';
      const events = await timelineService.getEvents(includeUnpublished);
      res.json({
        success: true,
        count: events.length,
        demoNotice: 'Demo event timeline and schedule. Actual fest dates to be finalized.',
        data: events
      });
    } catch (err) {
      next(err);
    }
  }

  async getEventById(req, res, next) {
    try {
      const event = await timelineService.getEventById(req.params.id);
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
      const event = await timelineService.createEvent(
        req.body,
        req.user.id,
        req.ip
      );
      res.status(201).json({
        success: true,
        message: 'Timeline event created successfully',
        data: event
      });
    } catch (err) {
      next(err);
    }
  }

  async updateEvent(req, res, next) {
    try {
      const event = await timelineService.updateEvent(
        req.params.id,
        req.body,
        req.user.id,
        req.ip
      );
      res.json({
        success: true,
        message: 'Timeline event updated successfully',
        data: event
      });
    } catch (err) {
      next(err);
    }
  }

  async deleteEvent(req, res, next) {
    try {
      const event = await timelineService.deleteEvent(
        req.params.id,
        req.user.id,
        req.ip
      );
      res.json({
        success: true,
        message: 'Timeline event removed successfully',
        data: event
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new TimelineController();
