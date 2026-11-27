const db = require('../../../database/db');

class AuditRepository {
  async createLog({ userId, action, entity, entityId, details, ipAddress }) {
    if (!db.isMemoryMode) {
      try {
        const query = `
          INSERT INTO audit_logs (user_id, action, entity, entity_id, details, ip_address, created_at)
          VALUES ($1, $2, $3, $4, $5, $6, NOW())
          RETURNING *;
        `;
        const res = await db.query(query, [userId, action, entity, entityId, JSON.stringify(details || {}), ipAddress]);
        return res.rows[0];
      } catch (e) {
        // Fall back to memory
      }
    }

    const id = (db.memoryStorage._counters.audit_logs = (db.memoryStorage._counters.audit_logs || 0) + 1);
    const newLog = {
      id,
      user_id: userId,
      action,
      entity,
      entity_id: entityId,
      details: details || {},
      ip_address: ipAddress,
      created_at: new Date().toISOString()
    };
    db.memoryStorage.audit_logs.unshift(newLog);
    return newLog;
  }

  async getAllLogs(limit = 100) {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(`
          SELECT a.*, u.full_name as user_name, u.email as user_email
          FROM audit_logs a
          LEFT JOIN users u ON a.user_id = u.id
          ORDER BY a.created_at DESC
          LIMIT $1
        `, [limit]);
        return res.rows;
      } catch (e) {}
    }

    return db.memoryStorage.audit_logs.slice(0, limit).map(l => {
      const user = db.memoryStorage.users.find(u => u.id === l.user_id);
      return {
        ...l,
        user_name: user ? user.full_name : 'System',
        user_email: user ? user.email : 'system@asmita.fest'
      };
    });
  }
}

module.exports = new AuditRepository();
