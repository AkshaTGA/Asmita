const db = require('../../../database/db');

class TimelineRepository {
  async getAll(includeUnpublished = false) {
    if (!db.isMemoryMode) {
      try {
        let query = `
          SELECT t.*, v.name as venue_name, s.name as sport_name
          FROM timeline_events t
          LEFT JOIN venues v ON t.venue_id = v.id
          LEFT JOIN sports s ON t.sport_id = s.id
        `;
        if (!includeUnpublished) {
          query += ` WHERE t.is_published = TRUE`;
        }
        query += ` ORDER BY t.start_time ASC`;
        const res = await db.query(query);
        return res.rows;
      } catch (e) {}
    }

    let list = db.memoryStorage.timeline_events.map(t => {
      const venue = db.memoryStorage.venues.find(v => v.id === t.venue_id);
      const sport = db.memoryStorage.sports.find(s => s.id === t.sport_id);
      return {
        ...t,
        venue_name: venue ? venue.name : null,
        sport_name: sport ? sport.name : null
      };
    });

    if (!includeUnpublished) {
      list = list.filter(t => t.is_published);
    }

    return list.sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
  }

  async getById(id) {
    const targetId = parseInt(id, 10);
    const list = await this.getAll(true);
    return list.find(t => t.id === targetId) || null;
  }

  async create(data) {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `INSERT INTO timeline_events (title, description, venue_id, sport_id, event_category, start_time, end_time, status, is_published)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           RETURNING *`,
          [data.title, data.description, data.venue_id, data.sport_id, data.event_category || 'Match', data.start_time, data.end_time, data.status || 'SCHEDULED', data.is_published !== false]
        );
        return res.rows[0];
      } catch (e) {}
    }

    const id = (db.memoryStorage._counters.timeline_events = (db.memoryStorage._counters.timeline_events || 0) + 1);
    const newEvent = {
      id,
      title: data.title,
      description: data.description,
      venue_id: data.venue_id ? parseInt(data.venue_id, 10) : null,
      sport_id: data.sport_id ? parseInt(data.sport_id, 10) : null,
      event_category: data.event_category || 'Match',
      start_time: data.start_time,
      end_time: data.end_time || null,
      status: data.status || 'SCHEDULED',
      is_published: data.is_published !== false,
      created_at: new Date().toISOString()
    };
    db.memoryStorage.timeline_events.push(newEvent);
    return newEvent;
  }

  async update(id, data) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `UPDATE timeline_events SET
             title = COALESCE($1, title),
             description = COALESCE($2, description),
             venue_id = COALESCE($3, venue_id),
             sport_id = COALESCE($4, sport_id),
             event_category = COALESCE($5, event_category),
             start_time = COALESCE($6, start_time),
             end_time = COALESCE($7, end_time),
             status = COALESCE($8, status),
             is_published = COALESCE($9, is_published)
           WHERE id = $10
           RETURNING *`,
          [data.title, data.description, data.venue_id, data.sport_id, data.event_category, data.start_time, data.end_time, data.status, data.is_published, targetId]
        );
        return res.rows[0];
      } catch (e) {}
    }

    const event = db.memoryStorage.timeline_events.find(t => t.id === targetId);
    if (!event) return null;
    Object.assign(event, data);
    return event;
  }

  async delete(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('DELETE FROM timeline_events WHERE id = $1 RETURNING *', [targetId]);
        return res.rows[0];
      } catch (e) {}
    }

    const idx = db.memoryStorage.timeline_events.findIndex(t => t.id === targetId);
    if (idx !== -1) {
      return db.memoryStorage.timeline_events.splice(idx, 1)[0];
    }
    return null;
  }
}

module.exports = new TimelineRepository();
