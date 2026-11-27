const resultsService = require('../services/results.service');

class ResultsController {
  async getAllResults(req, res, next) {
    try {
      const { approvalStatus, sportId } = req.query;
      const results = await resultsService.getAllResults({ approvalStatus, sportId });
      res.json({
        success: true,
        count: results.length,
        data: results
      });
    } catch (err) {
      next(err);
    }
  }

  async getResultById(req, res, next) {
    try {
      const result = await resultsService.getResultById(req.params.id);
      res.json({
        success: true,
        data: result
      });
    } catch (err) {
      next(err);
    }
  }

  async submitResult(req, res, next) {
    try {
      const result = await resultsService.submitResult(
        req.body,
        req.user.id,
        req.ip
      );
      res.status(201).json({
        success: true,
        message: 'Match result submitted successfully and is pending committee approval',
        data: result
      });
    } catch (err) {
      next(err);
    }
  }

  async reviewResult(req, res, next) {
    try {
      const { approval_status, remarks } = req.body;
      const result = await resultsService.reviewResult(
        req.params.id,
        { approval_status, remarks },
        req.user.id,
        req.ip
      );
      res.json({
        success: true,
        message: `Result successfully marked as ${approval_status}`,
        data: result
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new ResultsController();
