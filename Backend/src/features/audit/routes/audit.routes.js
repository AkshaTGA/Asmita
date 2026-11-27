const express = require('express');
const router = express.Router();
const auditController = require('../controllers/audit.controller');
const { authenticate, requireAdmin } = require('../../../middleware/auth.middleware');

// Audit logs accessible by admin
router.get('/', authenticate, requireAdmin, auditController.getAuditLogs);

module.exports = router;
