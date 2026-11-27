const leaderboardRepository = require('../repositories/leaderboard.repository');
const teamsRepository = require('../../teams/repositories/teams.repository');
const sportsRepository = require('../../sports/repositories/sports.repository');
const auditService = require('../../audit/services/audit.service');
const db = require('../../../database/db');
const standings = require('../../tournament/services/standings.service');
const tournamentService = require('../../tournament/services/tournament.service');

const tierOf = (pts) => (pts >= 250 ? 'Gold' : pts >= 100 ? 'Silver' : 'Bronze');

// Public view of a ranked team (no captain contact details).
const publicTeam = (t) => ({
  id: t.id, name: t.name, short_code: t.short_code, sport_id: t.sport_id, sport_name: t.sport_name,
  college_name: t.college_name, logo_url: t.logo_url, rank: t.rank, points: t.calculated_points,
  wins: t.wins || 0, draws: t.draws || 0, losses: t.losses || 0, matches_played: t.matches_played || 0,
  gold_medals: t.gold_medals || 0, silver_medals: t.silver_medals || 0, bronze_medals: t.bronze_medals || 0,
  standing_override: t.standing_override || null
});

class LeaderboardService {
  async getOverallLeaderboard() {
    const rules = await leaderboardRepository.getActiveRules();
    const allTeams = await teamsRepository.getAll();

    // Group by College for Fest Championship Shield
    const collegeMap = {};

    allTeams.forEach(team => {
      const college = team.college_name || 'Independent Contingent';
      if (!collegeMap[college]) {
        collegeMap[college] = {
          college_name: college,
          total_points: 0,
          gold_medals: 0,
          silver_medals: 0,
          bronze_medals: 0,
          matches_played: 0,
          wins: 0,
          losses: 0,
          draws: 0,
          teams_count: 0,
          sports_represented: new Set()
        };
      }

      const c = collegeMap[college];
      c.teams_count += 1;
      c.sports_represented.add(team.sport_name);
      c.matches_played += team.matches_played || 0;
      c.wins += team.wins || 0;
      c.losses += team.losses || 0;
      c.draws += team.draws || 0;
      c.gold_medals += team.gold_medals || 0;
      c.silver_medals += team.silver_medals || 0;
      c.bronze_medals += team.bronze_medals || 0;

      // Calculate score based on active tournament rules
      const matchPoints = (team.wins || 0) * rules.win_points + (team.draws || 0) * rules.draw_points;
      const medalPoints = (team.gold_medals || 0) * rules.gold_points +
                          (team.silver_medals || 0) * rules.silver_points +
                          (team.bronze_medals || 0) * rules.bronze_points;

      c.total_points += (matchPoints + medalPoints + (team.adjust_points || 0));
    });

    const colleges = Object.values(collegeMap).map(c => ({
      ...c,
      sports_represented: Array.from(c.sports_represented)
    }));

    // Tie-breaker sort: Total Points -> Gold Medals -> Silver Medals -> Wins
    colleges.sort((a, b) => {
      if (b.total_points !== a.total_points) return b.total_points - a.total_points;
      if (b.gold_medals !== a.gold_medals) return b.gold_medals - a.gold_medals;
      if (b.silver_medals !== a.silver_medals) return b.silver_medals - a.silver_medals;
      return b.wins - a.wins;
    });

    // Assign official ranks
    const naturalOrder = colleges.map((c, idx) => ({
      rank: idx + 1,
      ...c
    }));
    const overrides = db.isMemoryMode ? [] : await standings.getRankOverrides(db);
    const rankedColleges = standings.applyRankOverrides(naturalOrder, overrides);

    // Also get Top Ranked Teams across all sports
    const rankedTeams = this.rankTeams(allTeams, rules);

    return {
      activeRules: rules,
      collegeChampionship: rankedColleges,
      colleges: rankedColleges,
      // Team standings (team points) and participant standings (individual points) are independent.
      teams: rankedTeams.map(publicTeam),
      topTeams: rankedTeams.slice(0, 10).map(publicTeam),
      participants: await this.getParticipantStandings(rankedTeams),
      formula: `Score = (${rules.win_points} × Wins) + (${rules.draw_points} × Draws) + (${rules.gold_points} × Gold) + (${rules.silver_points} × Silver) + (${rules.bronze_points} × Bronze)`
    };
  }

