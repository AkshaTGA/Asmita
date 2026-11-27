import api from '../../../services/api';

export const venuesService = {
  getAll(params = {}) {
    return api.get('/venues', { params });
  },
  getById(id) {
    return api.get(`/venues/${id}`);
  },
  getVenueDetails(id) {
    return api.get(`/venues/${id}/details`);
  },
  create(data) {
    return api.post('/venues', data);
  },
  update(id, data) {
    return api.put(`/venues/${id}`, data);
  },
  delete(id) {
    return api.delete(`/venues/${id}`);
  },
};
