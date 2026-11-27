const venuesRepository = require('../repositories/venues.repository');
const auditService = require('../../audit/services/audit.service');
const db = require('../../../database/db');

class VenuesService {
  async getAllVenues(filter) {
    return venuesRepository.getAll(filter);
  }

  async getVenueById(id) {
    const venue = await venuesRepository.getById(id);
    if (!venue) {
      throw { statusCode: 404, message: 'Venue not found' };
    }
    return venue;
  }

  async getVenueDetails(id) {
    const venue = await this.getVenueById(id);
    const targetId = parseInt(id, 10);

    // Connected live match
    const liveMatch = db.memoryStorage.matches.find(m => m.venue_id === targetId && m.status === 'LIVE');
    let enrichedLiveMatch = null;
    if (liveMatch) {
      const teamA = db.memoryStorage.teams.find(t => t.id === liveMatch.team_a_id);
      const teamB = db.memoryStorage.teams.find(t => t.id === liveMatch.team_b_id);
      enrichedLiveMatch = {
        ...liveMatch,
        team_a_name: teamA ? teamA.name : 'Team A',
        team_b_name: teamB ? teamB.name : 'Team B',
        team_a_code: teamA ? teamA.short_code : 'TMA',
        team_b_code: teamB ? teamB.short_code : 'TMB'
      };
    }

    // Upcoming fixtures at this venue
    const upcomingMatches = db.memoryStorage.matches
      .filter(m => m.venue_id === targetId && m.status === 'UPCOMING')
      .slice(0, 5)
      .map(m => {
        const teamA = db.memoryStorage.teams.find(t => t.id === m.team_a_id);
        const teamB = db.memoryStorage.teams.find(t => t.id === m.team_b_id);
        return {
          ...m,
          team_a_name: teamA ? teamA.name : 'Team A',
          team_b_name: teamB ? teamB.name : 'Team B',
          team_a_code: teamA ? teamA.short_code : 'TMA',
          team_b_code: teamB ? teamB.short_code : 'TMB'
        };
      });

    // Sport-specific leaderboard preview
    let sportLeaderboard = [];
    if (venue.sport_id) {
      sportLeaderboard = db.memoryStorage.teams
        .filter(t => t.sport_id === venue.sport_id)
        .sort((a, b) => (b.points || 0) - (a.points || 0) || (b.wins || 0) - (a.wins || 0))
        .slice(0, 4);
    }

    // Announcements related to this venue
    const venueAnnouncements = db.memoryStorage.announcements.filter(
      a => a.venue_id === targetId && a.is_published
    );

    // If it's an accommodation block facility, pull accommodation block info
    let accommodationInfo = null;
    if (venue.type === 'facility' && venue.name.toLowerCase().includes('accommodation')) {
      accommodationInfo = db.memoryStorage.accommodation_blocks.find(
        b => b.venue_id === targetId || b.name.includes(venue.name)
      );
    }

    return {
      venue,
      liveMatch: enrichedLiveMatch,
      nextMatch: upcomingMatches[0] || null,
      upcomingMatches,
      leaderboardPreview: sportLeaderboard,
      announcements: venueAnnouncements,
      accommodationInfo,
      demoNotice: 'Demo campus and sample venue data. Actual college locations will be added after confirmation.'
    };
  }

  async createVenue(data, userId, ipAddress) {
    if (!data.name || !data.type) {
      throw { statusCode: 400, message: 'Venue name and type are required' };
    }

    const created = await venuesRepository.create(data);

    await auditService.recordLog({
      userId,
      action: 'CREATE_VENUE',
      entity: 'VENUE',
      entityId: created.id,
      details: { name: created.name, type: created.type },
      ipAddress
    });

    return created;
  }

  async updateVenue(id, data, userId, ipAddress) {
    const existing = await venuesRepository.getById(id);
    if (!existing) {
      throw { statusCode: 404, message: 'Venue not found' };
    }

    const updated = await venuesRepository.update(id, data);

    await auditService.recordLog({
      userId,
      action: 'UPDATE_VENUE',
      entity: 'VENUE',
      entityId: id,
      details: data,
      ipAddress
    });

    return updated;
  }

  async deleteVenue(id, userId, ipAddress) {
    const deleted = await venuesRepository.delete(id);
    if (!deleted) {
      throw { statusCode: 404, message: 'Venue not found' };
    }

    await auditService.recordLog({
      userId,
      action: 'DELETE_VENUE',
      entity: 'VENUE',
      entityId: id,
      details: { name: deleted.name },
      ipAddress
    });

    return deleted;
  }
}

module.exports = new VenuesService();
