const auditRepository = require('../repositories/audit.repository');

class AuditService {
  async recordLog(data) {
    return auditRepository.createLog(data);
  }

  async getLogs(limit) {
    return auditRepository.getAllLogs(limit);
  }
}

module.exports = new AuditService();
