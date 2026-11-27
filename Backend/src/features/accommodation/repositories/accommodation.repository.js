const db = require('../../../database/db');

class AccommodationRepository {
  // --- Accommodation Blocks ---
  async getAllBlocks(includeUnpublished = false) {
    if (!db.isMemoryMode) {
      try {
        let query = `
          SELECT b.*, v.name as venue_name, v.latitude, v.longitude
          FROM accommodation_blocks b
          LEFT JOIN venues v ON b.venue_id = v.id
        `;
        if (!includeUnpublished) {
          query += ` WHERE b.is_published = TRUE`;
        }
        query += ` ORDER BY b.id ASC`;
        const res = await db.query(query);
        return res.rows;
      } catch (e) {}
    }

    let list = db.memoryStorage.accommodation_blocks.map(b => {
      const venue = db.memoryStorage.venues.find(v => v.id === b.venue_id);
      return {
        ...b,
        venue_name: venue ? venue.name : null,
        latitude: venue ? venue.latitude : 28.5440,
        longitude: venue ? venue.longitude : 77.1890
      };
    });

    if (!includeUnpublished) {
      list = list.filter(b => b.is_published);
    }

    return list;
  }

  async getBlockById(id) {
    const targetId = parseInt(id, 10);
    const blocks = await this.getAllBlocks(true);
    return blocks.find(b => b.id === targetId) || null;
  }

