const fs = require('fs');
const path = require('path');
const db = require('./db');

async function runMigrations() {
  console.log('🚀 Verifying and Running Asmita Database Migrations...');
  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();

  if (db.isMemoryMode) {
    console.log('In-memory mode active: schema is managed by memory adapter.');
    return true;
  }

  try {
    // 1. Ensure schema_migrations table exists for idempotency and persistence
    await db.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) UNIQUE NOT NULL,
        applied_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    // 2. Fetch list of already applied migrations
    const appliedRes = await db.query('SELECT name FROM schema_migrations');
    const appliedNames = new Set(appliedRes.rows.map((r) => r.name));

    // 3. Apply only new / pending migrations in order
    for (const file of files) {
      if (appliedNames.has(file)) {
        console.log(`⏩ Migration ${file} already applied, skipping.`);
        continue;
      }

      console.log(`⚙️ Applying new migration: ${file}...`);
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');

      // Run migration
      await db.query(sql);

      // Record migration in schema_migrations
      await db.query(
        'INSERT INTO schema_migrations (name) VALUES ($1) ON CONFLICT (name) DO NOTHING',
        [file]
      );
      console.log(`✅ Applied migration: ${file}`);
    }

    console.log('✅ All database migrations verified and up to date!');
    return true;
  } catch (err) {
    console.error('❌ Migration execution error:', err.message);
    throw err;
  }
}

if (require.main === module) {
  runMigrations()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { runMigrations };
