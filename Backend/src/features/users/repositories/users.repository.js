const db = require('../../../database/db');

class UsersRepository {
  async getAll() {
    if (!db.isMemoryMode) {
      const res = await db.query(`
        SELECT u.id, u.email, u.full_name, u.phone, u.role_id, u.is_active, u.created_at, u.updated_at,
               COALESCE(r.name, CASE WHEN u.role_id = 1 THEN 'admin' ELSE 'public_visitor' END) as role_name,
               COALESCE(r.description, '') as role_description
        FROM users u
        LEFT JOIN roles r ON u.role_id = r.id
        ORDER BY u.id ASC
      `);
      return res.rows;
    }

    return db.memoryStorage.users.map(u => {
      const role = db.memoryStorage.roles.find(r => r.id === u.role_id);
      return {
        id: u.id,
        email: u.email,
        full_name: u.full_name,
        phone: u.phone,
        role_id: u.role_id,
        role_name: role ? role.name : 'public_visitor',
        role_description: role ? role.description : '',
        is_active: u.is_active,
        created_at: u.created_at,
        updated_at: u.updated_at
      };
    });
  }

  async findByEmail(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return null;

    if (!db.isMemoryMode) {
      const res = await db.query(
        'SELECT id, email FROM users WHERE LOWER(TRIM(email)) = $1 LIMIT 1',
        [cleanEmail]
      );
      return res.rows[0] || null;
    }

    return db.memoryStorage.users.find(u => u.email && u.email.toLowerCase() === cleanEmail) || null;
  }

  async createAdmin({ email, passwordHash, fullName, phone }) {
    const cleanEmail = email.trim().toLowerCase();

    if (!db.isMemoryMode) {
      let roleRes = await db.query("SELECT id FROM roles WHERE name = 'admin' LIMIT 1");
      if (!roleRes.rows[0]) {
        await db.query(
          "INSERT INTO roles (id, name, description) VALUES (1, 'admin', 'Administrator with full management access') ON CONFLICT (name) DO NOTHING"
        );
        roleRes = await db.query("SELECT id FROM roles WHERE name = 'admin' LIMIT 1");
      }
      const adminRoleId = roleRes.rows[0].id;

      const res = await db.query(
        `INSERT INTO users (email, password_hash, full_name, phone, role_id, is_active, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, TRUE, NOW(), NOW())
         RETURNING id, email, full_name, phone, role_id, is_active, created_at, updated_at`,
        [cleanEmail, passwordHash, fullName, phone || null, adminRoleId]
      );
      return { ...res.rows[0], role_name: 'admin' };
    }

    const adminRole = db.memoryStorage.roles.find(r => r.name === 'admin');
    const adminRoleId = adminRole ? adminRole.id : 1;
    const id = (db.memoryStorage._counters.users = (db.memoryStorage._counters.users || 0) + 1);
    const now = new Date().toISOString();
    const record = {
      id,
      email: cleanEmail,
      password_hash: passwordHash,
      full_name: fullName,
      phone: phone || null,
      role_id: adminRoleId,
      is_active: true,
      points: 0,
      tier: 'Bronze',
      created_at: now,
      updated_at: now
    };
    db.memoryStorage.users.push(record);
    return {
      id: record.id,
      email: record.email,
      full_name: record.full_name,
      phone: record.phone,
      role_id: record.role_id,
      role_name: 'admin',
      is_active: record.is_active,
      created_at: record.created_at,
      updated_at: record.updated_at
    };
  }

  async getRoles() {
    if (!db.isMemoryMode) {
      const res = await db.query('SELECT * FROM roles ORDER BY id ASC');
      return res.rows;
    }
    return db.memoryStorage.roles;
  }

  async updateRole(userId, roleId) {
    const targetId = parseInt(userId, 10);
    const targetRoleId = parseInt(roleId, 10);

    if (!db.isMemoryMode) {
      const res = await db.query(
        `UPDATE users SET role_id = $1, updated_at = NOW() WHERE id = $2 RETURNING id, email, full_name, role_id, is_active`,
        [targetRoleId, targetId]
      );
      return res.rows[0] || null;
    }

    const user = db.memoryStorage.users.find(u => u.id === targetId);
    if (!user) return null;
    user.role_id = targetRoleId;
    user.updated_at = new Date().toISOString();
    return user;
  }

  async toggleActive(userId) {
    const targetId = parseInt(userId, 10);
    if (!db.isMemoryMode) {
      const res = await db.query(
        `UPDATE users SET is_active = NOT is_active, updated_at = NOW() WHERE id = $1 RETURNING id, email, full_name, role_id, is_active`,
        [targetId]
      );
      return res.rows[0] || null;
    }

    const user = db.memoryStorage.users.find(u => u.id === targetId);
    if (!user) return null;
    user.is_active = !user.is_active;
    user.updated_at = new Date().toISOString();
    return user;
  }

  async deleteById(userId) {
    const targetId = parseInt(userId, 10);
    if (!db.isMemoryMode) {
      const res = await db.query(
        'DELETE FROM users WHERE id = $1 RETURNING id, email, full_name',
        [targetId]
      );
      return res.rows[0] || null;
    }

    const idx = db.memoryStorage.users.findIndex(u => u.id === targetId);
    if (idx === -1) return null;
    return db.memoryStorage.users.splice(idx, 1)[0];
  }
}

module.exports = new UsersRepository();
