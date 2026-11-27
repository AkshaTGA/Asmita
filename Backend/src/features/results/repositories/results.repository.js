const db = require('../../../database/db');

class ResultsRepository {
  async getAll(filter = {}) {
    if (!db.isMemoryMode) {
      try {
        let query = `
          SELECT r.*,
                 m.sport_id, m.scheduled_start, m.round_name,
                 s.name as sport_name, s.element as sport_element,
                 ta.name as team_a_name, ta.short_code as team_a_code,
                 tb.name as team_b_name, tb.short_code as team_b_code,
                 tw.name as winner_team_name,
                 us.full_name as submitter_name,
                 ua.full_name as approver_name
          FROM results r
          JOIN matches m ON r.match_id = m.id
          JOIN sports s ON m.sport_id = s.id
          JOIN teams ta ON m.team_a_id = ta.id
          JOIN teams tb ON m.team_b_id = tb.id
          LEFT JOIN teams tw ON r.winner_team_id = tw.id
          LEFT JOIN users us ON r.submitted_by = us.id
          LEFT JOIN users ua ON r.approved_by = ua.id
          WHERE 1=1
        `;
        const params = [];
        let pIdx = 1;

        if (filter.approvalStatus) {
          query += ` AND r.approval_status = $${pIdx++}`;
          params.push(filter.approvalStatus);
        }
        if (filter.sportId) {
          query += ` AND m.sport_id = $${pIdx++}`;
          params.push(parseInt(filter.sportId, 10));
        }

        query += ` ORDER BY r.submitted_at DESC`;
        const res = await db.query(query, params);
        return res.rows;
      } catch (e) {}
    }

    let list = db.memoryStorage.results.map(r => {
      const match = db.memoryStorage.matches.find(m => m.id === r.match_id);
      const sport = match ? db.memoryStorage.sports.find(s => s.id === match.sport_id) : null;
      const teamA = match ? db.memoryStorage.teams.find(t => t.id === match.team_a_id) : null;
      const teamB = match ? db.memoryStorage.teams.find(t => t.id === match.team_b_id) : null;
      const winner = r.winner_team_id ? db.memoryStorage.teams.find(t => t.id === r.winner_team_id) : null;
      const submitter = db.memoryStorage.users.find(u => u.id === r.submitted_by);
      const approver = db.memoryStorage.users.find(u => u.id === r.approved_by);

      return {
        ...r,
        sport_id: match ? match.sport_id : null,
        scheduled_start: match ? match.scheduled_start : null,
        round_name: match ? match.round_name : null,
        sport_name: sport ? sport.name : 'Sport',
        sport_element: sport ? sport.element : 'ether',
        team_a_name: teamA ? teamA.name : 'Team A',
        team_a_code: teamA ? teamA.short_code : 'TMA',
        team_b_name: teamB ? teamB.name : 'Team B',
        team_b_code: teamB ? teamB.short_code : 'TMB',
        winner_team_name: winner ? winner.name : (r.is_draw ? 'Draw' : 'Pending'),
        submitter_name: submitter ? submitter.full_name : 'Staff',
        approver_name: approver ? approver.full_name : null
      };
    });

    if (filter.approvalStatus) {
      list = list.filter(r => r.approval_status === filter.approvalStatus);
    }
    if (filter.sportId) {
      list = list.filter(r => r.sport_id === parseInt(filter.sportId, 10));
    }

    return list.sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at));
  }

  async getById(id) {
    const targetId = parseInt(id, 10);
    const results = await this.getAll();
    return results.find(r => r.id === targetId) || null;
  }

  async findByMatchId(matchId) {
    const targetMatchId = parseInt(matchId, 10);
    const results = await this.getAll();
    return results.find(r => r.match_id === targetMatchId) || null;
  }

  async create(data) {
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `INSERT INTO results (match_id, final_score_a, final_score_b, winner_team_id, is_draw, submitted_by, approval_status, remarks, submitted_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
           RETURNING *`,
          [data.match_id, data.final_score_a, data.final_score_b, data.winner_team_id, data.is_draw, data.submitted_by, data.approval_status || 'PENDING', data.remarks]
        );
        return res.rows[0];
      } catch (e) {}
    }

    const id = (db.memoryStorage._counters.results = (db.memoryStorage._counters.results || 0) + 1);
    const newResult = {
      id,
      match_id: parseInt(data.match_id, 10),
      final_score_a: data.final_score_a,
      final_score_b: data.final_score_b,
      winner_team_id: data.winner_team_id ? parseInt(data.winner_team_id, 10) : null,
      is_draw: Boolean(data.is_draw),
      submitted_by: data.submitted_by ? parseInt(data.submitted_by, 10) : null,
      approved_by: null,
      approval_status: data.approval_status || 'PENDING',
      remarks: data.remarks || '',
      submitted_at: new Date().toISOString(),
      reviewed_at: null
    };
    db.memoryStorage.results.push(newResult);
    return newResult;
  }

  async updateApproval(id, { approval_status, approved_by, remarks }) {
    const targetId = parseInt(id, 10);
    if (!db.isMemoryMode) {
      try {
        const res = await db.query(
          `UPDATE results SET
             approval_status = $1,
             approved_by = $2,
             remarks = COALESCE($3, remarks),
             reviewed_at = NOW()
           WHERE id = $4
           RETURNING *`,
          [approval_status, approved_by, remarks, targetId]
        );
        return res.rows[0];
      } catch (e) {}
    }

    const result = db.memoryStorage.results.find(r => r.id === targetId);
    if (!result) return null;
    result.approval_status = approval_status;
    result.approved_by = approved_by;
    if (remarks) result.remarks = remarks;
    result.reviewed_at = new Date().toISOString();
    return result;
  }
}

module.exports = new ResultsRepository();
