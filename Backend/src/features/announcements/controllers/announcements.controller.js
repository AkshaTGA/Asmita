const { isAdminUser } = require('../../../middleware/auth.middleware');
const announcementsService = require('../services/announcements.service');

class AnnouncementsController {
  async getAnnouncements(req, res, next) {
    try {
      const includeUnpublished = req.query.includeUnpublished === 'true' && isAdminUser(req.user);
      const announcements = await announcementsService.getAnnouncements(includeUnpublished);
      res.json({
        success: true,
        count: announcements.length,
        demoNotice: 'Demo announcements for Asmita 2026 sports fest.',
        data: announcements
      });
    } catch (err) {
      next(err);
    }
  }

  async getAnnouncementById(req, res, next) {
    try {
      const announcement = await announcementsService.getAnnouncementById(req.params.id);
      res.json({
        success: true,
        data: announcement
      });
    } catch (err) {
      next(err);
    }
  }

  async createAnnouncement(req, res, next) {
    try {
      const announcement = await announcementsService.createAnnouncement(
        req.body,
        req.user.id,
        req.ip
      );
      res.status(201).json({
        success: true,
        message: 'Announcement published successfully',
        data: announcement
      });
    } catch (err) {
      next(err);
    }
  }

  async updateAnnouncement(req, res, next) {
    try {
      const announcement = await announcementsService.updateAnnouncement(
        req.params.id,
        req.body,
        req.user.id,
        req.ip
      );
      res.json({
        success: true,
        message: 'Announcement updated successfully',
        data: announcement
      });
    } catch (err) {
      next(err);
    }
  }

  async deleteAnnouncement(req, res, next) {
    try {
      const announcement = await announcementsService.deleteAnnouncement(
        req.params.id,
        req.user.id,
        req.ip
      );
      res.json({
        success: true,
        message: 'Announcement removed successfully',
        data: announcement
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new AnnouncementsController();
