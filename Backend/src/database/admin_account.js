const bcrypt = require('bcryptjs');

const BCRYPT_COST = 12;
const MIN_PASSWORD_LENGTH = 12;

function validateAdminInput({ email, password }) {
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('A valid admin email address is required.');
  }
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Admin password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  }
}

function hashPassword(password) {
  return bcrypt.hashSync(password, BCRYPT_COST);
}

/**
 * Creates an admin account in PostgreSQL, or (only with resetPassword) replaces the
 * password of an existing account. An existing account is never modified otherwise.
 * Returns 'created' | 'password-reset' | 'exists'.
 */
async function ensureAdmin(db, { email, password, fullName = 'Administrator', resetPassword = false }) {
  validateAdminInput({ email, password });
  const normalizedEmail = email.trim().toLowerCase();
  const passwordHash = hashPassword(password);

  const role = await db.query("SELECT id FROM roles WHERE name = 'admin'");
  if (!role.rows[0]) {
    throw new Error("Role 'admin' not found. Run the database migrations first (npm run migrate).");
  }

  const existing = await db.query('SELECT id FROM users WHERE LOWER(email) = $1', [normalizedEmail]);
  if (existing.rows[0]) {
    if (!resetPassword) return 'exists';
    await db.query(
      'UPDATE users SET password_hash = $1, role_id = $2, is_active = TRUE, updated_at = NOW() WHERE id = $3',
      [passwordHash, role.rows[0].id, existing.rows[0].id]
    );
    return 'password-reset';
  }

  await db.query(
    `INSERT INTO users (email, password_hash, full_name, role_id, is_active, points, tier)
     VALUES ($1, $2, $3, $4, TRUE, 0, 'Bronze')`,
    [normalizedEmail, passwordHash, fullName, role.rows[0].id]
  );
  return 'created';
}

module.exports = { ensureAdmin, hashPassword, validateAdminInput, MIN_PASSWORD_LENGTH };
