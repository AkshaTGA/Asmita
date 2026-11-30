const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const authRepository = require('../repositories/auth.repository');
const auditService = require('../../audit/services/audit.service');
const { getMasterAdmin, safeSecretEqual, buildMasterUser } = require('../../../config/masterAdmin');

const { getJwtSecret } = require('../../../config/security');
const JWT_SECRET = getJwtSecret();
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

class AuthService {
  // Public registration is disabled per specification
  async register() {
    throw { statusCode: 404, message: 'Public registration is disabled. Administrator login only.' };
  }

  async login({ email, password }, ipAddress) {
    if (!email || !password) {
      throw { statusCode: 400, message: 'Email and password are required' };
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const envMaster = getMasterAdmin();

    // Master admin credentials come strictly from environment variables (ADMIN_EMAIL / ADMIN_PASSWORD)
    if (envMaster && cleanEmail === envMaster.email) {
      if (!safeSecretEqual(password, envMaster.password)) {
        throw { statusCode: 401, message: 'Invalid email or password' };
      }

      const masterUser = buildMasterUser(envMaster);
      const token = this.generateToken(masterUser, envMaster.fingerprint);

      await auditService.recordLog({
        userId: null,
        action: 'USER_LOGIN',
        entity: 'USER',
        entityId: null,
        details: { email: masterUser.email, role: 'admin', isMaster: true },
        ipAddress
      });

      return { user: masterUser, token };
    }

    // Other admin accounts are stored in PostgreSQL (or in-memory during tests)
    const user = await authRepository.findByEmail(cleanEmail);
    if (!user) {
      throw { statusCode: 401, message: 'Invalid email or password' };
    }

    if (!user.is_active) {
      throw { statusCode: 403, message: 'Account is deactivated. Contact fest administrators.' };
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      throw { statusCode: 401, message: 'Invalid email or password' };
    }

    const isAdmin = user.role_name === 'admin' || user.role_name === 'super_admin' || user.role_id === 1;
    if (!isAdmin) {
      throw { statusCode: 403, message: 'Access denied. Administrator privileges required.' };
    }

    const token = this.generateToken(user);

    await auditService.recordLog({
      userId: user.id,
      action: 'USER_LOGIN',
      entity: 'USER',
      entityId: user.id,
      details: { email: user.email, role: user.role_name },
      ipAddress
    });

    const safeUser = {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      phone: user.phone,
      roleId: user.role_id,
      role: 'admin',
      isMaster: false
    };

    return { user: safeUser, token };
  }

  async getCurrentUser(userId) {
    const user = await authRepository.findById(userId);
    if (!user) {
      throw { statusCode: 404, message: 'User not found' };
    }
    return user;
  }

  generateToken(user, masterFingerprint = null) {
    const payload = {
      id: user.id ?? null,
      email: user.email,
      role: 'admin',
      isMaster: Boolean(user.isMaster)
    };
    if (masterFingerprint) {
      payload.fp = masterFingerprint;
    }
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  }
}

module.exports = new AuthService();
