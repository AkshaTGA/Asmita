const usersRepository = require('../repositories/users.repository');
const auditService = require('../../audit/services/audit.service');
const { hashPassword, validateAdminInput } = require('../../../database/admin_account');
const { getMasterAdmin } = require('../../../config/masterAdmin');

class UsersService {
  async getAllUsers() {
    return usersRepository.getAll();
  }

  async createAdmin(data, adminUserId, ipAddress) {
    const email = String(data?.email || '').trim().toLowerCase();
    const password = String(data?.password || '');
    const fullName = String(data?.fullName || data?.full_name || '').trim();
    const phone = data?.phone ? String(data.phone).trim() : null;

    if (!fullName) {
      throw { statusCode: 400, message: 'Full name is required.' };
    }

    try {
      validateAdminInput({ email, password });
    } catch (err) {
      throw { statusCode: 400, message: err.message };
    }

    const master = getMasterAdmin();
    if (master && email === master.email) {
      throw { statusCode: 409, message: 'This email is reserved for the Master Admin configured in environment variables.' };
    }

    const existing = await usersRepository.findByEmail(email);
    if (existing) {
      throw { statusCode: 409, message: 'An account with this email already exists.' };
    }

    const passwordHash = hashPassword(password);
    const created = await usersRepository.createAdmin({
      email,
      passwordHash,
      fullName,
      phone
    });

    await auditService.recordLog({
      userId: adminUserId ?? null,
      action: 'CREATE_ADMIN',
      entity: 'USER',
      entityId: created.id,
      details: { email: created.email, full_name: created.full_name },
      ipAddress
    });

    return created;
  }

  async getRoles() {
    return usersRepository.getRoles();
  }

  async updateUserRole(targetUserId, newRoleId, adminUserId, ipAddress) {
    if (adminUserId && parseInt(targetUserId, 10) === parseInt(adminUserId, 10)) {
      throw { statusCode: 400, message: 'You cannot alter your own administrative role' };
    }

    const updated = await usersRepository.updateRole(targetUserId, newRoleId);
    if (!updated) {
      throw { statusCode: 404, message: 'User not found' };
    }

    await auditService.recordLog({
      userId: adminUserId ?? null,
      action: 'UPDATE_USER_ROLE',
      entity: 'USER',
      entityId: targetUserId,
      details: { targetUserId, newRoleId },
      ipAddress
    });

    return updated;
  }

  async toggleUserActive(targetUserId, adminUserId, ipAddress) {
    if (adminUserId && parseInt(targetUserId, 10) === parseInt(adminUserId, 10)) {
      throw { statusCode: 400, message: 'You cannot deactivate your own account' };
    }

    const updated = await usersRepository.toggleActive(targetUserId);
    if (!updated) {
      throw { statusCode: 404, message: 'User not found' };
    }

    await auditService.recordLog({
      userId: adminUserId ?? null,
      action: updated.is_active ? 'ACTIVATE_USER' : 'DEACTIVATE_USER',
      entity: 'USER',
      entityId: targetUserId,
      details: { isActive: updated.is_active },
      ipAddress
    });

    return updated;
  }

  async deleteUser(targetUserId, adminUserId, ipAddress) {
    if (adminUserId && parseInt(targetUserId, 10) === parseInt(adminUserId, 10)) {
      throw { statusCode: 400, message: 'You cannot delete your own account' };
    }

    const deleted = await usersRepository.deleteById(targetUserId);
    if (!deleted) {
      throw { statusCode: 404, message: 'User not found' };
    }

    await auditService.recordLog({
      userId: adminUserId ?? null,
      action: 'DELETE_USER',
      entity: 'USER',
      entityId: targetUserId,
      details: { email: deleted.email },
      ipAddress
    });

    return deleted;
  }
}

module.exports = new UsersService();
