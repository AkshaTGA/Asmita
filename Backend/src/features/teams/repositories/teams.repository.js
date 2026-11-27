const db = require('../../../database/db');

class TeamsRepository {
  async getAll(filter = {}) {
    if (!db.isMemoryMode) {
      try {
        let query = `
          SELECT t.*, s.name as sport_name, s.element as sport_element
          FROM teams t
          JOIN sports s ON t.sport_id = s.id
        `;
        const params = [];
        const where = [];
        if (filter.sportId) {
          where.push(`t.sport_id = $1`);
          params.push(filter.sportId);
        }
        if (!filter.includeUnpublished) where.push('t.is_published = TRUE');
        if (where.length) query += ` WHERE ${where.join(' AND ')}`;
        query += ` ORDER BY t.points DESC, t.wins DESC, t.name ASC`;
        const res = await db.query(query, params);
        return res.rows;
      } catch (e) {}
    }

    let list = db.memoryStorage.teams.map(t => {
      const sport = db.memoryStorage.sports.find(s => s.id === t.sport_id);
      return {
        ...t,
        sport_name: sport ? sport.name : 'Unknown',
        sport_element: sport ? sport.element : 'ether'
      };
    });

    if (filter.sportId) {
      list = list.filter(t => t.sport_id === parseInt(filter.sportId, 10));
    }

    return list.sort((a, b) => (b.points || 0) - (a.points || 0) || (b.wins || 0) - (a.wins || 0));
  }

