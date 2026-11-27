const express = require('express');
const router = express.Router();
const contentController = require('../controllers/content.controller');
const { authenticate, requireAdmin } = require('../../../middleware/auth.middleware');

// 1. Site Text
router.get('/site-text', (req, res, next) => contentController.getSiteText(req, res, next));
router.put('/site-text', authenticate, requireAdmin, (req, res, next) => contentController.updateSiteText(req, res, next));

// 2. Speakers
router.get('/speakers', (req, res, next) => contentController.getSpeakers(req, res, next));
router.post('/speakers', authenticate, requireAdmin, (req, res, next) => contentController.createSpeaker(req, res, next));
router.put('/speakers/:id', authenticate, requireAdmin, (req, res, next) => contentController.updateSpeaker(req, res, next));
router.delete('/speakers/:id', authenticate, requireAdmin, (req, res, next) => contentController.deleteSpeaker(req, res, next));

// 3. Sponsors
router.get('/sponsors', (req, res, next) => contentController.getSponsors(req, res, next));
router.post('/sponsors', authenticate, requireAdmin, (req, res, next) => contentController.createSponsor(req, res, next));
router.put('/sponsors/:id', authenticate, requireAdmin, (req, res, next) => contentController.updateSponsor(req, res, next));
router.delete('/sponsors/:id', authenticate, requireAdmin, (req, res, next) => contentController.deleteSponsor(req, res, next));

// 4. Schedule Slots
router.get('/schedule-slots', (req, res, next) => contentController.getScheduleSlots(req, res, next));
router.post('/schedule-slots', authenticate, requireAdmin, (req, res, next) => contentController.createScheduleSlot(req, res, next));
router.put('/schedule-slots/:id', authenticate, requireAdmin, (req, res, next) => contentController.updateScheduleSlot(req, res, next));
router.delete('/schedule-slots/:id', authenticate, requireAdmin, (req, res, next) => contentController.deleteScheduleSlot(req, res, next));

// 5. Team Members
router.get('/team-members', (req, res, next) => contentController.getTeamMembers(req, res, next));
router.post('/team-members', authenticate, requireAdmin, (req, res, next) => contentController.createTeamMember(req, res, next));
router.put('/team-members/:id', authenticate, requireAdmin, (req, res, next) => contentController.updateTeamMember(req, res, next));
router.delete('/team-members/:id', authenticate, requireAdmin, (req, res, next) => contentController.deleteTeamMember(req, res, next));

// 6. Registration Cards
router.get('/registration-cards', (req, res, next) => contentController.getRegistrationCards(req, res, next));
router.post('/registration-cards', authenticate, requireAdmin, (req, res, next) => contentController.createRegistrationCard(req, res, next));
router.put('/registration-cards/:id', authenticate, requireAdmin, (req, res, next) => contentController.updateRegistrationCard(req, res, next));
router.delete('/registration-cards/:id', authenticate, requireAdmin, (req, res, next) => contentController.deleteRegistrationCard(req, res, next));

// 7. Info Cards
router.get('/info-cards', (req, res, next) => contentController.getInfoCards(req, res, next));
router.post('/info-cards', authenticate, requireAdmin, (req, res, next) => contentController.createInfoCard(req, res, next));
router.put('/info-cards/:id', authenticate, requireAdmin, (req, res, next) => contentController.updateInfoCard(req, res, next));
router.delete('/info-cards/:id', authenticate, requireAdmin, (req, res, next) => contentController.deleteInfoCard(req, res, next));

// Homepage content (hero text, dates, gallery, FAQs): public read, admin write.
const homeService = require('../services/home.service');
router.get('/home', async (req, res, next) => {
  try {
    res.json({ success: true, data: await homeService.getAll() });
  } catch (err) {
    next(err);
  }
});
router.put('/home/:key', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const data = await homeService.set(req.params.key, req.body.value, req.user.id, req.ip);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
