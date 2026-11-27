import api from './api';

export const mediaService = {
  getAll: (params = {}) => api.get('/media', { params }),
  getById: (id) => api.get(`/media/${id}`),
  upload: (payload) => api.post('/media/upload', payload),
  registerUrl: (payload) => api.post('/media/register-url', payload),
  update: (id, payload) => api.put(`/media/${id}`, payload),
  delete: (id) => api.delete(`/media/${id}`),
};
