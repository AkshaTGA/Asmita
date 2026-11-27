const db = require('../../../database/db');

class EventsRepository {
  async getAll(includeUnpublished = false) {
    if (!db.isMemoryMode) {
      try {
        let query = `
          SELECT 
            e.id, e.title, e.description, e.date, e.time, e.venue, e.image_url, 
            e.status, e.category, e.is_published, e.created_at, e.updated_at,
            COALESCE(
              json_agg(
                json_build_object(
                  'id', s.id,
                  'event_id', s.event_id,
                  'title', s.title,
                  'sport_category', s.sport_category,
                  'event_date', s.event_date,
                  'start_time', s.start_time,
                  'end_time', s.end_time,
                  'venue', s.venue,
                  'description', s.description
                ) ORDER BY s.sort_order ASC, s.id ASC
              ) FILTER (WHERE s.id IS NOT NULL), '[]'::json
            ) as schedules
          FROM events e
          LEFT JOIN schedule_slots s ON s.event_id = e.id${includeUnpublished ? '' : ' AND s.is_published = TRUE'}
        `;
        if (!includeUnpublished) {
          query += ` WHERE e.is_published = TRUE`;
        }
        query += ` GROUP BY e.id ORDER BY e.sort_order ASC, e.id ASC`;

        const res = await db.query(query);
        return res.rows;
      } catch (err) {
        console.error('EventsRepository.getAll error from Neon:', err.message);
        throw err;
      }
    }

    // Memory fallback
    let list = (db.memoryStorage.events || []).map(e => {
      const schedules = (db.memoryStorage.schedule_slots || []).filter(s => s.event_id === e.id);
      return { ...e, schedules };
    });
    if (!includeUnpublished) {
      list = list.filter(e => e.is_published !== false);
    }
    return list;
  }

