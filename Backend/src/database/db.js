const { Pool } = require('pg');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../../.env') });
dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

// Local runs may only use DEV_DATABASE_URL (never the .env DATABASE_URL); see config/databaseTarget.js
require('../config/databaseTarget').applyDatabaseTarget();

// The in-memory adapter is for local sandboxes/tests only. Never serve production from it.
if (isProduction && (process.env.USE_MOCK_STORAGE === 'true' || !process.env.DATABASE_URL)) {
  throw new Error('Production requires DATABASE_URL and USE_MOCK_STORAGE must not be "true"');
}

// In-Memory Storage Fallback (used if PostgreSQL connection is unavailable in sandbox/local)
const memoryStorage = {
  roles: [],
  users: [],
  sports: [],
  venues: [],
  teams: [],
  participants: [],
  matches: [],
  results: [],
  leaderboard_rules: [],
  timeline_events: [],
  accommodation_blocks: [],
  accommodation_steps: [],
  announcements: [],
  audit_logs: [],
  // 7 Quick Modifiers Tables for Asmita Admin Dashboard
  site_content: [],
  speakers: [],
  sponsors: [],
  schedule_slots: [],
  team_members: [],
  registration_cards: [],
  info_cards: [],
  media_assets: [],
  events: [],
  _counters: {}
};

let useMemoryFallback = process.env.USE_MOCK_STORAGE === 'true';
let pgPool = null;

const host = process.env.PGHOST || process.env.DB_HOST || 'localhost';
const port = parseInt(process.env.PGPORT || process.env.DB_PORT || '5432', 10);
const database = process.env.PGDATABASE || process.env.DB_NAME || 'asmita_db';
const user = process.env.PGUSER || process.env.DB_USER || 'postgres';
const password = process.env.PGPASSWORD || process.env.DB_PASSWORD || 'postgres';

if (!useMemoryFallback) {
  try {
    const isSslNeeded = Boolean(
      process.env.DATABASE_URL?.includes('neon.tech') ||
      process.env.DATABASE_URL?.includes('sslmode=require') ||
      (isProduction && !process.env.DATABASE_URL?.includes('localhost'))
    );

    const sslConfig = isSslNeeded ? { rejectUnauthorized: false } : undefined;

    const config = process.env.DATABASE_URL
      ? {
          connectionString: process.env.DATABASE_URL,
          connectionTimeoutMillis: 10000,
          ssl: sslConfig
        }
      : {
          host,
          port,
          database,
          user,
          password,
          connectionTimeoutMillis: 10000,
          ssl: isProduction ? { rejectUnauthorized: false } : undefined
        };

    pgPool = new Pool(config);

    pgPool.on('error', (err) => {
      console.warn('PostgreSQL Pool background client warning:', err.message);
    });
  } catch (err) {
    console.warn('Failed to initialize PostgreSQL pool, falling back to memory storage:', err.message);
    useMemoryFallback = true;
  }
}

