const express = require('express');
const router = express.Router();
const mediaController = require('../controllers/media.controller');
const { authenticate, requireAdmin } = require('../../../middleware/auth.middleware');

// Public read access to active media assets
router.get('/', mediaController.getAllMedia);
router.get('/:id', mediaController.getMediaById);

// Admin-only management endpoints
router.post('/register-url', authenticate, requireAdmin, mediaController.registerUrl);
router.put('/:id', authenticate, requireAdmin, mediaController.updateMedia);
router.delete('/:id', authenticate, requireAdmin, mediaController.deleteMedia);

module.exports = router;
