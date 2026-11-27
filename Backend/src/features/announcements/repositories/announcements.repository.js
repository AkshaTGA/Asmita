const db = require('../../../database/db');

class AnnouncementsRepository {
  async getAll(includeUnpublished = false) {
    if (!db.isMemoryMode) {
      try {
        let query = `
          SELECT a.*, v.name as venue_name, s.name as sport_name
          FROM announcements a
          LEFT JOIN venues v ON a.venue_id = v.id
          LEFT JOIN sports s ON a.sport_id = s.id
        `;
        if (!includeUnpublished) {
          query += ` WHERE a.is_published = TRUE AND (a.expiry_date IS NULL OR a.expiry_date > NOW())`;
        }
        query += ` ORDER BY CASE priority
                     WHEN 'URGENT' THEN 1
                     WHEN 'HIGH' THEN 2
                     WHEN 'NORMAL' THEN 3
                     WHEN 'LOW' THEN 4
                     ELSE 5 END, a.publish_date DESC`;
        const res = await db.query(query);
        return res.rows;
      } catch (e) {}
    }

    let list = db.memoryStorage.announcements.map(a => {
      const venue = db.memoryStorage.venues.find(v => v.id === a.venue_id);
      const sport = db.memoryStorage.sports.find(s => s.id === a.sport_id);
      return {
        ...a,
        venue_name: venue ? venue.name : null,
        sport_name: sport ? sport.name : null
      };
    });

    if (!includeUnpublished) {
      list = list.filter(a => a.is_published);
    }

    const priorityWeight = { URGENT: 1, HIGH: 2, NORMAL: 3, LOW: 4 };
    return list.sort((a, b) => (priorityWeight[a.priority] || 5) - (priorityWeight[b.priority] || 5) || new Date(b.publish_date) - new Date(a.publish_date));
  }

  async getById(id) {
    const targetId = parseInt(id, 10);
    const list = await this.getAll(true);
    return list.find(a => a.id === targetId) || null;
  }

  async create(data) {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `INSERT INTO announcements (title, content, category, priority, venue_id, sport_id, match_id, is_published, publish_date, expiry_date)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           RETURNING *`,
          [data.title, data.content, data.category || 'General', data.priority || 'NORMAL', data.venue_id, data.sport_id, data.match_id, data.is_published !== false, data.publish_date || new Date().toISOString(), data.expiry_date]
        );
        return res.rows[0];
      } catch (e) {}
    }

    const id = (db.memoryStorage._counters.announcements = (db.memoryStorage._counters.announcements || 0) + 1);
    const newAnnouncement = {
      id,
      title: data.title,
      content: data.content,
      category: data.category || 'General',
      priority: data.priority || 'NORMAL',
      venue_id: data.venue_id ? parseInt(data.venue_id, 10) : null,
      sport_id: data.sport_id ? parseInt(data.sport_id, 10) : null,
      match_id: data.match_id ? parseInt(data.match_id, 10) : null,
      is_published: data.is_published !== false,
      publish_date: data.publish_date || new Date().toISOString(),
      expiry_date: data.expiry_date || null,
      created_at: new Date().toISOString()
    };
    db.memoryStorage.announcements.push(newAnnouncement);
    return newAnnouncement;
  }

  async update(id, data) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `UPDATE announcements SET
             title = COALESCE($1, title),
             content = COALESCE($2, content),
             category = COALESCE($3, category),
             priority = COALESCE($4, priority),
             venue_id = COALESCE($5, venue_id),
             sport_id = COALESCE($6, sport_id),
             match_id = COALESCE($7, match_id),
             is_published = COALESCE($8, is_published),
             publish_date = COALESCE($9, publish_date),
             expiry_date = COALESCE($10, expiry_date)
           WHERE id = $11
           RETURNING *`,
          [data.title, data.content, data.category, data.priority, data.venue_id, data.sport_id, data.match_id, data.is_published, data.publish_date, data.expiry_date, targetId]
        );
        return res.rows[0];
      } catch (e) {}
    }

    const announcement = db.memoryStorage.announcements.find(a => a.id === targetId);
    if (!announcement) return null;
    Object.assign(announcement, data);
    return announcement;
  }

  async delete(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('DELETE FROM announcements WHERE id = $1 RETURNING *', [targetId]);
        return res.rows[0];
      } catch (e) {}
    }

    const idx = db.memoryStorage.announcements.findIndex(a => a.id === targetId);
    if (idx !== -1) {
      return db.memoryStorage.announcements.splice(idx, 1)[0];
    }
    return null;
  }
}

module.exports = new AnnouncementsRepository();
