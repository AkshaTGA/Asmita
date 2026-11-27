import api from '../../../services/api';

export const liveSportsService = {
  getLiveMatches(params = {}) {
    return api.get('/live-sports', { params });
  },
  updateScore(matchId, data) {
    return api.put(`/live-sports/${matchId}/score`, data);
  },
  updateStatus(matchId, data) {
    return api.put(`/live-sports/${matchId}/status`, data);
  },
};
