const fs = require('fs');
const path = require('path');

const schemaPath1 = path.join(__dirname, 'migrations', '001_initial_schema.sql');
const schema1 = fs.readFileSync(schemaPath1, 'utf8');

const schemaPath2 = path.join(__dirname, 'migrations', '002_asmita_content_and_simplification.sql');
const schema2 = fs.readFileSync(schemaPath2, 'utf8');

const db = require('./db');
const { runSeeds } = require('./seed');

runSeeds().then(() => {
  const mem = db.memoryStorage;
  let sql = '-- ========================================================\n';
  sql += '-- ASMITA 2026 DATABASE COMPLETE SETUP SCRIPT FOR PSQL & PGADMIN\n';
  sql += '-- Tagline: "Annual Sports Fest of IIIT Allahabad"\n';
  sql += '-- ========================================================\n\n';
  sql += '-- Run this entire file in psql or pgAdmin Query Tool to create\n';
  sql += '-- all tables, foreign keys, and seed all Asmita 2026 demo data in one step.\n\n';
  sql += '-- Optional: If running as superuser to create database from scratch:\n';
  sql += '-- CREATE DATABASE asmita_db;\n';
  sql += '-- \\c asmita_db;\n\n';
  sql += '-- ========================================================\n';
  sql += '-- SECTION 1: SCHEMAS & TABLES DEFINITION\n';
  sql += '-- ========================================================\n\n';
  sql += schema1 + '\n\n';
  sql += schema2 + '\n\n';
  sql += '-- ========================================================\n';
  sql += '-- SECTION 2: SEED DATA INSERTION\n';
  sql += '-- ========================================================\n\n';

  function escapeSql(val) {
    if (val === null || val === undefined) return 'NULL';
    if (typeof val === 'number') return val;
    if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
    if (typeof val === 'object') {
      const jsonStr = JSON.stringify(val).split("'").join("''");
      return `'${jsonStr}'::jsonb`;
    }
    const str = String(val).split("'").join("''");
    return `'${str}'`;
  }

  const tables = [
    'roles',
    'users',
    'sports',
    'venues',
    'teams',
    'matches',
    'results',
    'leaderboard_rules',
    'timeline_events',
    'accommodation_blocks',
    'accommodation_steps',
    'announcements',
    'audit_logs',
    'site_content',
    'speakers',
    'sponsors',
    'schedule_slots',
    'team_members',
    'registration_cards',
    'info_cards'
  ];

  for (const t of tables) {
    const rows = mem[t] || [];
    if (!rows.length) continue;
    sql += `-- --------------------------------------------------------\n`;
    sql += `-- Table: ${t} (${rows.length} records)\n`;
    sql += `-- --------------------------------------------------------\n`;
    for (const row of rows) {
      const keys = Object.keys(row);
      const cols = keys.join(', ');
      const vals = keys.map((k) => escapeSql(row[k])).join(', ');
      sql += `INSERT INTO ${t} (${cols}) VALUES (${vals}) ON CONFLICT DO NOTHING;\n`;
    }
    sql += `SELECT setval(pg_get_serial_sequence('${t}', 'id'), coalesce(max(id), 1)) FROM ${t};\n\n`;
  }

  const outputPath = path.join(__dirname, 'asmita_setup.sql');
  fs.writeFileSync(outputPath, sql, 'utf8');
  console.log('✅ Generated complete asmita_setup.sql at:', outputPath);
  console.log('File size:', (sql.length / 1024).toFixed(2), 'KB');
  process.exit(0);
});
