const eventsRepository = require('../repositories/events.repository');
const auditService = require('../../audit/services/audit.service');

class EventsService {
  async getAllEvents(includeUnpublished = false) {
    return eventsRepository.getAll(includeUnpublished);
  }

  async getEventById(id) {
    const event = await eventsRepository.getById(id);
    if (!event) {
      throw { statusCode: 404, message: 'Event not found' };
    }
    return event;
  }

  async createEvent(data, userId, ipAddress) {
    if (!data.title || !data.title.trim()) {
      throw { statusCode: 400, message: 'Event title is required' };
    }

    const validStatuses = ['Upcoming', 'Ongoing', 'Completed', 'Cancelled', 'SCHEDULED', 'IN_PROGRESS', 'DELAYED'];
    let status = data.status || 'Upcoming';
    // Normalize status
    if (status.toLowerCase() === 'upcoming' || status.toLowerCase() === 'scheduled') status = 'Upcoming';
    else if (status.toLowerCase() === 'ongoing' || status.toLowerCase() === 'in_progress') status = 'Ongoing';
    else if (status.toLowerCase() === 'completed') status = 'Completed';
    else if (status.toLowerCase() === 'cancelled') status = 'Cancelled';

    const event = await eventsRepository.create({
      ...data,
      status
    });

    await auditService.recordLog({
      userId,
      action: 'CREATE_EVENT',
      entity: 'EVENT',
      entityId: event.id,
      details: { title: event.title, date: event.date, venue: event.venue, status: event.status },
      ipAddress
    });

    return event;
  }

  async updateEvent(id, data, userId, ipAddress) {
    const existing = await eventsRepository.getById(id);
    if (!existing) {
      throw { statusCode: 404, message: 'Event not found' };
    }

    let status = data.status;
    if (status) {
      if (status.toLowerCase() === 'upcoming' || status.toLowerCase() === 'scheduled') status = 'Upcoming';
      else if (status.toLowerCase() === 'ongoing' || status.toLowerCase() === 'in_progress') status = 'Ongoing';
      else if (status.toLowerCase() === 'completed') status = 'Completed';
      else if (status.toLowerCase() === 'cancelled') status = 'Cancelled';
      data.status = status;
    }

    const updated = await eventsRepository.update(id, data);

    await auditService.recordLog({
      userId,
      action: 'UPDATE_EVENT',
      entity: 'EVENT',
      entityId: id,
      details: {
        title: updated.title,
        status: updated.status,
        date: updated.date,
        venue: updated.venue,
        changes: data
      },
      ipAddress
    });

    return updated;
  }

  async deleteEvent(id, userId, ipAddress) {
    const existing = await eventsRepository.getById(id);
    if (!existing) {
      throw { statusCode: 404, message: 'Event not found' };
    }

    const deleted = await eventsRepository.delete(id);

    await auditService.recordLog({
      userId,
      action: 'DELETE_EVENT',
      entity: 'EVENT',
      entityId: id,
      details: { title: existing.title, date: existing.date },
      ipAddress
    });

    return deleted;
  }

  // --- Schedules Service ---
  async getAllSchedules(eventId, includeUnpublished = false) {
    return eventsRepository.getAllSchedules(eventId, includeUnpublished);
  }

  async createSchedule(data, userId, ipAddress) {
    if (!data.title || !data.title.trim()) {
      throw { statusCode: 400, message: 'Schedule title is required' };
    }
    if (!data.event_date || !data.event_date.trim()) {
      throw { statusCode: 400, message: 'Schedule date is required' };
    }
    if (!data.start_time || !data.start_time.trim()) {
      throw { statusCode: 400, message: 'Schedule start time is required' };
    }
    if (!data.venue || !data.venue.trim()) {
      throw { statusCode: 400, message: 'Schedule venue is required' };
    }

    if (data.event_id) {
      const parentEvent = await eventsRepository.getById(data.event_id);
      if (!parentEvent) {
        throw { statusCode: 400, message: `Parent event with ID ${data.event_id} does not exist` };
      }
    }

    const schedule = await eventsRepository.createSchedule(data);

    await auditService.recordLog({
      userId,
      action: 'CREATE_EVENT_SCHEDULE',
      entity: 'SCHEDULE_SLOT',
      entityId: schedule.id,
      details: { title: schedule.title, event_id: schedule.event_id, date: schedule.event_date, venue: schedule.venue },
      ipAddress
    });

    return schedule;
  }

  async updateSchedule(id, data, userId, ipAddress) {
    const existing = (await eventsRepository.getAllSchedules(null, true)).find(s => s.id === parseInt(id, 10));
    if (!existing) {
      throw { statusCode: 404, message: 'Schedule slot not found' };
    }

    if (data.event_id) {
      const parentEvent = await eventsRepository.getById(data.event_id);
      if (!parentEvent) {
        throw { statusCode: 400, message: `Parent event with ID ${data.event_id} does not exist` };
      }
    }

    const updated = await eventsRepository.updateSchedule(id, data);

    await auditService.recordLog({
      userId,
      action: 'UPDATE_EVENT_SCHEDULE',
      entity: 'SCHEDULE_SLOT',
      entityId: id,
      details: { title: updated.title, event_id: updated.event_id, changes: data },
      ipAddress
    });

    return updated;
  }

  async deleteSchedule(id, userId, ipAddress) {
    const existing = (await eventsRepository.getAllSchedules(null, true)).find(s => s.id === parseInt(id, 10));
    if (!existing) {
      throw { statusCode: 404, message: 'Schedule slot not found' };
    }

    const deleted = await eventsRepository.deleteSchedule(id);

    await auditService.recordLog({
      userId,
      action: 'DELETE_EVENT_SCHEDULE',
      entity: 'SCHEDULE_SLOT',
      entityId: id,
      details: { title: existing.title, event_id: existing.event_id },
      ipAddress
    });

    return deleted;
  }
}

module.exports = new EventsService();
