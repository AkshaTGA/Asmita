const dotenv = require('dotenv');

dotenv.config();

const app = require('./app');
const { runSeeds } = require('./database/seed');
const { runMigrations } = require('./database/migrate');
const db = require('./database/db');

const PORT = process.env.PORT || 5000;

async function startServer() {
  const conn = await db.testConnection();
  if (db.isMemoryMode && process.env.NODE_ENV !== 'production') {
    console.warn(
      [
        '',
        '  NOTE: running on the in-memory sandbox. Set DEV_DATABASE_URL (a Neon dev branch) in your shell to use PostgreSQL.',
        '  The DATABASE_URL in .env is intentionally ignored outside production.',
        ''
      ].join(String.fromCharCode(10))
    );
  }

  // If connected to PostgreSQL, run migrations and idempotent seed
  if (!db.isMemoryMode) {
    try {
      console.log('PostgreSQL connected: verifying schema migrations...');
      await runMigrations();

      console.log('Verifying default database records (idempotent seed)...');
      await runSeeds();
    } catch (err) {
      console.warn('Initial migration / seed check notice:', err.message);
    }
  } else {
    // In-memory fallback mode: ensure memory structures are populated
    await runSeeds();
  }

  const server = app.listen(PORT, () => {
    console.log(`
  ======================================================
  🏆 Asmita '26 — Annual Sports Fest of IIIT Allahabad
  ======================================================
  📡 Backend API Server:  http://localhost:${PORT}
  💾 Database Mode:      ${conn.mode}
  🏥 Health check:       http://localhost:${PORT}/health
  📖 API Prefix:         http://localhost:${PORT}/api/v1
  ======================================================
    `);
  });

  return server;
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Fatal startup error during server boot:', err);
    process.exit(1);
  });
}

module.exports = { app, startServer };
