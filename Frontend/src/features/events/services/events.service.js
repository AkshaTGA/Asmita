import api from '../../../services/api';

export const eventsService = {
  getAll(params = {}) {
    return api.get('/events', { params });
  },
  getById(id) {
    return api.get(`/events/${id}`);
  },
  create(data) {
    return api.post('/events', data);
  },
  update(id, data) {
    return api.put(`/events/${id}`, data);
  },
  delete(id) {
    return api.delete(`/events/${id}`);
  },
  // Schedules
  getSchedules(params = {}) {
    return api.get('/events/schedules', { params });
  },
  createSchedule(data) {
    return api.post('/events/schedules', data);
  },
  updateSchedule(id, data) {
    return api.put(`/events/schedules/${id}`, data);
  },
  deleteSchedule(id) {
    return api.delete(`/events/schedules/${id}`);
  }
};
