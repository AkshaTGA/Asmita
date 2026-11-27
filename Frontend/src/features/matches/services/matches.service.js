import api from '../../../services/api';

export const matchesService = {
  getAll(params = {}) {
    return api.get('/matches', { params });
  },
  getById(id) {
    return api.get(`/matches/${id}`);
  },
  create(data) {
    return api.post('/matches', data);
  },
  update(id, data) {
    return api.put(`/matches/${id}`, data);
  },
  delete(id) {
    return api.delete(`/matches/${id}`);
  },
};
