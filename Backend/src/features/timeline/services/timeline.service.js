const timelineRepository = require('../repositories/timeline.repository');
const auditService = require('../../audit/services/audit.service');

class TimelineService {
  async getEvents(includeUnpublished = false) {
    return timelineRepository.getAll(includeUnpublished);
  }

  async getEventById(id) {
    const event = await timelineRepository.getById(id);
    if (!event) {
      throw { statusCode: 404, message: 'Timeline event not found' };
    }
    return event;
  }

  async createEvent(data, userId, ipAddress) {
    if (!data.title || !data.start_time) {
      throw { statusCode: 400, message: 'Event title and start time are required' };
    }

    const created = await timelineRepository.create(data);

    await auditService.recordLog({
      userId,
      action: 'CREATE_TIMELINE_EVENT',
      entity: 'TIMELINE',
      entityId: created.id,
      details: { title: created.title, start: created.start_time },
      ipAddress
    });

    return created;
  }

  async updateEvent(id, data, userId, ipAddress) {
    const existing = await timelineRepository.getById(id);
    if (!existing) {
      throw { statusCode: 404, message: 'Timeline event not found' };
    }

    const updated = await timelineRepository.update(id, data);

    await auditService.recordLog({
      userId,
      action: 'UPDATE_TIMELINE_EVENT',
      entity: 'TIMELINE',
      entityId: id,
      details: data,
      ipAddress
    });

    return updated;
  }

  async deleteEvent(id, userId, ipAddress) {
    const deleted = await timelineRepository.delete(id);
    if (!deleted) {
      throw { statusCode: 404, message: 'Timeline event not found' };
    }

    await auditService.recordLog({
      userId,
      action: 'DELETE_TIMELINE_EVENT',
      entity: 'TIMELINE',
      entityId: id,
      details: { title: deleted.title },
      ipAddress
    });

    return deleted;
  }
}

module.exports = new TimelineService();
