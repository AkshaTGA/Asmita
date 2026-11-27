import api from '../../../services/api';

export const leaderboardService = {
  getOverall() {
    return api.get('/leaderboard');
  },
  getBySport(sportId) {
    return api.get(`/leaderboard/sport/${sportId}`);
  },
  getRules() {
    return api.get('/leaderboard/rules');
  },
  updateRule(id, data) {
    return api.put(`/leaderboard/rules/${id}`, data);
  },
  getEntries() {
    return api.get('/leaderboard/entries');
  },
  createEntry(data) {
    return api.post('/leaderboard/entries', data);
  },
  updateEntry(id, data) {
    return api.put(`/leaderboard/entries/${id}`, data);
  },
  deleteEntry(id) {
    return api.delete(`/leaderboard/entries/${id}`);
  },
  recalculate() {
    return api.post('/leaderboard/recalculate');
  },
  getUsers() {
    return api.get('/leaderboard/users');
  },
  adjustUserPoints(id, data) {
    return api.patch(`/leaderboard/users/${id}/points`, data);
  },
  updateUserTier(id, data) {
    return api.patch(`/leaderboard/users/${id}/tier`, data);
  },
  updateUserStanding(id, data) {
    return api.patch(`/leaderboard/users/${id}/standing`, data);
  },
  // Admin: team ranking (team points) and individual ranking (participant points), independent.
  getParticipantStandings() {
    return api.get('/leaderboard/participants');
  },
  updateParticipantStanding(participantId, data) {
    return api.patch(`/leaderboard/participants/${participantId}`, data);
  },
  updateTeamStanding(teamId, data) {
    return api.patch(`/leaderboard/teams/${teamId}/standing`, data);
  },
};
