const db = require('../../../database/db');

class MediaRepository {
  async getAll(filter = {}) {
    if (!db.isMemoryMode) {
      try {
        let query = 'SELECT * FROM media_assets WHERE is_active = TRUE';
        const params = [];
        if (filter.placement && filter.placement !== 'ALL') {
          query += ' AND placement = $1';
          params.push(filter.placement);
        }
        query += ' ORDER BY created_at DESC';
        const res = await db.query(query, params);
        return res.rows;
      } catch (err) {
        console.warn('PostgreSQL MediaRepository.getAll error, using fallback:', err.message);
      }
    }

    let list = (db.memoryStorage.media_assets || []).filter(m => m.is_active !== false);
    if (filter.placement && filter.placement !== 'ALL') {
      list = list.filter(m => m.placement === filter.placement);
    }
    return list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  async getById(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('SELECT * FROM media_assets WHERE id = $1', [targetId]);
        return res.rows[0] || null;
      } catch (err) {
        console.warn('PostgreSQL MediaRepository.getById error:', err.message);
      }
    }
    return (db.memoryStorage.media_assets || []).find(m => m.id === targetId) || null;
  }

  async create(data) {
    const { filename, url, placement = 'general', alt_text = '', file_size = 0, mime_type = 'image/jpeg' } = data;

    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `INSERT INTO media_assets (filename, url, placement, alt_text, file_size, mime_type, is_active, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, TRUE, NOW())
           RETURNING *`,
          [filename, url, placement, alt_text, file_size, mime_type]
        );
        return res.rows[0];
      } catch (err) {
        console.warn('PostgreSQL MediaRepository.create error:', err.message);
      }
    }

    const id = (db.memoryStorage._counters.media_assets = (db.memoryStorage._counters.media_assets || 0) + 1);
    const item = {
      id,
      filename,
      url,
      placement,
      alt_text,
      file_size,
      mime_type,
      is_active: true,
      created_at: new Date().toISOString()
    };
    if (!db.memoryStorage.media_assets) db.memoryStorage.media_assets = [];
    db.memoryStorage.media_assets.push(item);
    return item;
  }

  async update(id, data) {
    const targetId = parseInt(id, 10);
    const { url, placement, alt_text, is_active } = data;

    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `UPDATE media_assets SET
             url = COALESCE($1, url),
             placement = COALESCE($2, placement),
             alt_text = COALESCE($3, alt_text),
             is_active = COALESCE($4, is_active)
           WHERE id = $5
           RETURNING *`,
          [url, placement, alt_text, is_active, targetId]
        );
        return res.rows[0] || null;
      } catch (err) {
        console.warn('PostgreSQL MediaRepository.update error:', err.message);
      }
    }

    const item = (db.memoryStorage.media_assets || []).find(m => m.id === targetId);
    if (!item) return null;
    if (url !== undefined) item.url = url;
    if (placement !== undefined) item.placement = placement;
    if (alt_text !== undefined) item.alt_text = alt_text;
    if (is_active !== undefined) item.is_active = is_active;
    return item;
  }

  async delete(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('UPDATE media_assets SET is_active = FALSE WHERE id = $1 RETURNING *', [targetId]);
        return res.rows[0] || null;
      } catch (err) {
        console.warn('PostgreSQL MediaRepository.delete error:', err.message);
      }
    }

    const item = (db.memoryStorage.media_assets || []).find(m => m.id === targetId);
    if (!item) return null;
    item.is_active = false;
    return item;
  }
}

module.exports = new MediaRepository();
