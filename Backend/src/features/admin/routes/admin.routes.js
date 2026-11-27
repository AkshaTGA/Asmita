const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { authenticate, requireAdmin } = require('../../../middleware/auth.middleware');

// Administrator dashboard stats
router.get('/stats', authenticate, requireAdmin, adminController.getDashboardStats);

module.exports = router;
