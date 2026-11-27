import api from '../../../services/api';

export const accommodationService = {
  getOverview() {
    return api.get('/accommodation/overview');
  },
  // Blocks
  getAllBlocks(params = {}) {
    return api.get('/accommodation/blocks', { params });
  },
  getBlockById(id) {
    return api.get(`/accommodation/blocks/${id}`);
  },
  createBlock(data) {
    return api.post('/accommodation/blocks', data);
  },
  updateBlock(id, data) {
    return api.put(`/accommodation/blocks/${id}`, data);
  },
  deleteBlock(id) {
    return api.delete(`/accommodation/blocks/${id}`);
  },
  // Steps
  getAllSteps(params = {}) {
    return api.get('/accommodation/steps', { params });
  },
  getStepById(id) {
    return api.get(`/accommodation/steps/${id}`);
  },
  createStep(data) {
    return api.post('/accommodation/steps', data);
  },
  updateStep(id, data) {
    return api.put(`/accommodation/steps/${id}`, data);
  },
  deleteStep(id) {
    return api.delete(`/accommodation/steps/${id}`);
  },
};
