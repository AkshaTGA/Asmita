const venuesService = require('../services/venues.service');

class VenuesController {
  async getAllVenues(req, res, next) {
    try {
      const { type } = req.query;
      const venues = await venuesService.getAllVenues({ type });
      res.json({
        success: true,
        count: venues.length,
        demoNotice: 'Demo campus and sample venue data. Actual college locations will be added after confirmation.',
        data: venues
      });
    } catch (err) {
      next(err);
    }
  }

  async getVenueById(req, res, next) {
    try {
      const venue = await venuesService.getVenueById(req.params.id);
      res.json({
        success: true,
        data: venue
      });
    } catch (err) {
      next(err);
    }
  }

  async getVenueDetails(req, res, next) {
    try {
      const details = await venuesService.getVenueDetails(req.params.id);
      res.json({
        success: true,
        data: details
      });
    } catch (err) {
      next(err);
    }
  }

  async createVenue(req, res, next) {
    try {
      const venue = await venuesService.createVenue(
        req.body,
        req.user ? req.user.id : null,
        req.ip
      );
      res.status(201).json({
        success: true,
        message: 'Venue created successfully',
        data: venue
      });
    } catch (err) {
      next(err);
    }
  }

  async updateVenue(req, res, next) {
    try {
      const venue = await venuesService.updateVenue(
        req.params.id,
        req.body,
        req.user ? req.user.id : null,
        req.ip
      );
      res.json({
        success: true,
        message: 'Venue updated successfully',
        data: venue
      });
    } catch (err) {
      next(err);
    }
  }

  async deleteVenue(req, res, next) {
    try {
      const venue = await venuesService.deleteVenue(
        req.params.id,
        req.user ? req.user.id : null,
        req.ip
      );
      res.json({
        success: true,
        message: 'Venue deactivated successfully',
        data: venue
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new VenuesController();
