const accommodationRepository = require('../repositories/accommodation.repository');
const auditService = require('../../audit/services/audit.service');

const DEMO_NOTICE = 'Demo accommodation walkthrough. All locations, instructions, room information, and contacts are sample data and must be verified by the organizers.';

class AccommodationService {
  async getOverview() {
    const blocks = await accommodationRepository.getAllBlocks(false);
    const steps = await accommodationRepository.getAllSteps(false);

    return {
      demoNotice: DEMO_NOTICE,
      blocks,
      steps,
      totalCapacity: blocks.reduce((sum, b) => sum + (b.capacity || 0), 0),
      totalAllocated: blocks.reduce((sum, b) => sum + (b.allocated || 0), 0),
      faqs: [
        {
          q: 'Where do team contingents check in upon campus arrival?',
          a: 'All teams first report to the Registration Desk (Welcome Plaza) to collect biometric badges before heading to Accommodation Block A (North) or Block B (South).'
        },
        {
          q: 'What are the check-in and check-out timings for demo accommodation?',
          a: 'Check-in is permitted from 08:00 AM to 08:00 PM. Check-out on departure day is by 11:00 AM.'
        },
        {
          q: 'Are meals provided near the accommodation blocks?',
          a: 'Yes, the Central Food Court is located 150 meters from both residential wings and provides nutritious athlete meal plans.'
        },
        {
          q: 'Who do I contact in case of a medical emergency at night?',
          a: 'The Medical Centre operates 24/7 with on-call physiotherapists and emergency transport (Demo Contact: +91 98765 00000).'
        }
      ]
    };
  }

  // Blocks
  async getAllBlocks(includeUnpublished) {
    return accommodationRepository.getAllBlocks(includeUnpublished);
  }

  async getBlockById(id) {
    const block = await accommodationRepository.getBlockById(id);
    if (!block) throw { statusCode: 404, message: 'Accommodation block not found' };
    return block;
  }

  async createBlock(data, userId, ipAddress) {
    if (!data.name) throw { statusCode: 400, message: 'Block name is required' };
    const created = await accommodationRepository.createBlock(data);
    await auditService.recordLog({
      userId,
      action: 'CREATE_ACCOMMODATION_BLOCK',
      entity: 'ACCOMMODATION_BLOCK',
      entityId: created.id,
      details: { name: created.name },
      ipAddress
    });
    return created;
  }

  async updateBlock(id, data, userId, ipAddress) {
    const updated = await accommodationRepository.updateBlock(id, data);
    if (!updated) throw { statusCode: 404, message: 'Accommodation block not found' };
    await auditService.recordLog({
      userId,
      action: 'UPDATE_ACCOMMODATION_BLOCK',
      entity: 'ACCOMMODATION_BLOCK',
      entityId: id,
      details: data,
      ipAddress
    });
    return updated;
  }

  async deleteBlock(id, userId, ipAddress) {
    const deleted = await accommodationRepository.deleteBlock(id);
    if (!deleted) throw { statusCode: 404, message: 'Accommodation block not found' };
    await auditService.recordLog({
      userId,
      action: 'DELETE_ACCOMMODATION_BLOCK',
      entity: 'ACCOMMODATION_BLOCK',
      entityId: id,
      details: { name: deleted.name },
      ipAddress
    });
    return deleted;
  }

  // Walkthrough Steps
  async getAllSteps(includeUnpublished) {
    return accommodationRepository.getAllSteps(includeUnpublished);
  }

  async getStepById(id) {
    const step = await accommodationRepository.getStepById(id);
    if (!step) throw { statusCode: 404, message: 'Walkthrough step not found' };
    return step;
  }

  async createStep(data, userId, ipAddress) {
    if (!data.title || !data.description || data.step_number === undefined) {
      throw { statusCode: 400, message: 'Step number, title, and description are required' };
    }
    const created = await accommodationRepository.createStep(data);
    await auditService.recordLog({
      userId,
      action: 'CREATE_WALKTHROUGH_STEP',
      entity: 'ACCOMMODATION_STEP',
      entityId: created.id,
      details: { step_number: created.step_number, title: created.title },
      ipAddress
    });
    return created;
  }

  async updateStep(id, data, userId, ipAddress) {
    const updated = await accommodationRepository.updateStep(id, data);
    if (!updated) throw { statusCode: 404, message: 'Walkthrough step not found' };
    await auditService.recordLog({
      userId,
      action: 'UPDATE_WALKTHROUGH_STEP',
      entity: 'ACCOMMODATION_STEP',
      entityId: id,
      details: data,
      ipAddress
    });
    return updated;
  }

  async deleteStep(id, userId, ipAddress) {
    const deleted = await accommodationRepository.deleteStep(id);
    if (!deleted) throw { statusCode: 404, message: 'Walkthrough step not found' };
    await auditService.recordLog({
      userId,
      action: 'DELETE_WALKTHROUGH_STEP',
      entity: 'ACCOMMODATION_STEP',
      entityId: id,
      details: { title: deleted.title },
      ipAddress
    });
    return deleted;
  }
}

module.exports = new AccommodationService();
