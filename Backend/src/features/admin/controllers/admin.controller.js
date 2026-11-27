const db = require('../../../database/db');

class AdminController {
  async getDashboardStats(req, res, next) {
    try {
      if (!db.isMemoryMode) {
        try {
          const [
            teamsRes,
            participantsRes,
            sportsRes,
            matchesRes,
            resultsRes,
            announcementsRes,
            venuesRes,
            mediaRes,
            coordinatorsRes,
            auditRes
          ] = await Promise.all([
            db.query('SELECT COUNT(*) FROM teams'),
            db.query('SELECT COUNT(*) FROM participants'),
            db.query('SELECT COUNT(*) FROM sports'),
            db.query(`
              SELECT
                COUNT(*) as total,
                COUNT(*) FILTER (WHERE status = 'LIVE') as live,
                COUNT(*) FILTER (WHERE status = 'UPCOMING') as upcoming,
                COUNT(*) FILTER (WHERE status = 'COMPLETED') as completed,
                COUNT(*) FILTER (WHERE status = 'POSTPONED') as postponed,
                COUNT(*) FILTER (WHERE status = 'CANCELLED') as cancelled
              FROM matches
            `),
            db.query("SELECT COUNT(*) FROM results WHERE approval_status = 'PENDING'"),
            db.query('SELECT COUNT(*) FROM announcements WHERE is_published = TRUE'),
            db.query('SELECT COUNT(*) FROM venues WHERE is_active = TRUE'),
            db.query('SELECT COUNT(*) FROM media_assets WHERE is_active = TRUE'),
            db.query('SELECT COUNT(*) FROM team_members WHERE is_published = TRUE'),
            db.query(`
              SELECT a.*, COALESCE(u.full_name, 'Admin Staff') as user_name, u.email as user_email
              FROM audit_logs a
              LEFT JOIN users u ON a.user_id = u.id
              ORDER BY a.created_at DESC
              LIMIT 10
            `)
          ]);

          const matchCounts = matchesRes.rows[0] || {};

          return res.json({
            success: true,
            source: 'PostgreSQL',
            data: {
              teamsCount: parseInt(teamsRes.rows[0]?.count || 0, 10),
              participantsCount: parseInt(participantsRes.rows[0]?.count || 0, 10),
              sportsCount: parseInt(sportsRes.rows[0]?.count || 0, 10),
              totalMatches: parseInt(matchCounts.total || 0, 10),
              liveMatches: parseInt(matchCounts.live || 0, 10),
              upcomingMatches: parseInt(matchCounts.upcoming || 0, 10),
              completedMatches: parseInt(matchCounts.completed || 0, 10),
              postponedMatches: parseInt(matchCounts.postponed || 0, 10),
              cancelledMatches: parseInt(matchCounts.cancelled || 0, 10),
              pendingResults: parseInt(resultsRes.rows[0]?.count || 0, 10),
              activeAnnouncements: parseInt(announcementsRes.rows[0]?.count || 0, 10),
              venuesCount: parseInt(venuesRes.rows[0]?.count || 0, 10),
              mediaCount: parseInt(mediaRes.rows[0]?.count || 0, 10),
              coordinatorsCount: parseInt(coordinatorsRes.rows[0]?.count || 0, 10),
              recentAudit: auditRes.rows,
              demoNotice: 'Live statistics synchronized directly from ASMITA ’26 PostgreSQL database.'
            }
          });
        } catch (dbErr) {
          console.warn('PostgreSQL query error in getDashboardStats, falling back to memoryStorage:', dbErr.message);
        }
      }

      // Memory fallback mode
      const sportsCount = db.memoryStorage.sports?.length || 0;
      const teamsCount = db.memoryStorage.teams?.length || 0;
      const participantsCount = db.memoryStorage.participants?.length || 0;
      const totalMatches = db.memoryStorage.matches?.length || 0;
      const liveMatches = db.memoryStorage.matches?.filter(m => m.status === 'LIVE').length || 0;
      const completedMatches = db.memoryStorage.matches?.filter(m => m.status === 'COMPLETED').length || 0;
      const upcomingMatches = db.memoryStorage.matches?.filter(m => m.status === 'UPCOMING').length || 0;
      const postponedMatches = db.memoryStorage.matches?.filter(m => m.status === 'POSTPONED').length || 0;
      const cancelledMatches = db.memoryStorage.matches?.filter(m => m.status === 'CANCELLED').length || 0;
      const pendingResults = db.memoryStorage.results?.filter(r => r.approval_status === 'PENDING').length || 0;
      const activeAnnouncements = db.memoryStorage.announcements?.filter(a => a.is_published).length || 0;
      const venuesCount = db.memoryStorage.venues?.filter(v => v.is_active !== false).length || 0;
      const mediaCount = db.memoryStorage.media_assets?.filter(m => m.is_active !== false).length || 0;
      const coordinatorsCount = db.memoryStorage.team_members?.filter(m => m.is_published !== false).length || 0;

      const recentAudit = (db.memoryStorage.audit_logs || []).slice(0, 10).map(l => {
        const u = db.memoryStorage.users?.find(usr => usr.id === l.user_id);
        return {
          ...l,
          user_name: u ? u.full_name : 'Staff'
        };
      });

      res.json({
        success: true,
        source: 'MemoryStorage',
        data: {
          teamsCount,
          participantsCount,
          sportsCount,
          totalMatches,
          liveMatches,
          completedMatches,
          upcomingMatches,
          postponedMatches,
          cancelledMatches,
          pendingResults,
          activeAnnouncements,
          venuesCount,
          mediaCount,
          coordinatorsCount,
          recentAudit,
          demoNotice: 'Statistics served from fallback memory storage.'
        }
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new AdminController();