  async createBlock(data) {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `INSERT INTO accommodation_blocks (name, venue_id, gender, capacity, allocated, check_in_time, check_out_time, amenities, instructions, contact_person, contact_phone, is_published)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
           RETURNING *`,
          [data.name, data.venue_id, data.gender || 'All', data.capacity || 200, data.allocated || 0, data.check_in_time, data.check_out_time, JSON.stringify(data.amenities || []), data.instructions, data.contact_person, data.contact_phone, data.is_published !== false]
        );
        return res.rows[0];
      } catch (e) {}
    }

    const id = (db.memoryStorage._counters.accommodation_blocks = (db.memoryStorage._counters.accommodation_blocks || 0) + 1);
    const newBlock = {
      id,
      name: data.name,
      venue_id: data.venue_id ? parseInt(data.venue_id, 10) : null,
      gender: data.gender || 'All',
      capacity: parseInt(data.capacity || 200, 10),
      allocated: parseInt(data.allocated || 0, 10),
      check_in_time: data.check_in_time || '08:00 AM - 08:00 PM',
      check_out_time: data.check_out_time || '11:00 AM',
      amenities: data.amenities || [],
      instructions: data.instructions || '',
      contact_person: data.contact_person || 'Demo Warden',
      contact_phone: data.contact_phone || '+91 98765 00000',
      is_published: data.is_published !== false,
      created_at: new Date().toISOString()
    };
    db.memoryStorage.accommodation_blocks.push(newBlock);
    return newBlock;
  }

  async updateBlock(id, data) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `UPDATE accommodation_blocks SET
             name = COALESCE($1, name),
             venue_id = COALESCE($2, venue_id),
             gender = COALESCE($3, gender),
             capacity = COALESCE($4, capacity),
             allocated = COALESCE($5, allocated),
             check_in_time = COALESCE($6, check_in_time),
             check_out_time = COALESCE($7, check_out_time),
             amenities = COALESCE($8, amenities),
             instructions = COALESCE($9, instructions),
             contact_person = COALESCE($10, contact_person),
             contact_phone = COALESCE($11, contact_phone),
             is_published = COALESCE($12, is_published)
           WHERE id = $13
           RETURNING *`,
          [data.name, data.venue_id, data.gender, data.capacity, data.allocated, data.check_in_time, data.check_out_time, data.amenities ? JSON.stringify(data.amenities) : null, data.instructions, data.contact_person, data.contact_phone, data.is_published, targetId]
        );
        return res.rows[0];
      } catch (e) {}
    }

    const block = db.memoryStorage.accommodation_blocks.find(b => b.id === targetId);
    if (!block) return null;
    Object.assign(block, data);
    return block;
  }

  async deleteBlock(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('DELETE FROM accommodation_blocks WHERE id = $1 RETURNING *', [targetId]);
        return res.rows[0];
      } catch (e) {}
    }

    const idx = db.memoryStorage.accommodation_blocks.findIndex(b => b.id === targetId);
    if (idx !== -1) {
      return db.memoryStorage.accommodation_blocks.splice(idx, 1)[0];
    }
    return null;
  }

  // --- Accommodation Walkthrough Steps ---
  async getAllSteps(includeUnpublished = false) {
    if (!db.isMemoryMode) {
      try {
        let query = `
          SELECT s.*,
                 vs.name as start_facility_name, vs.latitude as start_latitude, vs.longitude as start_longitude,
                 vd.name as destination_facility_name, vd.latitude as destination_latitude, vd.longitude as destination_longitude
          FROM accommodation_steps s
          LEFT JOIN venues vs ON s.start_facility_id = vs.id
          LEFT JOIN venues vd ON s.destination_facility_id = vd.id
        `;
        if (!includeUnpublished) {
          query += ` WHERE s.is_published = TRUE`;
        }
        query += ` ORDER BY s.step_number ASC`;
        const res = await db.query(query);
        return res.rows;
      } catch (e) {}
    }

    let list = db.memoryStorage.accommodation_steps.map(step => {
      const startFac = db.memoryStorage.venues.find(v => v.id === step.start_facility_id);
      const destFac = db.memoryStorage.venues.find(v => v.id === step.destination_facility_id);
      return {
        ...step,
        start_facility_name: startFac ? startFac.name : 'Campus Gate',
        start_latitude: startFac ? startFac.latitude : 28.5420,
        start_longitude: startFac ? startFac.longitude : 77.1910,
        destination_facility_name: destFac ? destFac.name : 'Facility',
        destination_latitude: destFac ? destFac.latitude : 28.5440,
        destination_longitude: destFac ? destFac.longitude : 77.1890
      };
    });

    if (!includeUnpublished) {
      list = list.filter(s => s.is_published);
    }

    return list.sort((a, b) => a.step_number - b.step_number);
  }

  async getStepById(id) {
    const targetId = parseInt(id, 10);
    const steps = await this.getAllSteps(true);
    return steps.find(s => s.id === targetId) || null;
  }

  async createStep(data) {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `INSERT INTO accommodation_steps (step_number, title, description, start_facility_id, destination_facility_id, distance_meters, estimated_minutes, landmarks, image_url, is_published)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           RETURNING *`,
          [data.step_number, data.title, data.description, data.start_facility_id, data.destination_facility_id, data.distance_meters || 100, data.estimated_minutes || 2, data.landmarks, data.image_url, data.is_published !== false]
        );
        return res.rows[0];
      } catch (e) {}
    }

    const id = (db.memoryStorage._counters.accommodation_steps = (db.memoryStorage._counters.accommodation_steps || 0) + 1);
    const newStep = {
      id,
      step_number: parseInt(data.step_number, 10),
      title: data.title,
      description: data.description,
      start_facility_id: data.start_facility_id ? parseInt(data.start_facility_id, 10) : null,
      destination_facility_id: data.destination_facility_id ? parseInt(data.destination_facility_id, 10) : null,
      distance_meters: parseInt(data.distance_meters || 100, 10),
      estimated_minutes: parseInt(data.estimated_minutes || 2, 10),
      landmarks: data.landmarks || '',
      image_url: data.image_url,
      is_published: data.is_published !== false,
      created_at: new Date().toISOString()
    };
    db.memoryStorage.accommodation_steps.push(newStep);
    return newStep;
  }

  async updateStep(id, data) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `UPDATE accommodation_steps SET
             step_number = COALESCE($1, step_number),
             title = COALESCE($2, title),
             description = COALESCE($3, description),
             start_facility_id = COALESCE($4, start_facility_id),
             destination_facility_id = COALESCE($5, destination_facility_id),
             distance_meters = COALESCE($6, distance_meters),
             estimated_minutes = COALESCE($7, estimated_minutes),
             landmarks = COALESCE($8, landmarks),
             image_url = COALESCE($9, image_url),
             is_published = COALESCE($10, is_published)
           WHERE id = $11
           RETURNING *`,
          [data.step_number, data.title, data.description, data.start_facility_id, data.destination_facility_id, data.distance_meters, data.estimated_minutes, data.landmarks, data.image_url, data.is_published, targetId]
        );
        return res.rows[0];
      } catch (e) {}
    }

    const step = db.memoryStorage.accommodation_steps.find(s => s.id === targetId);
    if (!step) return null;
    Object.assign(step, data);
    return step;
  }

  async deleteStep(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('DELETE FROM accommodation_steps WHERE id = $1 RETURNING *', [targetId]);
        return res.rows[0];
      } catch (e) {}
    }

    const idx = db.memoryStorage.accommodation_steps.findIndex(s => s.id === targetId);
    if (idx !== -1) {
      return db.memoryStorage.accommodation_steps.splice(idx, 1)[0];
    }
    return null;
  }
}

module.exports = new AccommodationRepository();
