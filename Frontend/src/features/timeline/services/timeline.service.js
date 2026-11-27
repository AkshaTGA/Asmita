import api from '../../../services/api';

export const timelineService = {
  getAll(params = {}) {
    return api.get('/timeline', { params });
  },
  getById(id) {
    return api.get(`/timeline/${id}`);
  },
  create(data) {
    return api.post('/timeline', data);
  },
  update(id, data) {
    return api.put(`/timeline/${id}`, data);
  },
  delete(id) {
    return api.delete(`/timeline/${id}`);
  },
};
