const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../../../middleware/auth.middleware');
const { authLimiter } = require('../../../middleware/rateLimit.middleware');

// Public registration is disabled and removed per project specification
router.post('/register', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Public registration is disabled. Administrator login only.'
  });
});

router.post('/login', authLimiter, authController.login);
router.post('/logout', authController.logout);
router.get('/me', authenticate, authController.getCurrentUser);

module.exports = router;
