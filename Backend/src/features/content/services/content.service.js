const contentRepository = require('../repositories/content.repository');

// Sponsor image URLs: trim, require http(s) or a site-relative path, and turn common
// "share page" links (which return HTML, not an image) into direct image URLs.
function normalizeImageUrl(raw) {
  const value = String(raw ?? '').trim();
  if (!value) return value;
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  let url;
  try {
    url = new URL(value);
  } catch (err) {
    throw { statusCode: 400, message: 'Image URL must be a full http(s) link, e.g. https://example.com/logo.png' };
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw { statusCode: 400, message: 'Image URL must start with http:// or https://' };
  }
  // Google Drive: /file/d/<id>/view, /open?id=<id>, /uc?id=<id>
  if (url.hostname === 'drive.google.com') {
    const id = (url.pathname.match(/\/file\/d\/([^/]+)/) || [])[1] || url.searchParams.get('id');
    if (id) return `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1600`;
  }
  // Dropbox: ?dl=0 serves a preview page; raw=1 serves the file.
  if (/(^|\.)dropbox\.com$/.test(url.hostname) && url.searchParams.has('dl')) {
    url.searchParams.delete('dl');
    url.searchParams.set('raw', '1');
    return url.toString();
  }
  return value;
}

class ContentService {
  // Site Text
  async getSiteText() {
    return contentRepository.getSiteText();
  }

  async updateSiteText(key, value, section, label) {
    if (!key || value === undefined) {
      throw { statusCode: 400, message: 'Key and value are required' };
    }
    return contentRepository.updateSiteText(key, value, section, label);
  }

  // Speakers
  async getSpeakers() {
    return contentRepository.getSpeakers();
  }

  async createSpeaker(data) {
    if (!data.name || !data.role) {
      throw { statusCode: 400, message: 'Speaker name and role are required' };
    }
    return contentRepository.createSpeaker(data);
  }

  async updateSpeaker(id, data) {
    const updated = await contentRepository.updateSpeaker(id, data);
    if (!updated) throw { statusCode: 404, message: 'Speaker not found' };
    return updated;
  }

  async deleteSpeaker(id) {
    const deleted = await contentRepository.deleteSpeaker(id);
    if (!deleted) throw { statusCode: 404, message: 'Speaker not found' };
    return deleted;
  }

  // Sponsors
  async getSponsors() {
    return contentRepository.getSponsors();
  }

  async createSponsor(data) {
    const logoUrl = normalizeImageUrl(data.logo_url);
    if (!data.name || !data.category || !logoUrl) {
      throw { statusCode: 400, message: 'Sponsor name, category, and logo URL are required' };
    }
    return contentRepository.createSponsor({ ...data, logo_url: logoUrl });
  }

  async updateSponsor(id, data) {
    const payload = { ...data };
    if (payload.logo_url !== undefined && payload.logo_url !== null) {
      payload.logo_url = normalizeImageUrl(payload.logo_url);
      if (!payload.logo_url) throw { statusCode: 400, message: 'Logo URL cannot be empty' };
    }
    const updated = await contentRepository.updateSponsor(id, payload);
    if (!updated) throw { statusCode: 404, message: 'Sponsor not found' };
    return updated;
  }

  async deleteSponsor(id) {
    const deleted = await contentRepository.deleteSponsor(id);
    if (!deleted) throw { statusCode: 404, message: 'Sponsor not found' };
    return deleted;
  }

  // Schedule Slots
  async getScheduleSlots() {
    return contentRepository.getScheduleSlots();
  }

  async createScheduleSlot(data) {
    if (!data.title || !data.sport_category || !data.event_date || !data.start_time || !data.venue) {
      throw { statusCode: 400, message: 'Title, category, date, start time, and venue are required' };
    }
    return contentRepository.createScheduleSlot(data);
  }

  async updateScheduleSlot(id, data) {
    const updated = await contentRepository.updateScheduleSlot(id, data);
    if (!updated) throw { statusCode: 404, message: 'Schedule slot not found' };
    return updated;
  }

  async deleteScheduleSlot(id) {
    const deleted = await contentRepository.deleteScheduleSlot(id);
    if (!deleted) throw { statusCode: 404, message: 'Schedule slot not found' };
    return deleted;
  }

  // Team Members
  async getTeamMembers() {
    return contentRepository.getTeamMembers();
  }

  async createTeamMember(data) {
    if (!data.name || !data.role) {
      throw { statusCode: 400, message: 'Member name and role are required' };
    }
    return contentRepository.createTeamMember(data);
  }

  async updateTeamMember(id, data) {
    const updated = await contentRepository.updateTeamMember(id, data);
    if (!updated) throw { statusCode: 404, message: 'Team member not found' };
    return updated;
  }

  async deleteTeamMember(id) {
    const deleted = await contentRepository.deleteTeamMember(id);
    if (!deleted) throw { statusCode: 404, message: 'Team member not found' };
    return deleted;
  }

  // Registration Cards
  async getRegistrationCards() {
    return contentRepository.getRegistrationCards();
  }

  async createRegistrationCard(data) {
    if (!data.title || !data.event_name) {
      throw { statusCode: 400, message: 'Title and event name are required' };
    }
    return contentRepository.createRegistrationCard(data);
  }

  async updateRegistrationCard(id, data) {
    const updated = await contentRepository.updateRegistrationCard(id, data);
    if (!updated) throw { statusCode: 404, message: 'Registration card not found' };
    return updated;
  }

  async deleteRegistrationCard(id) {
    const deleted = await contentRepository.deleteRegistrationCard(id);
    if (!deleted) throw { statusCode: 404, message: 'Registration card not found' };
    return deleted;
  }

  // Info Cards
  async getInfoCards() {
    return contentRepository.getInfoCards();
  }

  async createInfoCard(data) {
    if (!data.title || !data.category || !data.content) {
      throw { statusCode: 400, message: 'Title, category, and content are required' };
    }
    return contentRepository.createInfoCard(data);
  }

  async updateInfoCard(id, data) {
    const updated = await contentRepository.updateInfoCard(id, data);
    if (!updated) throw { statusCode: 404, message: 'Info card not found' };
    return updated;
  }

  async deleteInfoCard(id) {
    const deleted = await contentRepository.deleteInfoCard(id);
    if (!deleted) throw { statusCode: 404, message: 'Info card not found' };
    return deleted;
  }
}

module.exports = new ContentService();
module.exports.normalizeImageUrl = normalizeImageUrl;
