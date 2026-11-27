const db = require('../../../database/db');
const { placePinned } = require('../../tournament/services/standings.service');

// Points order, then admin-pinned standings (users.standing_override) placed at their rank.
const rankUsers = (rows) =>
  placePinned(
    rows.map((u, idx) => ({ ...u, rank: idx + 1 })),
    (u) => u.id,
    rows.filter((u) => u.standing_override).map((u) => ({ key: u.id, rank: u.standing_override }))
  );

class LeaderboardRepository {
  async getActiveRules() {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('SELECT * FROM leaderboard_rules WHERE is_active = TRUE LIMIT 1');
        if (res.rows[0]) return res.rows[0];
      } catch (e) {}
    }
    return db.memoryStorage.leaderboard_rules.find(r => r.is_active) || {
      id: 1,
      rule_name: 'Asmita Tournament Rules',
      win_points: 3,
      draw_points: 1,
      loss_points: 0,
      gold_points: 10,
      silver_points: 7,
      bronze_points: 5,
      tie_breaker_order: 'points,gold_medals,wins',
      is_active: true
    };
  }

  async getAllRules() {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query('SELECT * FROM leaderboard_rules ORDER BY id DESC');
        return res.rows;
      } catch (e) {}
    }
    return db.memoryStorage.leaderboard_rules;
  }

  async updateRule(id, data) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `UPDATE leaderboard_rules SET
             rule_name = COALESCE($1, rule_name),
             win_points = COALESCE($2, win_points),
             draw_points = COALESCE($3, draw_points),
             loss_points = COALESCE($4, loss_points),
             gold_points = COALESCE($5, gold_points),
             silver_points = COALESCE($6, silver_points),
             bronze_points = COALESCE($7, bronze_points),
             tie_breaker_order = COALESCE($8, tie_breaker_order),
             is_active = COALESCE($9, is_active)
           WHERE id = $10
           RETURNING *`,
          [data.rule_name, data.win_points, data.draw_points, data.loss_points, data.gold_points, data.silver_points, data.bronze_points, data.tie_breaker_order, data.is_active, targetId]
        );
        return res.rows[0];
      } catch (e) {}
    }

    const rule = db.memoryStorage.leaderboard_rules.find(r => r.id === targetId);
    if (!rule) return null;
    Object.assign(rule, data);
    return rule;
  }

  // --- User Leaderboard Points & Tier Management ---
  async getUsersLeaderboard() {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(`
          SELECT u.id, u.email, u.full_name, u.role_id, COALESCE(u.points, 0) as points, 
                 COALESCE(u.tier, 'Bronze') as tier, COALESCE(u.tier_override, FALSE) as tier_override,
                 u.standing_override,
                 r.name as role_name
          FROM users u
          LEFT JOIN roles r ON u.role_id = r.id
          WHERE u.is_active = TRUE
          ORDER BY COALESCE(u.points, 0) DESC, u.id ASC
        `);
        return rankUsers(res.rows.map((row) => ({
          ...row,
          points: parseInt(row.points || 0, 10)
        })));
      } catch (e) {
        console.warn('Leaderboard repository getUsersLeaderboard notice:', e.message);
      }
    }

    const list = [...(db.memoryStorage.users || [])].map(u => ({
      id: u.id,
      email: u.email,
      full_name: u.full_name,
      role_id: u.role_id,
      points: Math.max(0, parseInt(u.points || 0, 10)),
      tier: u.tier || 'Bronze',
      tier_override: Boolean(u.tier_override),
      standing_override: u.standing_override || null,
      role_name: 'participant'
    })).sort((a, b) => b.points - a.points || a.id - b.id);

    return rankUsers(list);
  }

  async getUserById(id) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `SELECT id, email, full_name, role_id, COALESCE(points, 0) as points, COALESCE(tier, 'Bronze') as tier, COALESCE(tier_override, FALSE) as tier_override,
                  standing_override
           FROM users WHERE id = $1`,
          [targetId]
        );
        if (res.rows[0]) {
          return {
            ...res.rows[0],
            points: parseInt(res.rows[0].points || 0, 10)
          };
        }
      } catch (e) {
        console.warn('Leaderboard repository getUserById notice:', e.message);
      }
    }

    const u = (db.memoryStorage.users || []).find(usr => usr.id === targetId);
    if (!u) return null;
    return {
      id: u.id,
      email: u.email,
      full_name: u.full_name,
      role_id: u.role_id,
      points: Math.max(0, parseInt(u.points || 0, 10)),
      tier: u.tier || 'Bronze',
      tier_override: Boolean(u.tier_override),
      standing_override: u.standing_override || null
    };
  }

  // Other active user already pinned to this standing, if any (one participant per pinned rank).
  async findStandingHolder(standing, excludeId) {
    const targetId = parseInt(excludeId, 10);
    if (!db.isMemoryMode) {
      const res = await db.query(
        'SELECT id, full_name FROM users WHERE standing_override = $1 AND id <> $2 LIMIT 1',
        [standing, targetId]
      );
      return res.rows[0] || null;
    }
    const u = (db.memoryStorage.users || []).find((x) => x.standing_override === standing && x.id !== targetId);
    return u ? { id: u.id, full_name: u.full_name } : null;
  }

  // standing = positive integer to pin, or null to return the participant to points order.
  async updateUserStanding(id, standing) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      const res = await db.query(
        `UPDATE users SET standing_override = $1, updated_at = NOW()
         WHERE id = $2
         RETURNING id, email, full_name, role_id, points, tier, tier_override, standing_override`,
        [standing, targetId]
      );
      return res.rows[0] ? { ...res.rows[0], points: parseInt(res.rows[0].points || 0, 10) } : null;
    }
    const u = (db.memoryStorage.users || []).find((usr) => usr.id === targetId);
    if (!u) return null;
    u.standing_override = standing;
    u.updated_at = new Date().toISOString();
    return this.getUserById(targetId);
  }

  // Team rosters (participants.team_id) with individual scoring; public fields only.
  async getTeamRosters() {
    if (!db.isMemoryMode) {
      const res = await db.query(
        `SELECT id, team_id, full_name, role, jersey_number, COALESCE(points, 0) AS points, standing_override
         FROM participants WHERE team_id IS NOT NULL ORDER BY team_id, id`
      );
      return res.rows;
    }
    return (db.memoryStorage.participants || [])
      .filter((p) => p.team_id != null)
      .map(({ id, team_id, full_name, role, jersey_number, points, standing_override }) => ({
        id, team_id, full_name, role, jersey_number, points: points || 0, standing_override: standing_override || null
      }))
      .sort((a, b) => a.team_id - b.team_id || a.id - b.id);
  }

  // changes: { points?, standing_override? } — individual scoring only.
  async updateParticipantScore(id, changes) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      const sets = [];
      const params = [];
      for (const key of ['points', 'standing_override']) {
        if (Object.prototype.hasOwnProperty.call(changes, key)) {
          params.push(changes[key]);
          sets.push(`${key} = $${params.length}`);
        }
      }
      params.push(targetId);
      const res = await db.query(
        `UPDATE participants SET ${sets.join(', ')} WHERE id = $${params.length}
         RETURNING id, team_id, full_name, role, points, standing_override`,
        params
      );
      return res.rows[0] || null;
    }
    const p = (db.memoryStorage.participants || []).find((x) => x.id === targetId);
    if (!p) return null;
    Object.assign(p, changes);
    return { id: p.id, team_id: p.team_id, full_name: p.full_name, role: p.role, points: p.points || 0, standing_override: p.standing_override ?? null };
  }

  // standing = positive integer to pin the team, or null to rank it by points.
  async updateTeamStanding(teamId, standing) {
    const id = parseInt(teamId, 10);
    if (!db.isMemoryMode) {
      const res = await db.query(
        'UPDATE teams SET standing_override = $1 WHERE id = $2 RETURNING id, name, standing_override',
        [standing, id]
      );
      return res.rows[0] || null;
    }
    const t = (db.memoryStorage.teams || []).find((x) => x.id === id);
    if (!t) return null;
    t.standing_override = standing;
    return { id: t.id, name: t.name, standing_override: standing };
  }

  async updateUserPoints(id, delta, explicitPoints = null) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        let query;
        let params;
        if (explicitPoints !== null) {
          const finalPoints = Math.max(0, parseInt(explicitPoints, 10));
          query = `
            UPDATE users SET
              points = $1,
              tier = CASE
                WHEN tier_override IS TRUE THEN tier
                WHEN $1 >= 250 THEN 'Gold'
                WHEN $1 >= 100 THEN 'Silver'
                ELSE 'Bronze'
              END,
              updated_at = NOW()
            WHERE id = $2
            RETURNING id, email, full_name, role_id, points, tier, tier_override
          `;
          params = [finalPoints, targetId];
        } else {
          const numDelta = parseInt(delta, 10) || 0;
          query = `
            UPDATE users SET
              points = GREATEST(0, COALESCE(points, 0) + $1),
              tier = CASE
                WHEN tier_override IS TRUE THEN tier
                WHEN (GREATEST(0, COALESCE(points, 0) + $1)) >= 250 THEN 'Gold'
                WHEN (GREATEST(0, COALESCE(points, 0) + $1)) >= 100 THEN 'Silver'
                ELSE 'Bronze'
              END,
              updated_at = NOW()
            WHERE id = $2
            RETURNING id, email, full_name, role_id, points, tier, tier_override
          `;
          params = [numDelta, targetId];
        }

        const res = await db.query(query, params);
        if (res.rows[0]) {
          return {
            ...res.rows[0],
            points: parseInt(res.rows[0].points || 0, 10)
          };
        }
      } catch (e) {
        console.error('Error updating user points in Neon:', e.message);
        throw e;
      }
    }

    const u = (db.memoryStorage.users || []).find(usr => usr.id === targetId);
    if (!u) return null;
    if (explicitPoints !== null) {
      u.points = Math.max(0, parseInt(explicitPoints, 10));
    } else {
      u.points = Math.max(0, parseInt(u.points || 0, 10) + (parseInt(delta, 10) || 0));
    }
    if (!u.tier_override) {
      if (u.points >= 250) u.tier = 'Gold';
      else if (u.points >= 100) u.tier = 'Silver';
      else u.tier = 'Bronze';
    }
    u.updated_at = new Date().toISOString();
    return { ...u };
  }

  async updateUserTier(id, tier) {
    const targetId = parseInt(id, 10);
    const validTiers = ['Bronze', 'Silver', 'Gold'];
    if (!validTiers.includes(tier)) {
      throw new Error(`Invalid tier: ${tier}. Allowed tiers: ${validTiers.join(', ')}`);
    }

    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `UPDATE users SET
             tier = $1,
             tier_override = TRUE,
             updated_at = NOW()
           WHERE id = $2
           RETURNING id, email, full_name, role_id, points, tier, tier_override`,
          [tier, targetId]
        );
        if (res.rows[0]) {
          return {
            ...res.rows[0],
            points: parseInt(res.rows[0].points || 0, 10)
          };
        }
      } catch (e) {
        console.error('Error updating user tier in Neon:', e.message);
        throw e;
      }
    }

    const u = (db.memoryStorage.users || []).find(usr => usr.id === targetId);
    if (!u) return null;
    u.tier = tier;
    u.tier_override = true;
    u.updated_at = new Date().toISOString();
    return { ...u };
  }
}

module.exports = new LeaderboardRepository();
