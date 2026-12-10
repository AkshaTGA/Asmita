const db = require('../../../database/db');

function formatEntryLabel(entry) {
  const name = String(entry.name || entry.full_name || 'TBD').trim();
  return entry.college ? `${name} (${entry.college})` : name;
}

function enrichMatch(m) {
  const details = m.score_details && typeof m.score_details === 'object' ? m.score_details : {};
  const entries = Array.isArray(details.entries) ? details.entries : [];
  const enriched = { ...m, score_details: details, entries };

  if (!m.team_a_id && !m.team_b_id && entries.length >= 2) {
    const mid = Math.ceil(entries.length / 2);
    enriched.team_a_name = entries.slice(0, mid).map(formatEntryLabel).join(', ');
    enriched.team_b_name = entries.slice(mid).map(formatEntryLabel).join(', ');
    enriched.team_a_code = `ENTRIES (${entries.length})`;
    enriched.team_b_code = details.event_label || m.round_name || 'HEAT';
  }

  return enriched;
}

class MatchesRepository {
  async getAll(filter = {}) {
    if (!db.isMemoryMode) {
      try {
        let query = `
          SELECT m.*,
                 s.name as sport_name, s.element as sport_element, s.scoring_type,
                 COALESCE(ta.name, 'TBD') as team_a_name, COALESCE(ta.short_code, 'TBD') as team_a_code, ta.logo_url as team_a_logo,
                 COALESCE(tb.name, 'TBD') as team_b_name, COALESCE(tb.short_code, 'TBD') as team_b_code, tb.logo_url as team_b_logo,
                 v.name as venue_name, v.latitude as venue_latitude, v.longitude as venue_longitude,
                 st.name as stage_name, st.stage_order as stage_order
          FROM matches m
          JOIN sports s ON m.sport_id = s.id
          LEFT JOIN teams ta ON m.team_a_id = ta.id
          LEFT JOIN teams tb ON m.team_b_id = tb.id
          LEFT JOIN venues v ON m.venue_id = v.id
          LEFT JOIN tournament_stages st ON m.stage_id = st.id
          WHERE 1=1
        `;
        const params = [];
        let pIdx = 1;

        if (filter.sportId) {
          query += ` AND m.sport_id = $${pIdx++}`;
          params.push(parseInt(filter.sportId, 10));
        }
        if (filter.venueId) {
          query += ` AND m.venue_id = $${pIdx++}`;
          params.push(parseInt(filter.venueId, 10));
        }
        if (filter.status) {
          query += ` AND m.status = $${pIdx++}`;
          params.push(filter.status);
        }
        if (filter.stageId) {
          query += ` AND m.stage_id = $${pIdx++}`;
          params.push(parseInt(filter.stageId, 10));
        }
        if (!filter.includeUnpublished) {
          query += ` AND m.is_published = TRUE`;
        }

        query += ` ORDER BY m.scheduled_start ASC`;
        const res = await db.query(query, params);
        return res.rows.map(enrichMatch);
      } catch (e) {}
    }

    let list = db.memoryStorage.matches.map(m => {
      const sport = db.memoryStorage.sports.find(s => s.id === m.sport_id);
      const teamA = db.memoryStorage.teams.find(t => t.id === m.team_a_id);
      const teamB = db.memoryStorage.teams.find(t => t.id === m.team_b_id);
      const venue = db.memoryStorage.venues.find(v => v.id === m.venue_id);

      return enrichMatch({
        ...m,
        sport_name: sport ? sport.name : 'Unknown',
        sport_element: sport ? sport.element : 'ether',
        scoring_type: sport ? sport.scoring_type : 'points',
        team_a_name: teamA ? teamA.name : 'TBD',
        team_a_code: teamA ? teamA.short_code : 'TBD',
        team_a_logo: teamA ? teamA.logo_url : null,
        team_b_name: teamB ? teamB.name : 'TBD',
        team_b_code: teamB ? teamB.short_code : 'TBD',
        team_b_logo: teamB ? teamB.logo_url : null,
        venue_name: venue ? venue.name : 'TBD',
        venue_latitude: venue ? venue.latitude : null,
        venue_longitude: venue ? venue.longitude : null
      });
    });

    if (filter.sportId) {
      list = list.filter(m => m.sport_id === parseInt(filter.sportId, 10));
    }
    if (filter.venueId) {
      list = list.filter(m => m.venue_id === parseInt(filter.venueId, 10));
    }
    if (filter.status) {
      list = list.filter(m => m.status === filter.status);
    }
    if (filter.stageId) {
      list = list.filter(m => m.stage_id === parseInt(filter.stageId, 10));
    }
    if (!filter.includeUnpublished) {
      list = list.filter(m => m.is_published !== false);
    }

    return list.sort((a, b) => new Date(a.scheduled_start) - new Date(b.scheduled_start));
  }

  async getById(id) {
    const targetId = parseInt(id, 10);
    const matches = await this.getAll({ includeUnpublished: true });
    return matches.find(m => m.id === targetId) || null;
  }

