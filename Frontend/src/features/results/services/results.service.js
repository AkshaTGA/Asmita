import api from '../../../services/api';

export const resultsService = {
  getAll(params = {}) {
    return api.get('/results', { params });
  },
  getById(id) {
    return api.get(`/results/${id}`);
  },
  submit(data) {
    return api.post('/results', data);
  },
  review(id, data) {
    return api.put(`/results/${id}/review`, data);
  },
};
