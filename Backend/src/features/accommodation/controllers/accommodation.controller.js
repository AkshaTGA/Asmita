const { isAdminUser } = require('../../../middleware/auth.middleware');
const accommodationService = require('../services/accommodation.service');

class AccommodationController {
  async getOverview(req, res, next) {
    try {
      const overview = await accommodationService.getOverview();
      res.json({
        success: true,
        data: overview
      });
    } catch (err) {
      next(err);
    }
  }

  // Blocks
  async getAllBlocks(req, res, next) {
    try {
      const includeUnpublished = req.query.includeUnpublished === 'true' && isAdminUser(req.user);
      const blocks = await accommodationService.getAllBlocks(includeUnpublished);
      res.json({ success: true, count: blocks.length, data: blocks });
    } catch (err) {
      next(err);
    }
  }

  async getBlockById(req, res, next) {
    try {
      const block = await accommodationService.getBlockById(req.params.id);
      res.json({ success: true, data: block });
    } catch (err) {
      next(err);
    }
  }

  async createBlock(req, res, next) {
    try {
      const block = await accommodationService.createBlock(req.body, req.user.id, req.ip);
      res.status(201).json({ success: true, message: 'Accommodation block created', data: block });
    } catch (err) {
      next(err);
    }
  }

  async updateBlock(req, res, next) {
    try {
      const block = await accommodationService.updateBlock(req.params.id, req.body, req.user.id, req.ip);
      res.json({ success: true, message: 'Accommodation block updated', data: block });
    } catch (err) {
      next(err);
    }
  }

  async deleteBlock(req, res, next) {
    try {
      const block = await accommodationService.deleteBlock(req.params.id, req.user.id, req.ip);
      res.json({ success: true, message: 'Accommodation block removed', data: block });
    } catch (err) {
      next(err);
    }
  }

  // Steps
  async getAllSteps(req, res, next) {
    try {
      const includeUnpublished = req.query.includeUnpublished === 'true' && isAdminUser(req.user);
      const steps = await accommodationService.getAllSteps(includeUnpublished);
      res.json({ success: true, count: steps.length, data: steps });
    } catch (err) {
      next(err);
    }
  }

  async getStepById(req, res, next) {
    try {
      const step = await accommodationService.getStepById(req.params.id);
      res.json({ success: true, data: step });
    } catch (err) {
      next(err);
    }
  }

  async createStep(req, res, next) {
    try {
      const step = await accommodationService.createStep(req.body, req.user.id, req.ip);
      res.status(201).json({ success: true, message: 'Walkthrough step created', data: step });
    } catch (err) {
      next(err);
    }
  }

  async updateStep(req, res, next) {
    try {
      const step = await accommodationService.updateStep(req.params.id, req.body, req.user.id, req.ip);
      res.json({ success: true, message: 'Walkthrough step updated', data: step });
    } catch (err) {
      next(err);
    }
  }

  async deleteStep(req, res, next) {
    try {
      const step = await accommodationService.deleteStep(req.params.id, req.user.id, req.ip);
      res.json({ success: true, message: 'Walkthrough step removed', data: step });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new AccommodationController();
