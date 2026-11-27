const db = require('../../../database/db');

class SportsRepository {
  async getAll() {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('SELECT * FROM sports ORDER BY id ASC');
        return res.rows;
      } catch (e) {
        console.warn('SportsRepository.getAll error:', e.message);
      }
    }
    return db.memoryStorage.sports || [];
  }

  async getById(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('SELECT * FROM sports WHERE id = $1', [targetId]);
        return res.rows[0] || null;
      } catch (e) {
        console.warn('SportsRepository.getById error:', e.message);
      }
    }
    return (db.memoryStorage.sports || []).find(s => s.id === targetId) || null;
  }

  async create(data) {
    const minPlayers = parseInt(data.min_players_per_team || data.min_players || 1, 10);
    const maxPlayers = parseInt(data.max_players_per_team || data.max_players || 15, 10);
    const element = (data.element || 'ether').toLowerCase();
    const category = data.category || 'General';
    const isPublished = data.is_published !== false;

    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `INSERT INTO sports (name, element, category, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url, venue, event_date, event_time, registration_link, is_published)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
           RETURNING *`,
          [
            data.name,
            element,
            category,
            data.description || '',
            data.rules_summary || '',
            minPlayers,
            maxPlayers,
            data.scoring_type || 'points',
            data.icon || 'Flame',
            data.image_url || '/images/cover.jpg',
            data.venue || '',
            data.event_date || '10 - 12 December 2026',
            data.event_time || '',
            data.registration_link || '/sports',
            isPublished
          ]
        );
        return res.rows[0];
      } catch (e) {
        console.warn('SportsRepository.create error:', e.message);
        throw e;
      }
    }

    const id = (db.memoryStorage._counters.sports = (db.memoryStorage._counters.sports || 0) + 1);
    const newSport = {
      id,
      name: data.name,
      element,
      category,
      description: data.description,
      rules_summary: data.rules_summary,
      min_players_per_team: minPlayers,
      max_players_per_team: maxPlayers,
      scoring_type: data.scoring_type || 'points',
      icon: data.icon || 'Flame',
      image_url: data.image_url || '/images/cover.jpg',
      venue: data.venue || '',
      event_date: data.event_date || '10 - 12 December 2026',
      event_time: data.event_time || '',
      registration_link: data.registration_link || '/sports',
      is_published: isPublished,
      created_at: new Date().toISOString()
    };
    db.memoryStorage.sports = db.memoryStorage.sports || [];
    db.memoryStorage.sports.push(newSport);
    return newSport;
  }

  async update(id, data) {
    const targetId = parseInt(id, 10);
    const minPlayers = data.min_players_per_team !== undefined ? parseInt(data.min_players_per_team, 10) : (data.min_players !== undefined ? parseInt(data.min_players, 10) : null);
    const maxPlayers = data.max_players_per_team !== undefined ? parseInt(data.max_players_per_team, 10) : (data.max_players !== undefined ? parseInt(data.max_players, 10) : null);
    const element = data.element ? data.element.toLowerCase() : null;

    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `UPDATE sports SET
             name = COALESCE($1, name),
             element = COALESCE($2, element),
             category = COALESCE($3, category),
             description = COALESCE($4, description),
             rules_summary = COALESCE($5, rules_summary),
             min_players_per_team = COALESCE($6, min_players_per_team),
             max_players_per_team = COALESCE($7, max_players_per_team),
             scoring_type = COALESCE($8, scoring_type),
             icon = COALESCE($9, icon),
             image_url = COALESCE($10, image_url),
             venue = COALESCE($11, venue),
             event_date = COALESCE($12, event_date),
             event_time = COALESCE($13, event_time),
             registration_link = COALESCE($14, registration_link),
             is_published = COALESCE($15, is_published)
           WHERE id = $16
           RETURNING *`,
          [
            data.name,
            element,
            data.category,
            data.description,
            data.rules_summary,
            minPlayers,
            maxPlayers,
            data.scoring_type,
            data.icon,
            data.image_url,
            data.venue,
            data.event_date,
            data.event_time,
            data.registration_link,
            data.is_published,
            targetId
          ]
        );
        return res.rows[0];
      } catch (e) {
        console.warn('SportsRepository.update error:', e.message);
        throw e;
      }
    }

    const sport = (db.memoryStorage.sports || []).find(s => s.id === targetId);
    if (!sport) return null;
    if (element) data.element = element;
    if (minPlayers !== null) data.min_players_per_team = minPlayers;
    if (maxPlayers !== null) data.max_players_per_team = maxPlayers;
    Object.assign(sport, data);
    return sport;
  }

  async delete(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('DELETE FROM sports WHERE id = $1 RETURNING *', [targetId]);
        return res.rows[0];
      } catch (e) {
        console.warn('SportsRepository.delete error:', e.message);
        throw e;
      }
    }

    const idx = (db.memoryStorage.sports || []).findIndex(s => s.id === targetId);
    if (idx !== -1) {
      return db.memoryStorage.sports.splice(idx, 1)[0];
    }
    return null;
  }
}

module.exports = new SportsRepository();