  async getById(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `SELECT t.*, s.name as sport_name, s.element as sport_element
           FROM teams t
           JOIN sports s ON t.sport_id = s.id
           WHERE t.id = $1`,
          [targetId]
        );
        return res.rows[0] || null;
      } catch (e) {}
    }

    const t = db.memoryStorage.teams.find(team => team.id === targetId);
    if (!t) return null;
    const sport = db.memoryStorage.sports.find(s => s.id === t.sport_id);
    return {
      ...t,
      sport_name: sport ? sport.name : 'Unknown',
      sport_element: sport ? sport.element : 'ether'
    };
  }

  async create(data) {
    const wins = Math.max(0, parseInt(data.wins || 0, 10));
    const losses = Math.max(0, parseInt(data.losses || 0, 10));
    const draws = Math.max(0, parseInt(data.draws || 0, 10));
    const gold_medals = Math.max(0, parseInt(data.gold_medals || 0, 10));
    const silver_medals = Math.max(0, parseInt(data.silver_medals || 0, 10));
    const bronze_medals = Math.max(0, parseInt(data.bronze_medals || 0, 10));
    const points = Math.max(0, parseInt(data.points || 0, 10));
    const matches_played = data.matches_played !== undefined ? Math.max(0, parseInt(data.matches_played, 10)) : (wins + losses + draws);
    const registration_status = data.registration_status || 'CONFIRMED';

    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `INSERT INTO teams (name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, points, wins, losses, draws, gold_medals, silver_medals, bronze_medals, matches_played, registration_status, is_published)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
           RETURNING *`,
          [
            data.name,
            data.short_code,
            data.sport_id,
            data.college_name,
            data.captain_name || 'Team Captain',
            data.captain_contact || null,
            data.logo_url || '🏆',
            points,
            wins,
            losses,
            draws,
            gold_medals,
            silver_medals,
            bronze_medals,
            matches_played,
            registration_status,
            data.is_published !== false
          ]
        );
        return res.rows[0];
      } catch (e) {
        console.warn('PostgreSQL teams.create error:', e.message);
      }
    }

    const id = (db.memoryStorage._counters.teams = (db.memoryStorage._counters.teams || 0) + 1);
    const newTeam = {
      id,
      name: data.name,
      short_code: data.short_code,
      sport_id: parseInt(data.sport_id, 10),
      college_name: data.college_name,
      captain_name: data.captain_name || 'Team Captain',
      captain_contact: data.captain_contact || null,
      logo_url: data.logo_url || '🏆',
      matches_played,
      wins,
      losses,
      draws,
      points,
      gold_medals,
      silver_medals,
      bronze_medals,
      registration_status,
      created_at: new Date().toISOString()
    };
    db.memoryStorage.teams.push(newTeam);
    return newTeam;
  }

  async update(id, data) {
    const targetId = parseInt(id, 10);
    const matches_played = (data.wins !== undefined && data.losses !== undefined && data.draws !== undefined)
      ? (parseInt(data.wins || 0, 10) + parseInt(data.losses || 0, 10) + parseInt(data.draws || 0, 10))
      : data.matches_played;

    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `UPDATE teams SET
             name = COALESCE($1, name),
             short_code = COALESCE($2, short_code),
             sport_id = COALESCE($3, sport_id),
             college_name = COALESCE($4, college_name),
             captain_name = COALESCE($5, captain_name),
             captain_contact = COALESCE($6, captain_contact),
             logo_url = COALESCE($7, logo_url),
             points = COALESCE($8, points),
             wins = COALESCE($9, wins),
             losses = COALESCE($10, losses),
             draws = COALESCE($11, draws),
             gold_medals = COALESCE($12, gold_medals),
             silver_medals = COALESCE($13, silver_medals),
             bronze_medals = COALESCE($14, bronze_medals),
             matches_played = COALESCE($15, matches_played),
             registration_status = COALESCE($16, registration_status),
             is_published = COALESCE($17, is_published)
           WHERE id = $18
           RETURNING *`,
          [
            data.name,
            data.short_code,
            data.sport_id,
            data.college_name,
            data.captain_name,
            data.captain_contact,
            data.logo_url,
            data.points,
            data.wins,
            data.losses,
            data.draws,
            data.gold_medals,
            data.silver_medals,
            data.bronze_medals,
            matches_played,
            data.registration_status,
            data.is_published !== undefined ? data.is_published : null,
            targetId
          ]
        );
        return res.rows[0];
      } catch (e) {
        console.warn('PostgreSQL teams.update error:', e.message);
      }
    }

    const team = db.memoryStorage.teams.find(t => t.id === targetId);
    if (!team) return null;
    Object.assign(team, data);
    if (matches_played !== undefined) {
      team.matches_played = matches_played;
    }
    return team;
  }

  async delete(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('DELETE FROM teams WHERE id = $1 RETURNING *', [targetId]);
        return res.rows[0];
      } catch (e) {}
    }

    const idx = db.memoryStorage.teams.findIndex(t => t.id === targetId);
    if (idx !== -1) {
      return db.memoryStorage.teams.splice(idx, 1)[0];
    }
    return null;
  }

  async getParticipantsByTeam(teamId) {
    const targetId = parseInt(teamId, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          'SELECT * FROM participants WHERE team_id = $1 ORDER BY id ASC',
          [targetId]
        );
        return res.rows;
      } catch (e) {
        console.warn('PostgreSQL teams.getParticipantsByTeam error:', e.message);
      }
    }
    return (db.memoryStorage.participants || []).filter(p => p.team_id === targetId);
  }

  async getAllParticipants() {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(`
          SELECT p.*, t.name as team_name, t.college_name, s.name as sport_name
          FROM participants p
          JOIN teams t ON p.team_id = t.id
          JOIN sports s ON t.sport_id = s.id
          ORDER BY p.id DESC
        `);
        return res.rows;
      } catch (e) {
        console.warn('PostgreSQL teams.getAllParticipants error:', e.message);
      }
    }
    return (db.memoryStorage.participants || []).map(p => {
      const t = (db.memoryStorage.teams || []).find(team => team.id === p.team_id);
      const s = t ? (db.memoryStorage.sports || []).find(sport => sport.id === t.sport_id) : null;
      return {
        ...p,
        team_name: t?.name || 'Unknown',
        college_name: t?.college_name || 'Unknown',
        sport_name: s?.name || 'Unknown'
      };
    });
  }

  async addParticipant(teamId, data) {
    const targetId = parseInt(teamId, 10);
    const { full_name, jersey_number, role = 'player', email = '', phone = '' } = data;
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `INSERT INTO participants (team_id, full_name, jersey_number, role, email, phone, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, NOW())
           RETURNING *`,
          [targetId, full_name, jersey_number || null, role, email, phone]
        );
        return res.rows[0];
      } catch (e) {
        console.warn('PostgreSQL teams.addParticipant error:', e.message);
      }
    }
    const id = (db.memoryStorage._counters.participants = (db.memoryStorage._counters.participants || 0) + 1);
    const p = {
      id,
      team_id: targetId,
      full_name,
      jersey_number: jersey_number || null,
      role,
      email,
      phone,
      created_at: new Date().toISOString()
    };
    if (!db.memoryStorage.participants) db.memoryStorage.participants = [];
    db.memoryStorage.participants.push(p);
    return p;
  }

  async updateParticipant(participantId, data) {
    const targetId = parseInt(participantId, 10);
    const { full_name, jersey_number, role, email, phone } = data;
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `UPDATE participants SET
             full_name = COALESCE($1, full_name),
             jersey_number = COALESCE($2, jersey_number),
             role = COALESCE($3, role),
             email = COALESCE($4, email),
             phone = COALESCE($5, phone)
           WHERE id = $6
           RETURNING *`,
          [full_name, jersey_number, role, email, phone, targetId]
        );
        return res.rows[0];
      } catch (e) {
        console.warn('PostgreSQL teams.updateParticipant error:', e.message);
      }
    }
    const p = (db.memoryStorage.participants || []).find(item => item.id === targetId);
    if (!p) return null;
    Object.assign(p, data);
    return p;
  }

  async deleteParticipant(participantId) {
    const targetId = parseInt(participantId, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('DELETE FROM participants WHERE id = $1 RETURNING *', [targetId]);
        return res.rows[0];
      } catch (e) {
        console.warn('PostgreSQL teams.deleteParticipant error:', e.message);
      }
    }
    const idx = (db.memoryStorage.participants || []).findIndex(p => p.id === targetId);
    if (idx !== -1) {
      return db.memoryStorage.participants.splice(idx, 1)[0];
    }
    return null;
  }
}

module.exports = new TeamsRepository();
