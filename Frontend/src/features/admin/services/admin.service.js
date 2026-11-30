import api from '../../../services/api';

export const adminService = {
  getStats() {
    return api.get('/admin/stats');
  },
  getUsers() {
    return api.get('/users');
  },
  createAdmin(data) {
    return api.post('/users', data);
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
  deleteUser(userId) {
    return api.delete(`/users/${userId}`);
  },
  getAuditLogs(limit = 100) {
    return api.get('/audit', { params: { limit } });
  },
};
