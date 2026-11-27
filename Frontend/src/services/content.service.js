import api from './api';

export const contentService = {
  // Homepage content (hero text, dates, gallery, FAQs)
  getHome: () => api.get('/content/home'),
  updateHome: (key, value) => api.put(`/content/home/${key}`, { value }),

  // 1. Site Text
  getSiteText: () => api.get('/content/site-text'),
  updateSiteText: (data) => api.put('/content/site-text', data),

  // 2. Speakers
  getSpeakers: () => api.get('/content/speakers'),
  createSpeaker: (data) => api.post('/content/speakers', data),
  updateSpeaker: (id, data) => api.put(`/content/speakers/${id}`, data),
  deleteSpeaker: (id) => api.delete(`/content/speakers/${id}`),

  // 3. Sponsors
  getSponsors: () => api.get('/content/sponsors'),
  createSponsor: (data) => api.post('/content/sponsors', data),
  updateSponsor: (id, data) => api.put(`/content/sponsors/${id}`, data),
  deleteSponsor: (id) => api.delete(`/content/sponsors/${id}`),

  // 4. Schedule Slots
  getScheduleSlots: () => api.get('/content/schedule-slots'),
  createScheduleSlot: (data) => api.post('/content/schedule-slots', data),
  updateScheduleSlot: (id, data) => api.put(`/content/schedule-slots/${id}`, data),
  deleteScheduleSlot: (id) => api.delete(`/content/schedule-slots/${id}`),

  // 5. Team Members
  getTeamMembers: () => api.get('/content/team-members'),
  createTeamMember: (data) => api.post('/content/team-members', data),
  updateTeamMember: (id, data) => api.put(`/content/team-members/${id}`, data),
  deleteTeamMember: (id) => api.delete(`/content/team-members/${id}`),

  // 6. Registration Cards
  getRegistrationCards: () => api.get('/content/registration-cards'),
  createRegistrationCard: (data) => api.post('/content/registration-cards', data),
  updateRegistrationCard: (id, data) => api.put(`/content/registration-cards/${id}`, data),
  deleteRegistrationCard: (id) => api.delete(`/content/registration-cards/${id}`),

  // 7. Info Cards
  getInfoCards: () => api.get('/content/info-cards'),
  createInfoCard: (data) => api.post('/content/info-cards', data),
  updateInfoCard: (id, data) => api.put(`/content/info-cards/${id}`, data),
  deleteInfoCard: (id) => api.delete(`/content/info-cards/${id}`),
};
