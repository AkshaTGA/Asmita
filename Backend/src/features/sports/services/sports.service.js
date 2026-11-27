const sportsRepository = require('../repositories/sports.repository');
const auditService = require('../../audit/services/audit.service');

const VALID_ELEMENTS = ['fire', 'earth', 'water', 'air', 'ether'];
const ELEMENT_MAP = {
  fire: 'fire',
  agni: 'fire',
  earth: 'earth',
  prithvi: 'earth',
  water: 'water',
  jal: 'water',
  jala: 'water',
  air: 'air',
  vayu: 'air',
  ether: 'ether',
  space: 'ether',
  akash: 'ether',
  akasha: 'ether'
};

class SportsService {
  async getAllSports() {
    return sportsRepository.getAll();
  }

  async getSportById(id) {
    const sport = await sportsRepository.getById(id);
    if (!sport) {
      throw { statusCode: 404, message: 'Sport not found' };
    }
    return sport;
  }

  async createSport(data, userId, ipAddress) {
    if (!data.name || !data.element) {
      throw { statusCode: 400, message: 'Sport name and element are required' };
    }

    const raw = String(data.element).trim().toLowerCase();
    const mapped = ELEMENT_MAP[raw] || raw;
    if (!VALID_ELEMENTS.includes(mapped)) {
      throw { statusCode: 400, message: `Element must be one of: ${VALID_ELEMENTS.join(', ')}` };
    }

    const created = await sportsRepository.create({
      ...data,
      element: mapped
    });

    await auditService.recordLog({
      userId,
      action: 'CREATE_SPORT',
      entity: 'SPORT',
      entityId: created.id,
      details: { name: created.name, element: created.element },
      ipAddress
    });

    return created;
  }

  async updateSport(id, data, userId, ipAddress) {
    const existing = await sportsRepository.getById(id);
    if (!existing) {
      throw { statusCode: 404, message: 'Sport not found' };
    }

    let updatePayload = { ...data };
    if (data.element) {
      const raw = String(data.element).trim().toLowerCase();
      const mapped = ELEMENT_MAP[raw] || raw;
      if (!VALID_ELEMENTS.includes(mapped)) {
        throw { statusCode: 400, message: `Element must be one of: ${VALID_ELEMENTS.join(', ')}` };
      }
      updatePayload.element = mapped;
    }

    const updated = await sportsRepository.update(id, updatePayload);

    await auditService.recordLog({
      userId,
      action: 'UPDATE_SPORT',
      entity: 'SPORT',
      entityId: id,
      details: data,
      ipAddress
    });

    return updated;
  }

  async deleteSport(id, userId, ipAddress) {
    const deleted = await sportsRepository.delete(id);
    if (!deleted) {
      throw { statusCode: 404, message: 'Sport not found' };
    }

    await auditService.recordLog({
      userId,
      action: 'DELETE_SPORT',
      entity: 'SPORT',
      entityId: id,
      details: { name: deleted.name },
      ipAddress
    });

    return deleted;
  }
}

module.exports = new SportsService();
