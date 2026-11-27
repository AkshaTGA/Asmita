const express = require('express');
const router = express.Router();
const resultsController = require('../controllers/results.controller');
const { authenticate, requireAdmin } = require('../../../middleware/auth.middleware');

// Public access
router.get('/', resultsController.getAllResults);
router.get('/:id', resultsController.getResultById);

// Submit result: Admin
router.post('/', authenticate, requireAdmin, resultsController.submitResult);

// Review (Approve / Reject): Admin
router.put('/:id/review', authenticate, requireAdmin, resultsController.reviewResult);

module.exports = router;
