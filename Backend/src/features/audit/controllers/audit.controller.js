const auditService = require('../services/audit.service');

class AuditController {
  async getAuditLogs(req, res, next) {
    try {
      const limit = parseInt(req.query.limit || '100', 10);
      const logs = await auditService.getLogs(limit);
      res.json({
        success: true,
        count: logs.length,
        data: logs
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new AuditController();
