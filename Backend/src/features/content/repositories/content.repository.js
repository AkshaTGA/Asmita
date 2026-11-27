const db = require('../../../database/db');

class ContentRepository {
  // 1. Site Text
  async getSiteText() {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('SELECT * FROM site_content ORDER BY section, id');
        return res.rows;
      } catch (err) {
        console.warn('PostgreSQL error on getSiteText:', err.message);
      }
    }
    return db.memoryStorage.site_content || [];
  }

  async updateSiteText(key, value, section = 'general', label = null) {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `INSERT INTO site_content (key, section, value, label, updated_at)
           VALUES ($1, $2, $3, $4, NOW())
           ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, label = COALESCE(EXCLUDED.label, site_content.label), updated_at = NOW()
           RETURNING *`,
          [key, section, value, label]
        );
        return res.rows[0];
      } catch (err) {
        console.warn('PostgreSQL error on updateSiteText:', err.message);
      }
    }

    const items = db.memoryStorage.site_content;
    const existing = items.find((r) => r.key === key);
    if (existing) {
      existing.value = value;
      if (label) existing.label = label;
      existing.updated_at = new Date().toISOString();
      return existing;
    }
    const newRecord = {
      id: (db.memoryStorage._counters.site_content = (db.memoryStorage._counters.site_content || 0) + 1),
      key,
      section,
      value,
      label: label || key,
      updated_at: new Date().toISOString()
    };
    items.push(newRecord);
    return newRecord;
  }

  // 2. Speakers
  async getSpeakers() {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('SELECT * FROM speakers WHERE is_active = TRUE ORDER BY display_order ASC, id ASC');
        return res.rows;
      } catch (err) {
        console.warn('PostgreSQL error on getSpeakers:', err.message);
      }
    }
    return (db.memoryStorage.speakers || []).filter((s) => s.is_active !== false);
  }

  async createSpeaker(data) {
    const { name, role, bio, image_url, topic, display_order = 0, is_published = true, is_active = true } = data;
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `INSERT INTO speakers (name, role, bio, image_url, topic, display_order, is_active, is_published, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
           RETURNING *`,
          [name, role, bio || '', image_url || '', topic || '', display_order, is_active, is_published]
        );
        return res.rows[0];
      } catch (err) {
        console.warn('PostgreSQL error on createSpeaker:', err.message);
      }
    }
    const id = (db.memoryStorage._counters.speakers = (db.memoryStorage._counters.speakers || 0) + 1);
    const item = { id, name, role, bio, image_url, topic, display_order, is_active, is_published, created_at: new Date().toISOString() };
    db.memoryStorage.speakers.push(item);
    return item;
  }

  async updateSpeaker(id, data) {
    const targetId = parseInt(id, 10);
    const { name, role, bio, image_url, topic, display_order, is_published, is_active } = data;
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `UPDATE speakers SET 
             name = COALESCE($1, name), 
             role = COALESCE($2, role), 
             bio = COALESCE($3, bio), 
             image_url = COALESCE($4, image_url), 
             topic = COALESCE($5, topic), 
             display_order = COALESCE($6, display_order),
             is_published = COALESCE($7, is_published),
             is_active = COALESCE($8, is_active)
           WHERE id = $9 RETURNING *`,
          [name, role, bio, image_url, topic, display_order, is_published, is_active, targetId]
        );
        return res.rows[0];
      } catch (err) {
        console.warn('PostgreSQL error on updateSpeaker:', err.message);
      }
    }
    const item = db.memoryStorage.speakers.find((s) => s.id === targetId);
    if (!item) return null;
    Object.assign(item, data);
    return item;
  }

  async deleteSpeaker(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('DELETE FROM speakers WHERE id = $1 RETURNING id', [targetId]);
        return res.rows[0];
      } catch (err) {
        console.warn('PostgreSQL error on deleteSpeaker:', err.message);
      }
    }
    const idx = db.memoryStorage.speakers.findIndex((s) => s.id === targetId);
    if (idx !== -1) return db.memoryStorage.speakers.splice(idx, 1)[0];
    return null;
  }

  // 3. Sponsors
  async getSponsors() {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('SELECT * FROM sponsors WHERE is_active = TRUE ORDER BY display_order ASC, id ASC');
        return res.rows;
      } catch (err) {
        console.warn('PostgreSQL error on getSponsors:', err.message);
      }
    }
    return (db.memoryStorage.sponsors || []).filter((s) => s.is_active !== false);
  }

  async createSponsor(data) {
    const { name, category, logo_url, website_url, display_order = 0, is_published = true, is_active = true } = data;
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `INSERT INTO sponsors (name, category, logo_url, website_url, display_order, is_active, is_published, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
           RETURNING *`,
          [name, category, logo_url, website_url || '', display_order, is_active, is_published]
        );
        return res.rows[0];
      } catch (err) {
        console.warn('PostgreSQL error on createSponsor:', err.message);
      }
    }
    const id = (db.memoryStorage._counters.sponsors = (db.memoryStorage._counters.sponsors || 0) + 1);
    const item = { id, name, category, logo_url, website_url, display_order, is_active, is_published, created_at: new Date().toISOString() };
    db.memoryStorage.sponsors.push(item);
    return item;
  }

  async updateSponsor(id, data) {
    const targetId = parseInt(id, 10);
    const { name, category, logo_url, website_url, display_order, is_published, is_active } = data;
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `UPDATE sponsors SET 
             name = COALESCE($1, name), 
             category = COALESCE($2, category), 
             logo_url = COALESCE($3, logo_url), 
             website_url = COALESCE($4, website_url), 
             display_order = COALESCE($5, display_order),
             is_published = COALESCE($6, is_published),
             is_active = COALESCE($7, is_active)
           WHERE id = $8 RETURNING *`,
          [name, category, logo_url, website_url, display_order, is_published, is_active, targetId]
        );
        return res.rows[0];
      } catch (err) {
        console.warn('PostgreSQL error on updateSponsor:', err.message);
      }
    }
    const item = db.memoryStorage.sponsors.find((s) => s.id === targetId);
    if (!item) return null;
    Object.assign(item, data);
    return item;
  }

  async deleteSponsor(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('DELETE FROM sponsors WHERE id = $1 RETURNING id', [targetId]);
        return res.rows[0];
      } catch (err) {
        console.warn('PostgreSQL error on deleteSponsor:', err.message);
      }
    }
    const idx = db.memoryStorage.sponsors.findIndex((s) => s.id === targetId);
    if (idx !== -1) return db.memoryStorage.sponsors.splice(idx, 1)[0];
    return null;
  }

  // 4. Schedule Slots
  async getScheduleSlots() {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('SELECT * FROM schedule_slots ORDER BY event_date ASC, start_time ASC');
        return res.rows;
      } catch (err) {
        console.warn('PostgreSQL error on getScheduleSlots:', err.message);
      }
    }
    return db.memoryStorage.schedule_slots || [];
  }

  async createScheduleSlot(data) {
    const { title, sport_category, event_date, start_time, end_time, venue, description, event_id } = data;
    const parsedEventId = event_id ? parseInt(event_id, 10) : null;
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `INSERT INTO schedule_slots (title, sport_category, event_date, start_time, end_time, venue, description, event_id, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
           RETURNING *`,
          [title, sport_category, event_date, start_time, end_time || '', venue, description || '', parsedEventId]
        );
        return res.rows[0];
      } catch (err) {
        console.warn('PostgreSQL error on createScheduleSlot:', err.message);
        throw err;
      }
    }
    const id = (db.memoryStorage._counters.schedule_slots = (db.memoryStorage._counters.schedule_slots || 0) + 1);
    const item = { id, title, sport_category, event_date, start_time, end_time, venue, description, event_id: parsedEventId, created_at: new Date().toISOString() };
    db.memoryStorage.schedule_slots.push(item);
    return item;
  }

  async updateScheduleSlot(id, data) {
    const targetId = parseInt(id, 10);
    const { title, sport_category, event_date, start_time, end_time, venue, description, event_id } = data;
    const parsedEventId = event_id !== undefined ? (event_id ? parseInt(event_id, 10) : null) : undefined;
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `UPDATE schedule_slots SET
             title = COALESCE($1, title),
             sport_category = COALESCE($2, sport_category),
             event_date = COALESCE($3, event_date),
             start_time = COALESCE($4, start_time),
             end_time = COALESCE($5, end_time),
             venue = COALESCE($6, venue),
             description = COALESCE($7, description),
             event_id = COALESCE($8, event_id),
             updated_at = NOW()
           WHERE id = $9 RETURNING *`,
          [title, sport_category, event_date, start_time, end_time, venue, description, parsedEventId !== undefined ? parsedEventId : null, targetId]
        );
        return res.rows[0];
      } catch (err) {
        console.warn('PostgreSQL error on updateScheduleSlot:', err.message);
        throw err;
      }
    }
    const item = db.memoryStorage.schedule_slots.find((s) => s.id === targetId);
    if (!item) return null;
    Object.assign(item, data);
    return item;
  }

  async deleteScheduleSlot(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('DELETE FROM schedule_slots WHERE id = $1 RETURNING id', [targetId]);
        return res.rows[0];
      } catch (err) {
        console.warn('PostgreSQL error on deleteScheduleSlot:', err.message);
      }
    }
    const idx = db.memoryStorage.schedule_slots.findIndex((s) => s.id === targetId);
    if (idx !== -1) return db.memoryStorage.schedule_slots.splice(idx, 1)[0];
    return null;
  }

  // 5. Team Members
  async getTeamMembers() {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('SELECT * FROM team_members ORDER BY display_order ASC, id ASC');
        return res.rows;
      } catch (err) {
        console.warn('PostgreSQL error on getTeamMembers:', err.message);
      }
    }
    return db.memoryStorage.team_members || [];
  }

  async createTeamMember(data) {
    const { name, role, image_url, phone, email, social_link, display_order = 0, is_published = true } = data;
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `INSERT INTO team_members (name, role, image_url, phone, email, social_link, display_order, is_published, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
           RETURNING *`,
          [name, role, image_url || '', phone || '', email || '', social_link || '', display_order, is_published]
        );
        return res.rows[0];
      } catch (err) {
        console.warn('PostgreSQL error on createTeamMember:', err.message);
      }
    }
    const id = (db.memoryStorage._counters.team_members = (db.memoryStorage._counters.team_members || 0) + 1);
    const item = { id, name, role, image_url, phone, email, social_link, display_order, is_published, created_at: new Date().toISOString() };
    db.memoryStorage.team_members.push(item);
    return item;
  }

  async updateTeamMember(id, data) {
    const targetId = parseInt(id, 10);
    const { name, role, image_url, phone, email, social_link, display_order, is_published } = data;
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `UPDATE team_members SET 
             name = COALESCE($1, name), 
             role = COALESCE($2, role), 
             image_url = COALESCE($3, image_url), 
             phone = COALESCE($4, phone), 
             email = COALESCE($5, email), 
             social_link = COALESCE($6, social_link), 
             display_order = COALESCE($7, display_order),
             is_published = COALESCE($8, is_published)
           WHERE id = $9 RETURNING *`,
          [name, role, image_url, phone, email, social_link, display_order, is_published, targetId]
        );
        return res.rows[0];
      } catch (err) {
        console.warn('PostgreSQL error on updateTeamMember:', err.message);
      }
    }
    const item = db.memoryStorage.team_members.find((t) => t.id === targetId);
    if (!item) return null;
    Object.assign(item, data);
    return item;
  }

  async deleteTeamMember(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('DELETE FROM team_members WHERE id = $1 RETURNING id', [targetId]);
        return res.rows[0];
      } catch (err) {
        console.warn('PostgreSQL error on deleteTeamMember:', err.message);
      }
    }
    const idx = db.memoryStorage.team_members.findIndex((t) => t.id === targetId);
    if (idx !== -1) return db.memoryStorage.team_members.splice(idx, 1)[0];
    return null;
  }

  // 6. Registration Cards
  async getRegistrationCards() {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('SELECT * FROM registration_cards ORDER BY id ASC');
        return res.rows;
      } catch (err) {
        console.warn('PostgreSQL error on getRegistrationCards:', err.message);
      }
    }
    return db.memoryStorage.registration_cards || [];
  }

  async createRegistrationCard(data) {
    const { title, event_name, team_size, fee, deadline, registration_url, description, is_open = true } = data;
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `INSERT INTO registration_cards (title, event_name, team_size, fee, deadline, registration_url, description, is_open, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
           RETURNING *`,
          [title, event_name, team_size || '', fee || 'Free', deadline || '', registration_url || '', description || '', is_open]
        );
        return res.rows[0];
      } catch (err) {
        console.warn('PostgreSQL error on createRegistrationCard:', err.message);
      }
    }
    const id = (db.memoryStorage._counters.registration_cards = (db.memoryStorage._counters.registration_cards || 0) + 1);
    const item = { id, title, event_name, team_size, fee, deadline, registration_url, description, is_open, created_at: new Date().toISOString() };
    db.memoryStorage.registration_cards.push(item);
    return item;
  }

  async updateRegistrationCard(id, data) {
    const targetId = parseInt(id, 10);
    const { title, event_name, team_size, fee, deadline, registration_url, description, is_open } = data;
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `UPDATE registration_cards SET title = $1, event_name = $2, team_size = $3, fee = $4, deadline = $5, registration_url = $6, description = $7, is_open = $8
           WHERE id = $9 RETURNING *`,
          [title, event_name, team_size, fee, deadline, registration_url, description, is_open, targetId]
        );
        return res.rows[0];
      } catch (err) {
        console.warn('PostgreSQL error on updateRegistrationCard:', err.message);
      }
    }
    const item = db.memoryStorage.registration_cards.find((r) => r.id === targetId);
    if (!item) return null;
    Object.assign(item, data);
    return item;
  }

  async deleteRegistrationCard(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('DELETE FROM registration_cards WHERE id = $1 RETURNING id', [targetId]);
        return res.rows[0];
      } catch (err) {
        console.warn('PostgreSQL error on deleteRegistrationCard:', err.message);
      }
    }
    const idx = db.memoryStorage.registration_cards.findIndex((r) => r.id === targetId);
    if (idx !== -1) return db.memoryStorage.registration_cards.splice(idx, 1)[0];
    return null;
  }

  // 7. Info Cards
  async getInfoCards() {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('SELECT * FROM info_cards ORDER BY display_order ASC, id ASC');
        return res.rows;
      } catch (err) {
        console.warn('PostgreSQL error on getInfoCards:', err.message);
      }
    }
    return db.memoryStorage.info_cards || [];
  }

  async createInfoCard(data) {
    const { title, category, content, link_url, badge_text, display_order = 0, is_published = true } = data;
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `INSERT INTO info_cards (title, category, content, link_url, badge_text, display_order, is_published, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
           RETURNING *`,
          [title, category, content, link_url || '', badge_text || '', display_order, is_published]
        );
        return res.rows[0];
      } catch (err) {
        console.warn('PostgreSQL error on createInfoCard:', err.message);
      }
    }
    const id = (db.memoryStorage._counters.info_cards = (db.memoryStorage._counters.info_cards || 0) + 1);
    const item = { id, title, category, content, link_url, badge_text, display_order, is_published, created_at: new Date().toISOString() };
    db.memoryStorage.info_cards.push(item);
    return item;
  }

  async updateInfoCard(id, data) {
    const targetId = parseInt(id, 10);
    const { title, category, content, link_url, badge_text, display_order, is_published } = data;
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `UPDATE info_cards SET 
             title = COALESCE($1, title), 
             category = COALESCE($2, category), 
             content = COALESCE($3, content), 
             link_url = COALESCE($4, link_url), 
             badge_text = COALESCE($5, badge_text), 
             display_order = COALESCE($6, display_order),
             is_published = COALESCE($7, is_published)
           WHERE id = $8 RETURNING *`,
          [title, category, content, link_url, badge_text, display_order, is_published, targetId]
        );
        return res.rows[0];
      } catch (err) {
        console.warn('PostgreSQL error on updateInfoCard:', err.message);
      }
    }
    const item = db.memoryStorage.info_cards.find((i) => i.id === targetId);
    if (!item) return null;
    Object.assign(item, data);
    return item;
  }

  async deleteInfoCard(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('DELETE FROM info_cards WHERE id = $1 RETURNING id', [targetId]);
        return res.rows[0];
      } catch (err) {
        console.warn('PostgreSQL error on deleteInfoCard:', err.message);
      }
    }
    const idx = db.memoryStorage.info_cards.findIndex((i) => i.id === targetId);
    if (idx !== -1) return db.memoryStorage.info_cards.splice(idx, 1)[0];
    return null;
  }
}

module.exports = new ContentRepository();
