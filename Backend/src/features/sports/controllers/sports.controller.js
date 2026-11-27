const sportsService = require('../services/sports.service');

class SportsController {
  async getAllSports(req, res, next) {
    try {
      const sports = await sportsService.getAllSports();
      res.json({
        success: true,
        count: sports.length,
        data: sports
      });
    } catch (err) {
      next(err);
    }
  }

  async getSportById(req, res, next) {
    try {
      const sport = await sportsService.getSportById(req.params.id);
      res.json({
        success: true,
        data: sport
      });
    } catch (err) {
      next(err);
    }
  }

  async createSport(req, res, next) {
    try {
      const sport = await sportsService.createSport(
        req.body,
        req.user ? req.user.id : null,
        req.ip
      );
      res.status(201).json({
        success: true,
        message: 'Sport created successfully',
        data: sport
      });
    } catch (err) {
      next(err);
    }
  }

  async updateSport(req, res, next) {
    try {
      const sport = await sportsService.updateSport(
        req.params.id,
        req.body,
        req.user ? req.user.id : null,
        req.ip
      );
      res.json({
        success: true,
        message: 'Sport updated successfully',
        data: sport
      });
    } catch (err) {
      next(err);
    }
  }

  async deleteSport(req, res, next) {
    try {
      const sport = await sportsService.deleteSport(
        req.params.id,
        req.user ? req.user.id : null,
        req.ip
      );
      res.json({
        success: true,
        message: 'Sport deleted successfully',
        data: sport
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new SportsController();