  async getById(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const query = `
          SELECT 
            e.id, e.title, e.description, e.date, e.time, e.venue, e.image_url, 
            e.status, e.category, e.is_published, e.created_at, e.updated_at,
            COALESCE(
              json_agg(
                json_build_object(
                  'id', s.id,
                  'event_id', s.event_id,
                  'title', s.title,
                  'sport_category', s.sport_category,
                  'event_date', s.event_date,
                  'start_time', s.start_time,
                  'end_time', s.end_time,
                  'venue', s.venue,
                  'description', s.description
                ) ORDER BY s.id ASC
              ) FILTER (WHERE s.id IS NOT NULL), '[]'::json
            ) as schedules
          FROM events e
          LEFT JOIN schedule_slots s ON s.event_id = e.id
          WHERE e.id = $1
          GROUP BY e.id
        `;
        const res = await db.query(query, [targetId]);
        return res.rows[0] || null;
      } catch (err) {
        console.error('EventsRepository.getById error from Neon:', err.message);
        throw err;
      }
    }

    const item = (db.memoryStorage.events || []).find(e => e.id === targetId);
    if (!item) return null;
    const schedules = (db.memoryStorage.schedule_slots || []).filter(s => s.event_id === targetId);
    return { ...item, schedules };
  }

  async create(data) {
    const {
      title,
      description = '',
      date = 'Day 1 - Dec 10',
      time = '10:00 AM',
      venue = 'Main Campus Arena',
      image_url = '/images/cover.jpg',
      status = 'Upcoming',
      category = 'General',
      is_published = true,
      sort_order = 0
    } = data;

    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `INSERT INTO events (title, description, date, time, venue, image_url, status, category, is_published, sort_order, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
           RETURNING *`,
          [title.trim(), description, date, time, venue, image_url || '/images/cover.jpg', status, category, is_published, Number(sort_order) || 0]
        );
        return { ...res.rows[0], schedules: [] };
      } catch (err) {
        console.error('EventsRepository.create error from Neon:', err.message);
        throw err;
      }
    }

    if (!db.memoryStorage._counters.events) {
      db.memoryStorage._counters.events = Math.max(0, ...(db.memoryStorage.events || []).map(e => e.id || 0));
    }
    const id = ++db.memoryStorage._counters.events;
    const newEvent = {
      id,
      title: title.trim(),
      description,
      date,
      time,
      venue,
      image_url: image_url || '/images/cover.jpg',
      status,
      category,
      is_published,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      schedules: []
    };
    db.memoryStorage.events = db.memoryStorage.events || [];
    db.memoryStorage.events.push(newEvent);
    return newEvent;
  }

  async update(id, data) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `UPDATE events SET
             title = COALESCE($1, title),
             description = COALESCE($2, description),
             date = COALESCE($3, date),
             time = COALESCE($4, time),
             venue = COALESCE($5, venue),
             image_url = COALESCE($6, image_url),
             status = COALESCE($7, status),
             category = COALESCE($8, category),
             is_published = COALESCE($9, is_published),
             sort_order = COALESCE($10, sort_order),
             updated_at = NOW()
           WHERE id = $11
           RETURNING *`,
          [
            data.title ? data.title.trim() : null,
            data.description !== undefined ? data.description : null,
            data.date || null,
            data.time || null,
            data.venue || null,
            data.image_url || null,
            data.status || null,
            data.category || null,
            data.is_published !== undefined ? data.is_published : null,
            data.sort_order !== undefined && data.sort_order !== '' ? Number(data.sort_order) : null,
            targetId
          ]
        );
        if (!res.rows[0]) return null;
        return this.getById(targetId);
      } catch (err) {
        console.error('EventsRepository.update error from Neon:', err.message);
        throw err;
      }
    }

    const item = (db.memoryStorage.events || []).find(e => e.id === targetId);
    if (!item) return null;
    Object.assign(item, data, { updated_at: new Date().toISOString() });
    return this.getById(targetId);
  }

  async delete(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        // Unlink or delete associated schedules
        await db.query('UPDATE schedule_slots SET event_id = NULL WHERE event_id = $1', [targetId]);
        const res = await db.query('DELETE FROM events WHERE id = $1 RETURNING *', [targetId]);
        return res.rows[0] || null;
      } catch (err) {
        console.error('EventsRepository.delete error from Neon:', err.message);
        throw err;
      }
    }

    const idx = (db.memoryStorage.events || []).findIndex(e => e.id === targetId);
    if (idx !== -1) {
      const deleted = db.memoryStorage.events.splice(idx, 1)[0];
      (db.memoryStorage.schedule_slots || []).forEach(s => {
        if (s.event_id === targetId) s.event_id = null;
      });
      return deleted;
    }
    return null;
  }

  // --- Schedules Management ---
  async getAllSchedules(eventId = null, includeUnpublished = false) {
    if (!db.isMemoryMode) {
      try {
        let query = `
          SELECT s.*, e.title as event_title
          FROM schedule_slots s
          LEFT JOIN events e ON s.event_id = e.id
        `;
        const params = [];
        const where = [];
        if (eventId) {
          where.push(`s.event_id = $1`);
          params.push(parseInt(eventId, 10));
        }
        if (!includeUnpublished) where.push('s.is_published = TRUE');
        if (where.length) query += ` WHERE ${where.join(' AND ')}`;
        query += ` ORDER BY s.sort_order ASC, s.id ASC`;

        const res = await db.query(query, params);
        return res.rows;
      } catch (err) {
        console.error('EventsRepository.getAllSchedules error from Neon:', err.message);
        throw err;
      }
    }

    let list = (db.memoryStorage.schedule_slots || []).map(s => {
      const ev = (db.memoryStorage.events || []).find(e => e.id === s.event_id);
      return { ...s, event_title: ev ? ev.title : null };
    });
    if (eventId) {
      const eid = parseInt(eventId, 10);
      list = list.filter(s => s.event_id === eid);
    }
    return list;
  }

  async createSchedule(data) {
    const {
      event_id = null,
      title,
      sport_category = 'General',
      event_date,
      start_time,
      end_time = '',
      venue,
      description = '',
      match_id = null,
      is_published = true,
      sort_order = 0
    } = data;

    const parsedEventId = event_id ? parseInt(event_id, 10) : null;

    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `INSERT INTO schedule_slots (event_id, title, sport_category, event_date, start_time, end_time, venue, description, match_id, is_published, sort_order, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW(), NOW())
           RETURNING *`,
          [parsedEventId, title.trim(), sport_category, event_date, start_time, end_time || '', venue, description || '', match_id ? parseInt(match_id, 10) : null, is_published !== false, Number(sort_order) || 0]
        );
        return res.rows[0];
      } catch (err) {
        console.error('EventsRepository.createSchedule error from Neon:', err.message);
        throw err;
      }
    }

    if (!db.memoryStorage._counters.schedule_slots) {
      db.memoryStorage._counters.schedule_slots = Math.max(0, ...(db.memoryStorage.schedule_slots || []).map(s => s.id || 0));
    }
    const id = ++db.memoryStorage._counters.schedule_slots;
    const item = {
      id,
      event_id: parsedEventId,
      title: title.trim(),
      sport_category,
      event_date,
      start_time,
      end_time: end_time || '',
      venue,
      description: description || '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    db.memoryStorage.schedule_slots = db.memoryStorage.schedule_slots || [];
    db.memoryStorage.schedule_slots.push(item);
    return item;
  }

  async updateSchedule(id, data) {
    const targetId = parseInt(id, 10);
    const {
      event_id,
      title,
      sport_category,
      event_date,
      start_time,
      end_time,
      venue,
      description,
      match_id,
      is_published,
      sort_order
    } = data;

    const parsedEventId = event_id !== undefined ? (event_id ? parseInt(event_id, 10) : null) : undefined;

    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `UPDATE schedule_slots SET
             event_id = COALESCE($1, event_id),
             title = COALESCE($2, title),
             sport_category = COALESCE($3, sport_category),
             event_date = COALESCE($4, event_date),
             start_time = COALESCE($5, start_time),
             end_time = COALESCE($6, end_time),
             venue = COALESCE($7, venue),
             description = COALESCE($8, description),
             match_id = CASE WHEN $9::boolean THEN $10::int ELSE match_id END,
             is_published = COALESCE($11, is_published),
             sort_order = COALESCE($12, sort_order),
             updated_at = NOW()
           WHERE id = $13
           RETURNING *`,
          [
            parsedEventId !== undefined ? parsedEventId : null,
            title ? title.trim() : null,
            sport_category || null,
            event_date || null,
            start_time || null,
            end_time !== undefined ? end_time : null,
            venue || null,
            description !== undefined ? description : null,
            match_id !== undefined,
            match_id ? parseInt(match_id, 10) : null,
            is_published !== undefined ? is_published : null,
            sort_order !== undefined && sort_order !== '' ? Number(sort_order) : null,
            targetId
          ]
        );
        return res.rows[0] || null;
      } catch (err) {
        console.error('EventsRepository.updateSchedule error from Neon:', err.message);
        throw err;
      }
    }

    const item = (db.memoryStorage.schedule_slots || []).find(s => s.id === targetId);
    if (!item) return null;
    if (parsedEventId !== undefined) item.event_id = parsedEventId;
    if (title) item.title = title.trim();
    if (sport_category) item.sport_category = sport_category;
    if (event_date) item.event_date = event_date;
    if (start_time) item.start_time = start_time;
    if (end_time !== undefined) item.end_time = end_time;
    if (venue) item.venue = venue;
    if (description !== undefined) item.description = description;
    item.updated_at = new Date().toISOString();
    return item;
  }

  async deleteSchedule(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('DELETE FROM schedule_slots WHERE id = $1 RETURNING *', [targetId]);
        return res.rows[0] || null;
      } catch (err) {
        console.error('EventsRepository.deleteSchedule error from Neon:', err.message);
        throw err;
      }
    }

    const idx = (db.memoryStorage.schedule_slots || []).findIndex(s => s.id === targetId);
    if (idx !== -1) {
      return db.memoryStorage.schedule_slots.splice(idx, 1)[0];
    }
    return null;
  }
}

module.exports = new EventsRepository();