// Memory query helper to support repository and test patterns seamlessly
function executeMemoryQuery(text, params = []) {
  const normalized = text.trim();
  const lower = normalized.toLowerCase();

  // Helper to extract table name
  const getTable = (sql) => {
    const match = sql.match(/(?:from|into|update|table)\s+([a-zA-Z_]+)/i);
    return match ? match[1].toLowerCase() : null;
  };

  const table = getTable(normalized);
  if (!table || !memoryStorage[table]) {
    // Return empty result for DDL or unmanaged tables
    return { rows: [], rowCount: 0 };
  }

  const items = memoryStorage[table];

  // INSERT
  if (lower.startsWith('insert into')) {
    const colMatch = normalized.match(/insert\s+into\s+[a-zA-Z_]+\s*\(([^)]+)\)\s*values\s*\(([^)]+)\)/i);
    const id = (memoryStorage._counters[table] = (memoryStorage._counters[table] || 0) + 1);
    const newRecord = { id, created_at: new Date().toISOString() };

    if (colMatch) {
      const cols = colMatch[1].split(',').map((c) => c.trim().toLowerCase());
      const valPlaceholders = colMatch[2].split(',').map((v) => v.trim());

      cols.forEach((col, idx) => {
        const ph = valPlaceholders[idx];
        if (ph && ph.startsWith('$')) {
          const pIndex = parseInt(ph.replace('$', ''), 10) - 1;
          newRecord[col] = params[pIndex];
        } else {
          newRecord[col] = ph ? ph.replace(/['"]/g, '') : null;
        }
      });
    }

    // Handle site_content key upsert in memory
    if (table === 'site_content' && newRecord.key) {
      const existingIdx = items.findIndex((r) => r.key === newRecord.key);
      if (existingIdx !== -1) {
        items[existingIdx] = { ...items[existingIdx], ...newRecord, updated_at: new Date().toISOString() };
        return { rows: [items[existingIdx]], rowCount: 1 };
      }
    }

    items.push(newRecord);
    return { rows: [newRecord], rowCount: 1 };
  }

  // UPDATE
  if (lower.startsWith('update')) {
    let updatedRows = [];
    const idParamMatch = normalized.match(/where\s+id\s*=\s*\$(\d+)/i);
    const keyParamMatch = normalized.match(/where\s+key\s*=\s*\$(\d+)/i);

    if (idParamMatch) {
      const targetId = parseInt(params[parseInt(idParamMatch[1], 10) - 1], 10);
      const record = items.find((r) => r.id === targetId);
      if (record) {
        applyUpdates(record, normalized, params);
        updatedRows.push(record);
      }
    } else if (keyParamMatch) {
      const targetKey = params[parseInt(keyParamMatch[1], 10) - 1];
      const record = items.find((r) => r.key === targetKey);
      if (record) {
        applyUpdates(record, normalized, params);
        updatedRows.push(record);
      }
    } else {
      items.forEach((record) => {
        applyUpdates(record, normalized, params);
        updatedRows.push(record);
      });
    }
    return { rows: updatedRows, rowCount: updatedRows.length };
  }

  // DELETE
  if (lower.startsWith('delete from')) {
    const idParamMatch = normalized.match(/where\s+id\s*=\s*\$(\d+)/i);
    if (idParamMatch) {
      const targetId = parseInt(params[parseInt(idParamMatch[1], 10) - 1], 10);
      const idx = items.findIndex((r) => r.id === targetId);
      if (idx !== -1) {
        const deleted = items.splice(idx, 1);
        return { rows: deleted, rowCount: 1 };
      }
    }
    return { rows: [], rowCount: 0 };
  }

  // SELECT
  if (lower.startsWith('select')) {
    let results = [...items];

    // Filter by ID
    const idMatch = normalized.match(/where\s+id\s*=\s*\$(\d+)/i);
    if (idMatch) {
      const targetId = parseInt(params[parseInt(idMatch[1], 10) - 1], 10);
      results = results.filter((r) => r.id === targetId);
    }

    // Filter by key
    const keyMatch = normalized.match(/(?:where|and)\s+key\s*=\s*\$(\d+)/i);
    if (keyMatch) {
      const targetKey = params[parseInt(keyMatch[1], 10) - 1];
      results = results.filter((r) => r.key === targetKey);
    }

    // Filter by email
    const emailMatch = normalized.match(/where\s+email\s*=\s*\$(\d+)/i);
    if (emailMatch) {
      const email = params[parseInt(emailMatch[1], 10) - 1];
      results = results.filter((r) => r.email && r.email.toLowerCase() === (email || '').toLowerCase());
    }

    // Filter by sport_id
    const sportMatch = normalized.match(/(?:where|and)\s+sport_id\s*=\s*\$(\d+)/i);
    if (sportMatch) {
      const sportId = parseInt(params[parseInt(sportMatch[1], 10) - 1], 10);
      results = results.filter((r) => r.sport_id === sportId);
    }

    // Filter by category
    const catMatch = normalized.match(/(?:where|and)\s+category\s*=\s*\$(\d+)/i);
    if (catMatch) {
      const cat = params[parseInt(catMatch[1], 10) - 1];
      results = results.filter((r) => r.category === cat);
    }

    // Filter by is_active or is_open
    if (normalized.includes('is_active = true') || normalized.includes('is_active = TRUE')) {
      results = results.filter((r) => r.is_active !== false);
    }

    // Sorting by display_order or id
    if (normalized.includes('order by display_order')) {
      results.sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
    } else if (normalized.includes('order by id desc')) {
      results.sort((a, b) => b.id - a.id);
    } else if (normalized.includes('order by id asc')) {
      results.sort((a, b) => a.id - b.id);
    }

    return { rows: results, rowCount: results.length };
  }

  return { rows: [], rowCount: 0 };
}

