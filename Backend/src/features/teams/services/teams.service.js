const teamsRepository = require('../repositories/teams.repository');
const auditService = require('../../audit/services/audit.service');

const normName = (s) => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();

class TeamsService {
  // The captain is a team member: keep them on the roster so they get individual standings.
  async ensureCaptainOnRoster(teamId, captainName) {
    const name = String(captainName || '').trim();
    if (!name || normName(name) === 'team captain') return; // placeholder written when no captain was given
    const roster = await teamsRepository.getParticipantsByTeam(teamId);
    if (roster.some((p) => normName(p.full_name) === normName(name))) return;
    await teamsRepository.addParticipant(teamId, { full_name: name.slice(0, 100), role: 'captain' });
  }

  async getAllTeams(filter) {
    return teamsRepository.getAll(filter);
  }

  // Public callers must not see hidden teams; admins opt in with includeUnpublished.
  async getVisibleTeamById(id, includeUnpublished) {
    const team = await this.getTeamById(id);
    if (team.is_published === false && !includeUnpublished) {
      throw { statusCode: 404, message: 'Team not found' };
    }
    return team;
  }

  async getTeamById(id) {
    const team = await teamsRepository.getById(id);
    if (!team) {
      throw { statusCode: 404, message: 'Team not found' };
    }
    return team;
  }

  async createTeam(data, userId, ipAddress) {
    if (!data.name || !data.short_code || !data.sport_id || !data.college_name) {
      throw { statusCode: 400, message: 'Team name, short code, sport, and college name are required' };
    }

    const created = await teamsRepository.create(data);
    await this.ensureCaptainOnRoster(created.id, created.captain_name);

    await auditService.recordLog({
      userId,
      action: 'CREATE_TEAM',
      entity: 'TEAM',
      entityId: created.id,
      details: { name: created.name, short_code: created.short_code },
      ipAddress
    });

    return created;
  }

  async updateTeam(id, data, userId, ipAddress) {
    const existing = await teamsRepository.getById(id);
    if (!existing) {
      throw { statusCode: 404, message: 'Team not found' };
    }

    const updated = await teamsRepository.update(id, data);
    if (updated && data.captain_name !== undefined) await this.ensureCaptainOnRoster(updated.id, updated.captain_name);

    await auditService.recordLog({
      userId,
      action: 'UPDATE_TEAM',
      entity: 'TEAM',
      entityId: id,
      details: data,
      ipAddress
    });

    return updated;
  }

  async deleteTeam(id, userId, ipAddress) {
    const deleted = await teamsRepository.delete(id);
    if (!deleted) {
      throw { statusCode: 404, message: 'Team not found' };
    }

    await auditService.recordLog({
      userId,
      action: 'DELETE_TEAM',
      entity: 'TEAM',
      entityId: id,
      details: { name: deleted.name },
      ipAddress
    });

    return deleted;
  }

  async getParticipantsByTeam(teamId) {
    return teamsRepository.getParticipantsByTeam(teamId);
  }

  async getAllParticipants() {
    return teamsRepository.getAllParticipants();
  }

  async addParticipant(teamId, data, userId, ipAddress) {
    const fullName = data.full_name || data.name;
    if (!fullName) {
      throw { statusCode: 400, message: 'Participant full name is required' };
    }
    const roster = await teamsRepository.getParticipantsByTeam(teamId);
    if (roster.some((p) => normName(p.full_name) === normName(fullName))) {
      throw { statusCode: 409, message: `${String(fullName).trim()} is already on this team` };
    }
    const payload = { ...data, full_name: fullName };
    const created = await teamsRepository.addParticipant(teamId, payload);
    await auditService.recordLog({
      userId,
      action: 'ADD_PARTICIPANT',
      entity: 'PARTICIPANT',
      entityId: created.id,
      details: { teamId, name: created.full_name },
      ipAddress
    });
    return created;
  }

  async updateParticipant(participantId, data, userId, ipAddress) {
    const payload = { ...data };
    if (data.name && !data.full_name) {
      payload.full_name = data.name;
    }
    const updated = await teamsRepository.updateParticipant(participantId, payload);
    if (!updated) {
      throw { statusCode: 404, message: 'Participant not found' };
    }
    await auditService.recordLog({
      userId,
      action: 'UPDATE_PARTICIPANT',
      entity: 'PARTICIPANT',
      entityId: participantId,
      details: data,
      ipAddress
    });
    return updated;
  }

  async deleteParticipant(participantId, userId, ipAddress) {
    const deleted = await teamsRepository.deleteParticipant(participantId);
    if (!deleted) {
      throw { statusCode: 404, message: 'Participant not found' };
    }
    await auditService.recordLog({
      userId,
      action: 'DELETE_PARTICIPANT',
      entity: 'PARTICIPANT',
      entityId: participantId,
      details: { name: deleted.full_name },
      ipAddress
    });
    return deleted;
  }

  async updateRegistrationStatus(teamId, status, userId, ipAddress) {
    const valid = ['CONFIRMED', 'PENDING', 'REJECTED'];
    if (!valid.includes(status)) {
      throw { statusCode: 400, message: 'Status must be CONFIRMED, PENDING, or REJECTED' };
    }
    const updated = await teamsRepository.update(teamId, { registration_status: status });
    if (!updated) {
      throw { statusCode: 404, message: 'Team not found' };
    }
    await auditService.recordLog({
      userId,
      action: 'UPDATE_REGISTRATION_STATUS',
      entity: 'TEAM',
      entityId: teamId,
      details: { status },
      ipAddress
    });
    return updated;
  }
}

module.exports = new TeamsService();
