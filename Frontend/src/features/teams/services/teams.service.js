import api from '../../../services/api';

export const teamsService = {
  getAll(params = {}) {
    return api.get('/teams', { params });
  },
  getById(id) {
    return api.get(`/teams/${id}`);
  },
  create(data) {
    return api.post('/teams', data);
  },
  update(id, data) {
    return api.put(`/teams/${id}`, data);
  },
  delete(id) {
    return api.delete(`/teams/${id}`);
  },
  getAllParticipants() {
    return api.get('/teams/participants/all');
  },
  getParticipants(teamId) {
    return api.get(`/teams/${teamId}/participants`);
  },
  addParticipant(teamId, data) {
    return api.post(`/teams/${teamId}/participants`, data);
  },
  updateParticipant(teamId, participantId, data) {
    return api.put(`/teams/${teamId}/participants/${participantId}`, data);
  },
  deleteParticipant(teamId, participantId) {
    return api.delete(`/teams/${teamId}/participants/${participantId}`);
  },
  updateStatus(teamId, status) {
    return api.put(`/teams/${teamId}/status`, { status });
  },
};