  // Overall team ranking across sports (Top Teams): points, then wins; admin-pinned teams
  // (teams.standing_override) are placed at their rank.
  rankTeams(allTeams, rules) {
    const scored = [...allTeams].map(t => {
      const matchPoints = (t.wins || 0) * rules.win_points + (t.draws || 0) * rules.draw_points;
      const medalPoints = (t.gold_medals || 0) * rules.gold_points +
                          (t.silver_medals || 0) * rules.silver_points +
                          (t.bronze_medals || 0) * rules.bronze_points;
      return {
        ...t,
        calculated_points: matchPoints + medalPoints + (t.adjust_points || 0)
      };
    }).sort((a, b) => b.calculated_points - a.calculated_points || b.wins - a.wins)
      .map((t, idx) => ({ rank: idx + 1, ...t }));
    return standings.placePinned(
      scored,
      (t) => t.id,
      scored.filter((t) => t.standing_override).map((t) => ({ key: t.id, rank: t.standing_override }))
    );
  }

  async getRankedTeams() {
    const [rules, allTeams] = await Promise.all([leaderboardRepository.getActiveRules(), teamsRepository.getAll()]);
    return this.rankTeams(allTeams, rules);
  }

  // Individual standings: every roster member (participants.team_id) of every published team, including
  // teammates added later, ranked by their OWN points (participants.points) — never the team's.
  // Admin-pinned individual ranks (participants.standing_override) are placed at their rank.
  // One row per roster record; only public fields are returned.
  async getParticipantStandings(rankedTeams) {
    const teams = rankedTeams || (await this.getRankedTeams());
    const teamById = new Map(teams.map((t) => [t.id, t]));
    const roster = await leaderboardRepository.getTeamRosters();
    const norm = (s) => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();

    const seen = new Set();
    const rows = [];
    for (const p of roster) {
      const t = teamById.get(p.team_id);
      if (!t || seen.has(p.id)) continue; // unpublished/missing team, or a repeated record
      seen.add(p.id);
      const points = Math.max(0, parseInt(p.points || 0, 10));
      rows.push({
        id: p.id,
        full_name: String(p.full_name || '').trim(),
        role: p.role || 'player',
        is_captain: p.role === 'captain' || (!!norm(t.captain_name) && norm(p.full_name) === norm(t.captain_name)),
        team_id: t.id,
        team_name: t.name,
        sport_name: t.sport_name || null,
        college_name: t.college_name || null,
        team_rank: t.rank,
        points,
        tier: tierOf(points),
        standing_override: p.standing_override || null
      });
    }
    rows.sort((a, b) => b.points - a.points || a.full_name.localeCompare(b.full_name) || a.id - b.id);
    return standings.placePinned(
      rows.map((r, idx) => ({ ...r, rank: idx + 1 })),
      (r) => r.id,
      rows.filter((r) => r.standing_override).map((r) => ({ key: r.id, rank: r.standing_override }))
    );
  }

  // Admin: the team ranking (team points) and the individual ranking (participant points), side by side.
  async getParticipantStandingsAdmin() {
    const teams = await this.getRankedTeams();
    const participants = await this.getParticipantStandings(teams);
    const counts = participants.reduce((acc, p) => ({ ...acc, [p.team_id]: (acc[p.team_id] || 0) + 1 }), {});
    return {
      teams: teams.map((t) => ({ ...publicTeam(t), member_count: counts[t.id] || 0 })),
      participants
    };
  }

