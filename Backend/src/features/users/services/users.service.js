const usersRepository = require('../repositories/users.repository');
const auditService = require('../../audit/services/audit.service');

class UsersService {
  async getAllUsers() {
    return usersRepository.getAll();
  }

  async getRoles() {
    return usersRepository.getRoles();
  }

  async updateUserRole(targetUserId, newRoleId, adminUserId, ipAddress) {
    if (parseInt(targetUserId, 10) === parseInt(adminUserId, 10)) {
      throw { statusCode: 400, message: 'You cannot alter your own administrative role' };
    }

    const updated = await usersRepository.updateRole(targetUserId, newRoleId);
    if (!updated) {
      throw { statusCode: 404, message: 'User not found' };
    }

    await auditService.recordLog({
      userId: adminUserId,
      action: 'UPDATE_USER_ROLE',
      entity: 'USER',
      entityId: targetUserId,
      details: { targetUserId, newRoleId },
      ipAddress
    });

    return updated;
  }

  async toggleUserActive(targetUserId, adminUserId, ipAddress) {
    if (parseInt(targetUserId, 10) === parseInt(adminUserId, 10)) {
      throw { statusCode: 400, message: 'You cannot deactivate your own account' };
    }

    const updated = await usersRepository.toggleActive(targetUserId);
    if (!updated) {
      throw { statusCode: 404, message: 'User not found' };
    }

    await auditService.recordLog({
      userId: adminUserId,
      action: updated.is_active ? 'ACTIVATE_USER' : 'DEACTIVATE_USER',
      entity: 'USER',
      entityId: targetUserId,
      details: { isActive: updated.is_active },
      ipAddress
    });

    return updated;
  }
}

module.exports = new UsersService();