  async checkConflicts(venueId, teamAId, teamBId, scheduledStart, excludeMatchId = null) {
    const targetStart = new Date(scheduledStart).getTime();
    const conflictWindowMs = 75 * 60 * 1000; // 75 minutes buffer

    const allMatches = await this.getAll({ includeUnpublished: true });
    const matches = allMatches.filter(m => 
      m.id !== parseInt(excludeMatchId || 0, 10) && 
      m.status !== 'COMPLETED' && 
      m.status !== 'CANCELLED'
    );

    for (const m of matches) {
      const mTime = new Date(m.scheduled_start).getTime();
      const diff = Math.abs(targetStart - mTime);

      if (diff < conflictWindowMs) {
        if (venueId && m.venue_id === parseInt(venueId, 10)) {
          return { hasConflict: true, reason: `Venue is already booked for match #${m.id} around this time.` };
        }
        if (m.team_a_id === parseInt(teamAId, 10) || m.team_b_id === parseInt(teamAId, 10)) {
          return { hasConflict: true, reason: `Team A is already scheduled in match #${m.id} around this time.` };
        }
        if (m.team_a_id === parseInt(teamBId, 10) || m.team_b_id === parseInt(teamBId, 10)) {
          return { hasConflict: true, reason: `Team B is already scheduled in match #${m.id} around this time.` };
        }
      }
    }

    return { hasConflict: false };
  }

  async create(data) {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `INSERT INTO matches (sport_id, team_a_id, team_b_id, venue_id, scheduled_start, scheduled_end, status, current_score_a, current_score_b, score_details, round_name,
                                stage_id, stage_slot, team_a_source, team_b_source, is_published)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
           RETURNING *`,
          [data.sport_id, data.team_a_id || null, data.team_b_id || null, data.venue_id || null, data.scheduled_start, data.scheduled_end || null,
           data.status || 'UPCOMING', '0', '0', JSON.stringify(data.score_details || {}), data.round_name || 'Group Stage',
           data.stage_id || null, data.stage_slot || null,
           data.team_a_source ? JSON.stringify(data.team_a_source) : null,
           data.team_b_source ? JSON.stringify(data.team_b_source) : null,
           data.is_published !== false]
        );
        return res.rows[0];
      } catch (e) {
        console.warn('MatchesRepository.create error:', e.message);
        throw e;
      }
    }

    const id = (db.memoryStorage._counters.matches = (db.memoryStorage._counters.matches || 0) + 1);
    const newMatch = {
      id,
      sport_id: parseInt(data.sport_id, 10),
      team_a_id: data.team_a_id ? parseInt(data.team_a_id, 10) : null,
      team_b_id: data.team_b_id ? parseInt(data.team_b_id, 10) : null,
      venue_id: data.venue_id ? parseInt(data.venue_id, 10) : null,
      stage_id: data.stage_id ? parseInt(data.stage_id, 10) : null,
      stage_slot: data.stage_slot ? parseInt(data.stage_slot, 10) : null,
      is_published: data.is_published !== false,
      scheduled_start: data.scheduled_start,
      scheduled_end: data.scheduled_end || null,
      status: data.status || 'UPCOMING',
      current_score_a: '0',
      current_score_b: '0',
      score_details: data.score_details || {},
      winner_team_id: null,
      round_name: data.round_name || 'Group Stage',
      last_score_update: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    db.memoryStorage.matches.push(newMatch);
    return newMatch;
  }

  async update(id, data) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const NULLABLE = ['team_a_id', 'team_b_id', 'venue_id', 'scheduled_end', 'winner_team_id', 'stage_id', 'stage_slot', 'team_a_source', 'team_b_source'];
        const REQUIRED = ['sport_id', 'scheduled_start', 'status', 'current_score_a', 'current_score_b', 'round_name', 'is_published'];
        const JSON_COLS = ['team_a_source', 'team_b_source', 'score_details'];
        const sets = [];
        const values = [];
        for (const col of [...NULLABLE, ...REQUIRED, 'score_details']) {
          if (data[col] === undefined) continue;
          if (data[col] === null && !NULLABLE.includes(col)) continue;
          values.push(JSON_COLS.includes(col) && data[col] !== null ? JSON.stringify(data[col]) : data[col]);
          sets.push(`${col} = $${values.length}`);
        }
        sets.push('last_score_update = NOW()', 'updated_at = NOW()');
        values.push(targetId);
        const res = await db.query(
          `UPDATE matches SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING *`,
          values
        );
        return res.rows[0];
      } catch (e) {
        console.warn('MatchesRepository.update error:', e.message);
        throw e;
      }
    }

    const match = db.memoryStorage.matches.find(m => m.id === targetId);
    if (!match) return null;
    Object.assign(match, data, {
      updated_at: new Date().toISOString(),
      last_score_update: new Date().toISOString()
    });
    return match;
  }

  async delete(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('DELETE FROM matches WHERE id = $1 RETURNING *', [targetId]);
        return res.rows[0];
      } catch (e) {
        console.warn('MatchesRepository.delete error:', e.message);
        throw e;
      }
    }

    const idx = db.memoryStorage.matches.findIndex(m => m.id === targetId);
    if (idx !== -1) {
      return db.memoryStorage.matches.splice(idx, 1)[0];
    }
    return null;
  }
}

module.exports = new MatchesRepository();
