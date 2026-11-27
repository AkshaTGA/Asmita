import api from '../../../services/api';

export const sportsService = {
  getAll() {
    return api.get('/sports');
  },
  getById(id) {
    return api.get(`/sports/${id}`);
  },
  create(data) {
    return api.post('/sports', data);
  },
  update(id, data) {
    return api.put(`/sports/${id}`, data);
  },
  delete(id) {
    return api.delete(`/sports/${id}`);
  },
};
