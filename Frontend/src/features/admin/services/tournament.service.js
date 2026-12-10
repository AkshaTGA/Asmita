import api from '../../../services/api';

// Admin-only tournament endpoints: stages, fixture wiring, results, standings.
export const tournamentAdminService = {
  overview: (sportId) => api.get('/tournament/overview', { params: { sportId } }),

  createStage: (data) => api.post('/tournament/stages', data),
  updateStage: (id, data) => api.put(`/tournament/stages/${id}`, data),
  deleteStage: (id) => api.delete(`/tournament/stages/${id}`),
  reorderStages: (sportId, ids) => api.put(`/tournament/sports/${sportId}/stages/order`, { ids }),
  generateStage: (id, data) => api.post(`/tournament/stages/${id}/generate`, data),
  generateRoundRobin: (id, data) => api.post(`/tournament/stages/${id}/round-robin`, data),

  setMatchSlots: (id, data) => api.put(`/tournament/matches/${id}/slots`, data),
  setMatchEntries: (id, data) => api.put(`/tournament/matches/${id}/entries`, data),
  completeMatch: (id, data) => api.put(`/tournament/matches/${id}/complete`, data),
  reopenMatch: (id, data = {}) => api.put(`/tournament/matches/${id}/reopen`, data),
  deleteMatch: (id) => api.delete(`/tournament/matches/${id}`),

  recalculateStandings: () => api.post('/tournament/standings/recalculate'),
  resetStandings: (data) => api.post('/tournament/standings/reset', data),
  getRankOverrides: () => api.get('/tournament/standings/rank-overrides'),
  setRankOverrides: (items) => api.put('/tournament/standings/rank-overrides', { items })
};
