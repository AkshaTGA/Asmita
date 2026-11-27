const db = require('../../../database/db');

class VenuesRepository {
  async getAll(filter = {}) {
    if (!db.isMemoryMode) {
      try {
        let query = `
          SELECT v.*, s.name as sport_name, s.element as sport_element_name
          FROM venues v
          LEFT JOIN sports s ON v.sport_id = s.id
          WHERE v.is_active = TRUE
        `;
        const params = [];
        if (filter.type) {
          query += ` AND v.type = $1`;
          params.push(filter.type);
        }
        query += ` ORDER BY v.type DESC, v.name ASC`;
        const res = await db.query(query, params);
        return res.rows;
      } catch (e) {
        console.warn('VenuesRepository.getAll error:', e.message);
      }
    }

    let list = (db.memoryStorage.venues || []).filter(v => v.is_active !== false).map(v => {
      const sport = (db.memoryStorage.sports || []).find(s => s.id === v.sport_id);
      return {
        ...v,
        sport_name: sport ? sport.name : null,
        sport_element_name: sport ? sport.element : null
      };
    });

    if (filter.type) {
      list = list.filter(v => v.type === filter.type);
    }

    return list;
  }

  async getById(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `SELECT v.*, s.name as sport_name, s.element as sport_element_name
           FROM venues v
           LEFT JOIN sports s ON v.sport_id = s.id
           WHERE v.id = $1`,
          [targetId]
        );
        return res.rows[0] || null;
      } catch (e) {
        console.warn('VenuesRepository.getById error:', e.message);
      }
    }

    const v = (db.memoryStorage.venues || []).find(venue => venue.id === targetId);
    if (!v) return null;
    const sport = (db.memoryStorage.sports || []).find(s => s.id === v.sport_id);
    return {
      ...v,
      sport_name: sport ? sport.name : null,
      sport_element_name: sport ? sport.element : null
    };
  }

  async create(data) {
    // Normalize type
    let venueType = data.type || 'sports_venue';
    if (['indoor', 'outdoor', 'pool', 'court', 'track'].includes(venueType)) {
      venueType = 'sports_venue';
    }

    const lat = data.latitude !== undefined && data.latitude !== null && data.latitude !== '' ? parseFloat(data.latitude) : 28.5450;
    const lng = data.longitude !== undefined && data.longitude !== null && data.longitude !== '' ? parseFloat(data.longitude) : 77.1925;
    const desc = data.description || data.location_description || '';
    const directions = data.directions_from_entrance || desc;
    const isPublished = data.is_published !== false;

    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `INSERT INTO venues (name, type, element, sport_id, description, directions_from_entrance, latitude, longitude, image_url, status, is_active, is_published)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, TRUE, $11)
           RETURNING *`,
          [
            data.name,
            venueType,
            data.element || null,
            data.sport_id ? parseInt(data.sport_id, 10) : null,
            desc,
            directions,
            lat,
            lng,
            data.image_url || '/images/cover.jpg',
            data.status || 'active',
            isPublished
          ]
        );
        return res.rows[0];
      } catch (e) {
        console.warn('VenuesRepository.create error:', e.message);
        throw e;
      }
    }

    const id = (db.memoryStorage._counters.venues = (db.memoryStorage._counters.venues || 0) + 1);
    const newVenue = {
      id,
      name: data.name,
      type: venueType,
      element: data.element || null,
      sport_id: data.sport_id ? parseInt(data.sport_id, 10) : null,
      description: desc,
      directions_from_entrance: directions,
      latitude: lat,
      longitude: lng,
      image_url: data.image_url || '/images/cover.jpg',
      status: data.status || 'active',
      is_active: true,
      is_published: isPublished,
      created_at: new Date().toISOString()
    };
    db.memoryStorage.venues = db.memoryStorage.venues || [];
    db.memoryStorage.venues.push(newVenue);
    return newVenue;
  }

  async update(id, data) {
    const targetId = parseInt(id, 10);
    let venueType = data.type;
    if (['indoor', 'outdoor', 'pool', 'court', 'track'].includes(venueType)) {
      venueType = 'sports_venue';
    }

    const desc = data.description || data.location_description;
    const directions = data.directions_from_entrance || desc;
    const lat = data.latitude !== undefined && data.latitude !== '' ? parseFloat(data.latitude) : null;
    const lng = data.longitude !== undefined && data.longitude !== '' ? parseFloat(data.longitude) : null;

    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `UPDATE venues SET
             name = COALESCE($1, name),
             type = COALESCE($2, type),
             element = COALESCE($3, element),
             sport_id = COALESCE($4, sport_id),
             description = COALESCE($5, description),
             directions_from_entrance = COALESCE($6, directions_from_entrance),
             latitude = COALESCE($7, latitude),
             longitude = COALESCE($8, longitude),
             image_url = COALESCE($9, image_url),
             status = COALESCE($10, status),
             is_active = COALESCE($11, is_active),
             is_published = COALESCE($12, is_published),
             updated_at = NOW()
           WHERE id = $13
           RETURNING *`,
          [
            data.name,
            venueType,
            data.element,
            data.sport_id ? parseInt(data.sport_id, 10) : null,
            desc,
            directions,
            lat,
            lng,
            data.image_url,
            data.status,
            data.is_active,
            data.is_published,
            targetId
          ]
        );
        return res.rows[0];
      } catch (e) {
        console.warn('VenuesRepository.update error:', e.message);
        throw e;
      }
    }

    const venue = (db.memoryStorage.venues || []).find(v => v.id === targetId);
    if (!venue) return null;
    Object.assign(venue, data, { updated_at: new Date().toISOString() });
    return venue;
  }

  async delete(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('UPDATE venues SET is_active = FALSE WHERE id = $1 RETURNING *', [targetId]);
        return res.rows[0];
      } catch (e) {
        console.warn('VenuesRepository.delete error:', e.message);
        throw e;
      }
    }

    const venue = (db.memoryStorage.venues || []).find(v => v.id === targetId);
    if (venue) {
      venue.is_active = false;
      return venue;
    }
    return null;
  }
}

module.exports = new VenuesRepository();
