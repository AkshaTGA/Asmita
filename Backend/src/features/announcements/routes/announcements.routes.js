const express = require('express');
const router = express.Router();
const announcementsController = require('../controllers/announcements.controller');
const { authenticate, optionalAuthenticate, requireAdmin } = require('../../../middleware/auth.middleware');

// Public access
router.get('/', optionalAuthenticate, announcementsController.getAnnouncements);
router.get('/:id', announcementsController.getAnnouncementById);

// Admin controls
router.post('/', authenticate, requireAdmin, announcementsController.createAnnouncement);
router.put('/:id', authenticate, requireAdmin, announcementsController.updateAnnouncement);
router.delete('/:id', authenticate, requireAdmin, announcementsController.deleteAnnouncement);

module.exports = router;
