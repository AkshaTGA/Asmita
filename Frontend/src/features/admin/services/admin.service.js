import api from '../../../services/api';

export const adminService = {
  getStats() {
    return api.get('/admin/stats');
  },
  getUsers() {
    return api.get('/users');
  },
  getRoles() {
    return api.get('/users/roles');
  },
  updateUserRole(userId, roleId) {
    return api.put(`/users/${userId}/role`, { roleId });
  },
  toggleUserActive(userId) {
    return api.put(`/users/${userId}/toggle-active`);
  },
  getAuditLogs(limit = 100) {
    return api.get('/audit', { params: { limit } });
  },
};
