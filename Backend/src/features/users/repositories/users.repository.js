const db = require('../../../database/db');

class UsersRepository {
  async getAll() {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(`
          SELECT u.id, u.email, u.full_name, u.phone, u.role_id, u.is_active, u.created_at, u.updated_at,
                 r.name as role_name, r.description as role_description
          FROM users u
          JOIN roles r ON u.role_id = r.id
          ORDER BY u.id ASC
        `);
        return res.rows;
      } catch (e) {}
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

  async getRoles() {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('SELECT * FROM roles ORDER BY id ASC');
        return res.rows;
      } catch (e) {}
    }
    return db.memoryStorage.roles;
  }

  async updateRole(userId, roleId) {
    const targetId = parseInt(userId, 10);
    const targetRoleId = parseInt(roleId, 10);

    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `UPDATE users SET role_id = $1, updated_at = NOW() WHERE id = $2 RETURNING id, email, full_name, role_id, is_active`,
          [targetRoleId, targetId]
        );
        return res.rows[0];
      } catch (e) {}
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
      try {
        const res = await db.query(
          `UPDATE users SET is_active = NOT is_active, updated_at = NOW() WHERE id = $1 RETURNING id, email, full_name, role_id, is_active`,
          [targetId]
        );
        return res.rows[0];
      } catch (e) {}
    }

    const user = db.memoryStorage.users.find(u => u.id === targetId);
    if (!user) return null;
    user.is_active = !user.is_active;
    user.updated_at = new Date().toISOString();
    return user;
  }
}

module.exports = new UsersRepository();