  // Edits one participant's individual points and/or pinned individual rank. Team data is untouched.
  async updateParticipantStanding(participantId, body = {}, adminUserId, ipAddress) {
    const id = parseInt(participantId, 10);
    const list = await this.getParticipantStandings();
    const existing = list.find((p) => p.id === id);
    if (!existing) throw { statusCode: 404, message: 'Participant not found (or their team is not published)' };

    const changes = {};
    const has = (k) => Object.prototype.hasOwnProperty.call(body, k);
    if (has('points')) {
      if (!/^\d+$/.test(String(body.points ?? '').trim())) {
        throw { statusCode: 400, message: 'Points must be a whole number of 0 or more' };
      }
      changes.points = parseInt(body.points, 10);
    }
    if (has('standing')) {
      const s = body.standing;
      if (s === null || s === '') {
        changes.standing_override = null;
      } else {
        if (!/^\d+$/.test(String(s).trim()) || parseInt(s, 10) < 1) {
          throw { statusCode: 400, message: 'Standing must be a positive whole number' };
        }
        const target = parseInt(s, 10);
        if (target > list.length) throw { statusCode: 400, message: `Standing must be between 1 and ${list.length}` };
        const holder = list.find((p) => p.standing_override === target && p.id !== id);
        if (holder) throw { statusCode: 409, message: `Standing #${target} is already assigned to ${holder.full_name || `participant #${holder.id}`}. Clear it first.` };
        changes.standing_override = target;
      }
    }
    if (!Object.keys(changes).length) throw { statusCode: 400, message: 'Nothing to update: send points and/or standing' };

    let updated;
    try {
      updated = await leaderboardRepository.updateParticipantScore(id, changes);
    } catch (err) {
      if (err.code === '23505') throw { statusCode: 409, message: `Standing #${changes.standing_override} is already assigned. Clear it first.` };
      throw err;
    }
    if (!updated) throw { statusCode: 404, message: 'Participant not found' };

    await auditService.recordLog({
      userId: adminUserId,
      action: 'LEADERBOARD_PARTICIPANT_UPDATE',
      entity: 'PARTICIPANT',
      entityId: id,
      details: {
        name: existing.full_name,
        team_id: existing.team_id,
        previous: { points: existing.points, standing: existing.standing_override },
        changes
      },
      ipAddress
    });
    return updated;
  }

  // Pins a team to a rank in the overall team ranking; null/'' clears it. Participants are untouched.
  async updateTeamStanding(teamId, { standing } = {}, adminUserId, ipAddress) {
    const id = parseInt(teamId, 10);
    const teams = await this.getRankedTeams();
    const team = teams.find((t) => t.id === id);
    if (!team) throw { statusCode: 404, message: 'Team not found (or not published)' };

    let target = null;
    if (standing !== undefined && standing !== null && standing !== '') {
      if (!/^\d+$/.test(String(standing).trim()) || parseInt(standing, 10) < 1) {
        throw { statusCode: 400, message: 'Standing must be a positive whole number' };
      }
      target = parseInt(standing, 10);
      if (target > teams.length) {
        throw { statusCode: 400, message: `Standing must be between 1 and ${teams.length}` };
      }
      const holder = teams.find((t) => t.standing_override === target && t.id !== id);
      if (holder) {
        throw { statusCode: 409, message: `Standing #${target} is already assigned to ${holder.name}. Clear it first.` };
      }
    }

    let updated;
    try {
      updated = await leaderboardRepository.updateTeamStanding(id, target);
    } catch (err) {
      // uq_teams_standing_override: another admin pinned this rank at the same moment.
      if (err.code === '23505') throw { statusCode: 409, message: `Standing #${target} is already assigned. Clear it first.` };
      throw err;
    }
    if (!updated) throw { statusCode: 404, message: 'Team not found' };

    await auditService.recordLog({
      userId: adminUserId,
      action: 'LEADERBOARD_TEAM_STANDING_UPDATE',
      entity: 'TEAM',
      entityId: id,
      details: { team_name: team.name, previous_standing: team.standing_override ?? null, new_standing: target },
      ipAddress
    });
    return updated;
  }

  async getSportLeaderboard(sportId) {
    const rules = await leaderboardRepository.getActiveRules();
    const sport = await sportsRepository.getById(sportId);
    if (!sport) {
      throw { statusCode: 404, message: 'Sport not found' };
    }

    const teams = await teamsRepository.getAll({ sportId });

    const rankedTeams = teams.map(t => {
      const matchPoints = (t.wins || 0) * rules.win_points + (t.draws || 0) * rules.draw_points;
      const medalPoints = (t.gold_medals || 0) * rules.gold_points +
                          (t.silver_medals || 0) * rules.silver_points +
                          (t.bronze_medals || 0) * rules.bronze_points;
      return {
        ...t,
        calculated_points: matchPoints + medalPoints + (t.adjust_points || 0)
      };
    }).sort((a, b) => {
      if (b.calculated_points !== a.calculated_points) return b.calculated_points - a.calculated_points;
      if (b.gold_medals !== a.gold_medals) return b.gold_medals - a.gold_medals;
      return b.wins - a.wins;
    }).map((t, idx) => ({
      rank: idx + 1,
      ...t
    }));

    return {
      sport,
      rules,
      standings: rankedTeams
    };
  }

  async getAllRules() {
    return leaderboardRepository.getAllRules();
  }

  async updateRule(id, data, userId, ipAddress) {
    const updated = await leaderboardRepository.updateRule(id, data);
    if (!updated) {
      throw { statusCode: 404, message: 'Rule not found' };
    }

    await auditService.recordLog({
      userId,
      action: 'UPDATE_SCORING_RULES',
      entity: 'LEADERBOARD_RULES',
      entityId: id,
      details: data,
      ipAddress
    });

    return updated;
  }

  // --- Admin Leaderboard Entry Management ---
  async getEntries() {
    return teamsRepository.getAll({ includeUnpublished: true });
  }

  async createEntry(data, userId, ipAddress) {
    if (!data.name || !data.college_name) {
      throw { statusCode: 400, message: 'Team name and college name are required' };
    }

    const wins = Math.max(0, parseInt(data.wins || 0, 10));
    const losses = Math.max(0, parseInt(data.losses || 0, 10));
    const draws = Math.max(0, parseInt(data.draws || 0, 10));
    const gold_medals = Math.max(0, parseInt(data.gold_medals || 0, 10));
    const silver_medals = Math.max(0, parseInt(data.silver_medals || 0, 10));
    const bronze_medals = Math.max(0, parseInt(data.bronze_medals || 0, 10));
    const matches_played = wins + losses + draws;

    const rules = await leaderboardRepository.getActiveRules();
    const calculatedPoints = (wins * (rules.win_points || 3)) + (draws * (rules.draw_points || 1)) +
      (gold_medals * (rules.gold_points || 10)) + (silver_medals * (rules.silver_points || 7)) + (bronze_medals * (rules.bronze_points || 5));

    const points = data.points !== undefined && data.points !== '' ? Math.max(0, parseInt(data.points, 10)) : calculatedPoints;

    const pgMode = !db.isMemoryMode;
    const entry = await teamsRepository.create(pgMode ? {
      name: data.name.trim(),
      short_code: data.short_code ? data.short_code.trim().toUpperCase() : data.name.substring(0, 4).toUpperCase(),
      sport_id: parseInt(data.sport_id || 1, 10),
      college_name: data.college_name.trim(),
      captain_name: data.captain_name ? data.captain_name.trim() : 'Team Captain',
      captain_contact: data.captain_contact || null,
      logo_url: data.logo_url || '🏆',
      is_published: data.is_published !== false
    } : {
      name: data.name.trim(),
      short_code: data.short_code ? data.short_code.trim().toUpperCase() : data.name.substring(0, 4).toUpperCase(),
      sport_id: parseInt(data.sport_id || 1, 10),
      college_name: data.college_name.trim(),
      captain_name: data.captain_name ? data.captain_name.trim() : 'Team Captain',
      captain_contact: data.captain_contact || null,
      logo_url: data.logo_url || '🏆',
      points,
      wins,
      losses,
      draws,
      matches_played,
      gold_medals,
      silver_medals,
      bronze_medals
    });

    if (pgMode) {
      await tournamentService.setTeamTotals(entry.id, { wins, losses, draws, gold_medals, silver_medals, bronze_medals, points }, userId, ipAddress);
    }

    await auditService.recordLog({
      userId,
      action: 'CREATE_LEADERBOARD_ENTRY',
      entity: 'TEAM',
      entityId: entry.id,
      details: { name: entry.name, college: entry.college_name, points },
      ipAddress
    });

    return entry;
  }

  async updateEntry(id, data, userId, ipAddress) {
    const existing = await teamsRepository.getById(id);
    if (!existing) {
      throw { statusCode: 404, message: 'Leaderboard entry not found' };
    }

    const wins = data.wins !== undefined ? Math.max(0, parseInt(data.wins, 10)) : (existing.wins || 0);
    const losses = data.losses !== undefined ? Math.max(0, parseInt(data.losses, 10)) : (existing.losses || 0);
    const draws = data.draws !== undefined ? Math.max(0, parseInt(data.draws, 10)) : (existing.draws || 0);
    const gold_medals = data.gold_medals !== undefined ? Math.max(0, parseInt(data.gold_medals, 10)) : (existing.gold_medals || 0);
    const silver_medals = data.silver_medals !== undefined ? Math.max(0, parseInt(data.silver_medals, 10)) : (existing.silver_medals || 0);
    const bronze_medals = data.bronze_medals !== undefined ? Math.max(0, parseInt(data.bronze_medals, 10)) : (existing.bronze_medals || 0);
    const matches_played = wins + losses + draws;

    const rules = await leaderboardRepository.getActiveRules();
    const rulePoints = (wins * (rules.win_points || 3)) + (draws * (rules.draw_points || 1)) +
      (gold_medals * (rules.gold_points || 10)) + (silver_medals * (rules.silver_points || 7)) + (bronze_medals * (rules.bronze_points || 5));

    const points = data.points !== undefined && data.points !== '' ? Math.max(0, parseInt(data.points, 10)) : rulePoints;

    if (!db.isMemoryMode) {
      await teamsRepository.update(id, {
        name: data.name ? data.name.trim() : undefined,
        short_code: data.short_code ? data.short_code.trim().toUpperCase() : undefined,
        college_name: data.college_name ? data.college_name.trim() : undefined,
        sport_id: data.sport_id ? parseInt(data.sport_id, 10) : undefined,
        captain_name: data.captain_name,
        logo_url: data.logo_url,
        is_published: data.is_published
      });
      const stats = ['wins', 'losses', 'draws', 'points', 'gold_medals', 'silver_medals', 'bronze_medals']
        .filter((k) => data[k] !== undefined && data[k] !== '')
        .reduce((acc, k) => ({ ...acc, [k]: data[k] }), {});
      await tournamentService.setTeamTotals(parseInt(id, 10), stats, userId, ipAddress);
      return teamsRepository.getById(id);
    }

    const updated = await teamsRepository.update(id, {
      name: data.name ? data.name.trim() : existing.name,
      college_name: data.college_name ? data.college_name.trim() : existing.college_name,
      sport_id: data.sport_id ? parseInt(data.sport_id, 10) : existing.sport_id,
      points,
      // Same as setTotals on PostgreSQL: hand-set points are kept as a correction on top of the formula.
      adjust_points: data.points !== undefined && data.points !== '' ? points - rulePoints : (existing.adjust_points || 0),
      wins,
      losses,
      draws,
      matches_played,
      gold_medals,
      silver_medals,
      bronze_medals,
      logo_url: data.logo_url || existing.logo_url
    });

    await auditService.recordLog({
      userId,
      action: 'UPDATE_LEADERBOARD_ENTRY',
      entity: 'TEAM',
      entityId: id,
      details: { points, wins, losses, draws, gold_medals },
      ipAddress
    });

    return updated;
  }

  async deleteEntry(id, userId, ipAddress) {
    const existing = await teamsRepository.getById(id);
    if (!existing) {
      throw { statusCode: 404, message: 'Leaderboard entry not found' };
    }

    const deleted = await teamsRepository.delete(id);

    await auditService.recordLog({
      userId,
      action: 'DELETE_LEADERBOARD_ENTRY',
      entity: 'TEAM',
      entityId: id,
      details: { name: existing.name, college: existing.college_name },
      ipAddress
    });

    return deleted;
  }

  async recalculateRankings(userId, ipAddress) {
    if (!db.isMemoryMode) {
      await tournamentService.recalculateStandings(userId, ipAddress);
      return this.getOverallLeaderboard();
    }
    const rules = await leaderboardRepository.getActiveRules();
    const teams = await teamsRepository.getAll({ includeUnpublished: true });

    for (const team of teams) {
      const matchPoints = (team.wins || 0) * (rules.win_points || 3) + (team.draws || 0) * (rules.draw_points || 1);
      const medalPoints = (team.gold_medals || 0) * (rules.gold_points || 10) +
                          (team.silver_medals || 0) * (rules.silver_points || 7) +
                          (team.bronze_medals || 0) * (rules.bronze_points || 5);
      const totalPoints = matchPoints + medalPoints;
      await teamsRepository.update(team.id, {
        points: totalPoints,
        matches_played: (team.wins || 0) + (team.losses || 0) + (team.draws || 0)
      });
    }

    await auditService.recordLog({
      userId,
      action: 'RECALCULATE_LEADERBOARD',
      entity: 'LEADERBOARD',
      entityId: 1,
      details: { teamsCount: teams.length },
      ipAddress
    });

    return this.getOverallLeaderboard();
  }

  // --- User Leaderboard & Admin Points/Tier Management ---
  async getUsersLeaderboard() {
    return leaderboardRepository.getUsersLeaderboard();
  }

  async adjustUserPoints(id, { action, amount, points, delta }, adminUserId, ipAddress) {
    const existing = await leaderboardRepository.getUserById(id);
    if (!existing) {
      throw { statusCode: 404, message: 'User not found' };
    }

    let calculatedDelta = 0;
    let explicitPoints = null;

    // Step size: `amount`, or `delta` (what the admin panel sends), defaulting to 1.
    const stepOf = () => Math.max(1, Math.abs(parseInt(amount ?? delta ?? 1, 10)) || 1);
    if (action === 'increment') {
      calculatedDelta = stepOf();
    } else if (action === 'decrement') {
      calculatedDelta = -stepOf();
    } else if (points !== undefined && points !== null && points !== '') {
      const num = parseInt(points, 10);
      if (isNaN(num) || num < 0) {
        throw { statusCode: 400, message: 'Points must be a valid non-negative number' };
      }
      explicitPoints = num;
    } else if (delta !== undefined && delta !== null && delta !== '') {
      const num = parseInt(delta, 10);
      if (isNaN(num)) {
        throw { statusCode: 400, message: 'Delta must be a valid integer' };
      }
      calculatedDelta = num;
    } else {
      throw { statusCode: 400, message: 'Please specify action (increment/decrement), delta, or points' };
    }

    // Validation: prevent negative points if decrementing
    if (explicitPoints === null && (existing.points + calculatedDelta < 0)) {
      calculatedDelta = -existing.points;
    }

    const updated = await leaderboardRepository.updateUserPoints(id, calculatedDelta, explicitPoints);

    // Record administrative change audit log
    await auditService.recordLog({
      userId: adminUserId,
      action: calculatedDelta > 0 ? 'LEADERBOARD_POINTS_INCREMENT' : (calculatedDelta < 0 ? 'LEADERBOARD_POINTS_DECREMENT' : 'LEADERBOARD_POINTS_SET'),
      entity: 'USER',
      entityId: id,
      details: {
        admin_id: adminUserId,
        target_user_id: existing.id,
        target_username: existing.full_name,
        target_email: existing.email,
        previous_points: existing.points,
        new_points: updated.points,
        previous_tier: existing.tier,
        new_tier: updated.tier,
        delta: calculatedDelta,
        action_type: action || (explicitPoints !== null ? 'set' : 'custom_adjust'),
        timestamp: new Date().toISOString()
      },
      ipAddress
    });

    return updated;
  }

  // Pins a participant to a standing (rank) in the participant table; null/'' clears the pin.
  async updateUserStanding(id, { standing } = {}, adminUserId, ipAddress) {
    const existing = await leaderboardRepository.getUserById(id);
    if (!existing) {
      throw { statusCode: 404, message: 'User not found' };
    }

    let target = null;
    if (standing !== undefined && standing !== null && standing !== '') {
      if (!/^\d+$/.test(String(standing).trim())) {
        throw { statusCode: 400, message: 'Standing must be a positive whole number' };
      }
      target = parseInt(standing, 10);
      if (target < 1) {
        throw { statusCode: 400, message: 'Standing must be a positive whole number' };
      }
      const total = (await leaderboardRepository.getUsersLeaderboard()).length;
      if (target > total) {
        throw { statusCode: 400, message: `Standing must be between 1 and ${total}` };
      }
      const holder = await leaderboardRepository.findStandingHolder(target, existing.id);
      if (holder) {
        throw { statusCode: 409, message: `Standing #${target} is already assigned to ${holder.full_name || `user #${holder.id}`}. Clear it first.` };
      }
    }

    let updated;
    try {
      updated = await leaderboardRepository.updateUserStanding(id, target);
    } catch (err) {
      // uq_users_standing_override: another admin pinned this rank at the same moment.
      if (err.code === '23505') throw { statusCode: 409, message: `Standing #${target} is already assigned. Clear it first.` };
      throw err;
    }

    await auditService.recordLog({
      userId: adminUserId,
      action: 'LEADERBOARD_STANDING_UPDATE',
      entity: 'USER',
      entityId: id,
      details: {
        admin_id: adminUserId,
        target_user_id: existing.id,
        target_username: existing.full_name,
        previous_standing: existing.standing_override ?? null,
        new_standing: target,
        timestamp: new Date().toISOString()
      },
      ipAddress
    });

    return updated;
  }

  async updateUserTier(id, { tier, action }, adminUserId, ipAddress) {
    const existing = await leaderboardRepository.getUserById(id);
    if (!existing) {
      throw { statusCode: 404, message: 'User not found' };
    }

    const tierOrder = ['Bronze', 'Silver', 'Gold'];
    let targetTier = tier;

    if (action === 'increment') {
      const curIdx = tierOrder.indexOf(existing.tier || 'Bronze');
      targetTier = tierOrder[Math.min(tierOrder.length - 1, curIdx + 1)];
    } else if (action === 'decrement') {
      const curIdx = tierOrder.indexOf(existing.tier || 'Bronze');
      targetTier = tierOrder[Math.max(0, curIdx - 1)];
    }

    if (!tierOrder.includes(targetTier)) {
      throw { statusCode: 400, message: `Invalid tier: ${targetTier}. Must be one of: ${tierOrder.join(', ')}` };
    }

    const updated = await leaderboardRepository.updateUserTier(id, targetTier);

    // Record administrative tier change audit log
    await auditService.recordLog({
      userId: adminUserId,
      action: 'LEADERBOARD_TIER_UPDATE',
      entity: 'USER',
      entityId: id,
      details: {
        admin_id: adminUserId,
        target_user_id: existing.id,
        target_username: existing.full_name,
        target_email: existing.email,
        previous_points: existing.points,
        new_points: updated.points,
        previous_tier: existing.tier,
        new_tier: updated.tier,
        action_type: action || 'tier_change',
        timestamp: new Date().toISOString()
      },
      ipAddress
    });

    return updated;
  }
}

module.exports = new LeaderboardService();