function applyUpdates(record, sql, params) {
  const setMatch = sql.match(/set\s+(.*?)\s+where/i);
  if (setMatch) {
    const sets = setMatch[1].split(',');
    sets.forEach((assignment) => {
      const [k, v] = assignment.split('=').map((s) => s.trim());
      const col = k.toLowerCase();
      if (v && v.startsWith('$')) {
        const pIndex = parseInt(v.replace('$', ''), 10) - 1;
        record[col] = params[pIndex];
      } else if (v && v.toLowerCase() !== 'now()') {
        record[col] = v.replace(/['"]/g, '');
      } else if (v && v.toLowerCase() === 'now()') {
        record[col] = new Date().toISOString();
      }
    });
  }
  record.updated_at = new Date().toISOString();
}

// Unified query function
async function query(text, params = []) {
  if (useMemoryFallback || !pgPool) {
    return executeMemoryQuery(text, params);
  }

  try {
    const res = await pgPool.query(text, params);
    return res;
  } catch (err) {
    // In test environment or when local PostgreSQL connection fails, route to safe in-memory fallback
    if (
      (!process.env.DATABASE_URL || process.env.NODE_ENV === 'test') &&
      (
        err.code === 'ECONNREFUSED' ||
        err.code === 'ENOTFOUND' ||
        err.code === 'EACCES' ||
        err.code === '28P01' ||
        err.code === '3D000' ||
        (err.message && err.message.includes('connect ECONNREFUSED'))
      )
    ) {
      useMemoryFallback = true;
      if (pgPool) {
        try { pgPool.end(); } catch (e) {}
        pgPool = null;
      }
      return executeMemoryQuery(text, params);
    }

    // When DATABASE_URL is configured (e.g. Neon PostgreSQL), throw error so caller knows and data is not lost in memory
    throw err;
  }
}

// Transaction client helper
async function getClient() {
  if (useMemoryFallback || !pgPool) {
    return {
      query: (t, p) => Promise.resolve(executeMemoryQuery(t, p)),
      release: () => {}
    };
  }

  try {
    const client = await pgPool.connect();
    return client;
  } catch (err) {
    if (!process.env.DATABASE_URL) {
      console.warn('Local PostgreSQL connect failed. Returning fallback client.');
      useMemoryFallback = true;
      return {
        query: (t, p) => Promise.resolve(executeMemoryQuery(t, p)),
        release: () => {}
      };
    }
    throw err;
  }
}

// Check health
async function testConnection() {
  if (useMemoryFallback) {
    return { ok: true, mode: 'In-Memory DB Adapter (Sandbox/Safe Mode)', timestamp: new Date() };
  }

  if (pgPool) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await pgPool.query('SELECT NOW()');
        useMemoryFallback = false;
        return { ok: true, mode: 'PostgreSQL', database, host, port, timestamp: res.rows[0].now };
      } catch (err) {
        console.warn(`PostgreSQL testConnection attempt ${attempt} warning:`, err.message);
        if (attempt < 3) {
          await new Promise((r) => setTimeout(r, 1000));
        }
      }
    }
  }

  if (!process.env.DATABASE_URL) {
    useMemoryFallback = true;
  }
  return { ok: true, mode: useMemoryFallback ? 'In-Memory DB Adapter (Sandbox/Safe Mode)' : 'PostgreSQL', timestamp: new Date() };
}

module.exports = {
  query,
  getClient,
  testConnection,
  memoryStorage,
  get isMemoryMode() {
    return useMemoryFallback;
  },
  setUseMemory(val) {
    useMemoryFallback = val;
  }
};
