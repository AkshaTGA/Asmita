const { Pool } = require('pg');
const dotenv = require('dotenv');

dotenv.config();
require('../config/databaseTarget').applyDatabaseTarget();

const host = process.env.PGHOST || process.env.DB_HOST || 'localhost';
const port = parseInt(process.env.PGPORT || process.env.DB_PORT || '5432', 10);
const database = process.env.PGDATABASE || process.env.DB_NAME || 'asmita_db';
const user = process.env.PGUSER || process.env.DB_USER || 'postgres';
const password = process.env.PGPASSWORD || process.env.DB_PASSWORD || 'postgres';

console.log('====================================================');
console.log('🐘 PostgreSQL Connection & Database Verification');
console.log('====================================================');
console.log(`Target Host:     ${process.env.DATABASE_URL ? '(from DATABASE_URL)' : `${host}:${port}`}`);
console.log(`Target Database: ${process.env.DATABASE_URL ? '(from DATABASE_URL)' : database}`);
console.log(`Target User:     ${process.env.DATABASE_URL ? '(from DATABASE_URL)' : user}`);
console.log('----------------------------------------------------');

const isSslNeeded = Boolean(
  process.env.DATABASE_URL?.includes('neon.tech') ||
  process.env.DATABASE_URL?.includes('sslmode=require') ||
  (process.env.NODE_ENV === 'production' && !process.env.DATABASE_URL?.includes('localhost'))
);

const pool = new Pool(
  process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
        connectionTimeoutMillis: 10000,
        ssl: isSslNeeded ? { rejectUnauthorized: false } : undefined
      }
    : {
        host,
        port,
        database,
        user,
        password,
        connectionTimeoutMillis: 10000,
        ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined
      }
);

async function verify() {
  let client;
  try {
    console.log('Connecting to PostgreSQL server...');
    client = await pool.connect();
    console.log('✅ Successfully established connection to PostgreSQL!\n');

    const meta = await client.query('SELECT current_database() as db, current_user as usr, version() as ver');
    console.log(`Connected Database: ${meta.rows[0].db}`);
    console.log(`Connected User:     ${meta.rows[0].usr}`);
    console.log(`PostgreSQL Version: ${meta.rows[0].ver.split(',')[0]}\n`);

    // Check tables existence
    const tablesRes = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);

    const tableNames = tablesRes.rows.map((r) => r.table_name);
    console.log(`Found ${tableNames.length} tables in schema 'public':`);
    console.log(tableNames.join(', '));
    console.log('');

    if (tableNames.includes('users')) {
      const userRes = await client.query('SELECT id, email, full_name, role_id, is_active FROM users ORDER BY id;');
      console.log(`📋 Users in database (${userRes.rowCount} found):`);
      userRes.rows.forEach((u) => {
        console.log(`  - [ID ${u.id}] ${u.email} (${u.full_name}) | Role ID: ${u.role_id} | Active: ${u.is_active}`);
      });
      console.log('');

      const adminUser = userRes.rows.find((u) => u.email === 'osc@iiita.ac.in');
      if (adminUser) {
        console.log('✅ Admin account (osc@iiita.ac.in) is PRESENT in PostgreSQL!');
      } else {
        console.log('⚠️ Official Admin account (osc@iiita.ac.in) not found yet. Create it with `npm run admin:create`.');
      }
    } else {
      console.log('⚠️ Tables have not been created yet. Run `npm run migrate` or execute `src/database/asmita_setup.sql`.');
    }

    if (tableNames.includes('teams')) {
      const teamsRes = await client.query('SELECT COUNT(*) FROM teams;');
      console.log(`🏆 Teams registered in database: ${teamsRes.rows[0].count}`);
    }

    if (tableNames.includes('site_content')) {
      const contentRes = await client.query('SELECT COUNT(*) FROM site_content;');
      console.log(`⚙️ Site text records: ${contentRes.rows[0].count}`);
    }

    console.log('\n====================================================');
    console.log('🎉 Your PostgreSQL database is READY for Asmita 2026!');
    console.log('====================================================');
  } catch (err) {
    console.error('\n❌ PostgreSQL Connection Error:');
    console.error(err.message);
    console.log('\n💡 Troubleshooting Tips:');
    if (err.code === 'ECONNREFUSED') {
      console.log('  1. PostgreSQL service is not running or not listening on port 5432.');
    } else if (err.code === '28P01') {
      console.log('  2. Password authentication failed for user: ' + user);
    } else if (err.code === '3D000') {
      console.log(`  3. Database "${database}" does not exist.`);
    } else {
      console.log('  -> Verify the credentials or DATABASE_URL match your PostgreSQL installation.');
    }
  } finally {
    if (client) client.release();
    await pool.end();
  }
}

verify();
