const db = require('../../../database/db');

class AuthRepository {
  async findByEmail(email) {
    if (!email) return null;
    const cleanEmail = email.trim().toLowerCase();

    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `SELECT u.*, COALESCE(r.name, CASE WHEN u.role_id = 1 THEN 'admin' ELSE 'public_visitor' END) as role_name 
           FROM users u 
           LEFT JOIN roles r ON u.role_id = r.id 
           WHERE LOWER(TRIM(u.email)) = $1 LIMIT 1`,
          [cleanEmail]
        );
        if (res.rows[0]) {
          return {
            ...res.rows[0],
            role_name: res.rows[0].role_name || (res.rows[0].role_id === 1 ? 'admin' : 'public_visitor')
          };
        }
      } catch (e) {}
    }

    const user = db.memoryStorage.users.find(u => u.email && u.email.toLowerCase() === cleanEmail);
    if (!user) return null;
    const role = db.memoryStorage.roles.find(r => r.id === user.role_id);
    return {
      ...user,
      role_name: role ? role.name : 'public_visitor'
    };
  }

  async findById(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `SELECT u.id, u.email, u.full_name, u.phone, u.role_id, u.is_active, u.created_at, 
                  COALESCE(r.name, CASE WHEN u.role_id = 1 THEN 'admin' ELSE 'public_visitor' END) as role_name 
           FROM users u 
           LEFT JOIN roles r ON u.role_id = r.id 
           WHERE u.id = $1 LIMIT 1`,
          [targetId]
        );
        if (res.rows[0]) {
          return {
            ...res.rows[0],
            role_name: res.rows[0].role_name || (res.rows[0].role_id === 1 ? 'admin' : 'public_visitor')
          };
        }
      } catch (e) {}
    }

    const user = db.memoryStorage.users.find(u => u.id === targetId);
    if (!user) return null;
    const role = db.memoryStorage.roles.find(r => r.id === user.role_id);
    return {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      phone: user.phone,
      role_id: user.role_id,
      is_active: user.is_active,
      created_at: user.created_at,
      role_name: role ? role.name : 'public_visitor'
    };
  }

  async createUser({ email, password_hash, full_name, phone, role_id }) {
    const cleanEmail = email.trim().toLowerCase();
    let targetRoleId = role_id || 8;

    if (!db.isMemoryMode) {
      try {
        const checkRole = await db.query('SELECT id FROM roles WHERE id = $1 LIMIT 1', [targetRoleId]);
        if (!checkRole.rows[0]) {
          const visitorRole = await db.query("SELECT id FROM roles WHERE name = 'public_visitor' LIMIT 1");
          if (visitorRole.rows[0]) {
            targetRoleId = visitorRole.rows[0].id;
          } else {
            const insertedRole = await db.query("INSERT INTO roles (name, description) VALUES ('public_visitor', 'Standard visitor access') RETURNING id");
            targetRoleId = insertedRole.rows[0].id;
          }
        }

        const res = await db.query(
          `INSERT INTO users (email, password_hash, full_name, phone, role_id, is_active, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, TRUE, NOW(), NOW())
           RETURNING id, email, full_name, phone, role_id, is_active, created_at`,
          [cleanEmail, password_hash, full_name, phone, targetRoleId]
        );
        if (res.rows[0]) {
          return res.rows[0];
        }
      } catch (e) {
        console.warn('PostgreSQL createUser error (falling back to memory):', e.message);
      }
    }

    const id = (db.memoryStorage._counters.users = (db.memoryStorage._counters.users || 0) + 1);
    const newUser = {
      id,
      email: cleanEmail,
      password_hash,
      full_name,
      phone,
      role_id: targetRoleId,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    db.memoryStorage.users.push(newUser);
    return {
      id: newUser.id,
      email: newUser.email,
      full_name: newUser.full_name,
      phone: newUser.phone,
      role_id: newUser.role_id,
      is_active: newUser.is_active,
      created_at: newUser.created_at
    };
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
}

module.exports = new AuthRepository();
