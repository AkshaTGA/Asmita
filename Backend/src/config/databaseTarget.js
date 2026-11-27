const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Local safety rule: anything that is not NODE_ENV=production can never reach the database named by
// DATABASE_URL (which in a developer's .env is usually production).
//
//  - Production (Render): DATABASE_URL is used, as before.
//  - Local/dev/test: ONLY DEV_DATABASE_URL is used (a disposable Neon dev branch, set in the shell for
//    that run, never written to a file). If it is missing the app falls back to the in-memory sandbox.
//  - DEV_DATABASE_URL is refused if it points at the same host as the one in Backend/.env.

const strip = (host) => host.toLowerCase().replace('-pooler', '');

function envFileDatabaseHost() {
  try {
    const parsed = dotenv.parse(fs.readFileSync(path.join(__dirname, '../../.env')));
    return parsed.DATABASE_URL ? strip(new URL(parsed.DATABASE_URL).host) : null;
  } catch (err) {
    return null;
  }
}

function applyDatabaseTarget() {
  if (process.env.NODE_ENV === 'production') return { mode: 'production' };

  const devUrl = process.env.DEV_DATABASE_URL;
  if (devUrl) {
    let host;
    try {
      host = strip(new URL(devUrl).host);
    } catch (err) {
      throw new Error('DEV_DATABASE_URL is not a valid connection string');
    }
    if (host === envFileDatabaseHost()) {
      throw new Error('DEV_DATABASE_URL points at the database configured in Backend/.env (production). Refusing to start.');
    }
  }

  // Blank (not delete) so a later dotenv.config() cannot bring the .env values back.
  for (const key of ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD', 'PGHOST', 'PGPORT', 'PGDATABASE', 'PGUSER', 'PGPASSWORD']) {
    process.env[key] = '';
  }
  process.env.DATABASE_URL = devUrl || '';
  if (!devUrl) process.env.USE_MOCK_STORAGE = 'true';
  return { mode: devUrl ? 'dev-branch' : 'in-memory' };
}

module.exports = { applyDatabaseTarget };
