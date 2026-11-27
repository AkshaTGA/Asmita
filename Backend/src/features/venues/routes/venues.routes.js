const express = require('express');
const router = express.Router();
const venuesController = require('../controllers/venues.controller');
const { authenticate, requireAdmin } = require('../../../middleware/auth.middleware');

// Public endpoints for campus map
router.get('/', venuesController.getAllVenues);
router.get('/:id/details', venuesController.getVenueDetails);
router.get('/:id', venuesController.getVenueById);

// Admin controls
router.post('/', authenticate, requireAdmin, venuesController.createVenue);
router.put('/:id', authenticate, requireAdmin, venuesController.updateVenue);
router.delete('/:id', authenticate, requireAdmin, venuesController.deleteVenue);

module.exports = router;
