const announcementsRepository = require('../repositories/announcements.repository');
const auditService = require('../../audit/services/audit.service');

class AnnouncementsService {
  async getAnnouncements(includeUnpublished = false) {
    return announcementsRepository.getAll(includeUnpublished);
  }

  async getAnnouncementById(id) {
    const announcement = await announcementsRepository.getById(id);
    if (!announcement) {
      throw { statusCode: 404, message: 'Announcement not found' };
    }
    return announcement;
  }

  async createAnnouncement(data, userId, ipAddress) {
    if (!data.title || !data.content) {
      throw { statusCode: 400, message: 'Title and content are required' };
    }

    const created = await announcementsRepository.create(data);

    await auditService.recordLog({
      userId,
      action: 'CREATE_ANNOUNCEMENT',
      entity: 'ANNOUNCEMENT',
      entityId: created.id,
      details: { title: created.title, priority: created.priority },
      ipAddress
    });

    return created;
  }

  async updateAnnouncement(id, data, userId, ipAddress) {
    const updated = await announcementsRepository.update(id, data);
    if (!updated) {
      throw { statusCode: 404, message: 'Announcement not found' };
    }

    await auditService.recordLog({
      userId,
      action: 'UPDATE_ANNOUNCEMENT',
      entity: 'ANNOUNCEMENT',
      entityId: id,
      details: data,
      ipAddress
    });

    return updated;
  }

  async deleteAnnouncement(id, userId, ipAddress) {
    const deleted = await announcementsRepository.delete(id);
    if (!deleted) {
      throw { statusCode: 404, message: 'Announcement not found' };
    }

    await auditService.recordLog({
      userId,
      action: 'DELETE_ANNOUNCEMENT',
      entity: 'ANNOUNCEMENT',
      entityId: id,
      details: { title: deleted.title },
      ipAddress
    });

    return deleted;
  }
}

module.exports = new AnnouncementsService();
