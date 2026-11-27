const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');

dotenv.config();

const { errorHandler, notFoundHandler } = require('./middleware/error.middleware');
const { apiLimiter } = require('./middleware/rateLimit.middleware');
const db = require('./database/db');
const { getAllowedOrigins, getCookieSecret } = require('./config/security');

// Import Feature Routes
const authRoutes = require('./features/auth/routes/auth.routes');
const sportsRoutes = require('./features/sports/routes/sports.routes');
const teamsRoutes = require('./features/teams/routes/teams.routes');
const venuesRoutes = require('./features/venues/routes/venues.routes');
const matchesRoutes = require('./features/matches/routes/matches.routes');
const liveSportsRoutes = require('./features/live-sports/routes/live-sports.routes');
const resultsRoutes = require('./features/results/routes/results.routes');
const leaderboardRoutes = require('./features/leaderboard/routes/leaderboard.routes');
const timelineRoutes = require('./features/timeline/routes/timeline.routes');
const eventsRoutes = require('./features/events/routes/events.routes');
const accommodationRoutes = require('./features/accommodation/routes/accommodation.routes');
const announcementsRoutes = require('./features/announcements/routes/announcements.routes');
const usersRoutes = require('./features/users/routes/users.routes');
const auditRoutes = require('./features/audit/routes/audit.routes');
const adminRoutes = require('./features/admin/routes/admin.routes');
const contentRoutes = require('./features/content/routes/content.routes');
const mediaRoutes = require('./features/media/routes/media.routes');
const tournamentRoutes = require('./features/tournament/routes/tournament.routes');
const path = require('path');

const app = express();

// Trust reverse proxy (Render, Vercel, Nginx) so HTTPS cookies and IP rate limiting work correctly
app.set('trust proxy', 1);

// Serve uploaded media assets statically
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Security Headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// CORS Configuration: exact-match allowlist driven by environment (see config/security.js)
const allowedOrigins = getAllowedOrigins();

app.use(cors({
  origin: (origin, callback) => {
    // No Origin header: curl, health checks, server-to-server calls
    if (!origin || allowedOrigins.has(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Body Parsing & Cookies
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser(getCookieSecret()));

// Request Logging
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Global Rate Limiter
app.use('/api/', apiLimiter);

// Health Check Helper
const healthHandler = async (req, res) => {
  const dbHealth = await db.testConnection();
  res.json({
    status: 'healthy',
    tagline: 'Annual Sports Fest — IIIT Allahabad',
    service: 'Asmita 2026 Sports Fest API',
    uptimeSeconds: Math.floor(process.uptime()),
    database: dbHealth,
    supportedPrefixes: ['/api/v1', '/api'],
    timestamp: new Date().toISOString()
  });
};

app.get('/health', healthHandler);

// API v1 Router Definition
const apiRouter = express.Router();

apiRouter.get('/health', healthHandler);
apiRouter.use('/auth', authRoutes);
apiRouter.use('/sports', sportsRoutes);
apiRouter.use('/teams', teamsRoutes);
apiRouter.use('/venues', venuesRoutes);
apiRouter.use('/matches', matchesRoutes);
apiRouter.use('/live-sports', liveSportsRoutes);
apiRouter.use('/results', resultsRoutes);
apiRouter.use('/leaderboard', leaderboardRoutes);
apiRouter.use('/timeline', timelineRoutes);
apiRouter.use('/events', eventsRoutes);
apiRouter.use('/schedules', eventsRoutes);
apiRouter.use('/accommodation', accommodationRoutes);
apiRouter.use('/announcements', announcementsRoutes);
apiRouter.use('/users', usersRoutes);
apiRouter.use('/audit', auditRoutes);
apiRouter.use('/admin', adminRoutes);
apiRouter.use('/content', contentRoutes);
apiRouter.use('/media', mediaRoutes);
apiRouter.use('/tournament', tournamentRoutes);

// Root Welcome Endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Asmita 2026 Sports Fest Backend API',
    tagline: 'Annual Sports Fest — IIIT Allahabad',
    version: '1.0.0',
    documentation: '/api/v1/health',
    endpoints: {
      health: '/api/v1/health',
      auth: '/api/v1/auth/login',
      sports: '/api/v1/sports',
      teams: '/api/v1/teams',
      leaderboard: '/api/v1/leaderboard',
      content: '/api/v1/content/site-text'
    }
  });
});

// Mount API Router under /api/v1 (canonical) and /api
app.use('/api/v1', apiRouter);
app.use('/api', apiRouter);

// 404 & Centralized Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
