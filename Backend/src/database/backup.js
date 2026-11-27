const { execSync } = require('child_process');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../../.env') });

const host = process.env.PGHOST || 'localhost';
const port = process.env.PGPORT || '5432';
const dbname = process.env.PGDATABASE || 'asmita_db';
const user = process.env.PGUSER || 'postgres';
const password = process.env.PGPASSWORD || 'abcd1234';

const outputFile = path.join(__dirname, 'backup_asmita_db_pre_overhaul.sql');
console.log(`Creating database backup for ${dbname} at ${outputFile}...`);

try {
  execSync(`"C:\\Program Files\\PostgreSQL\\18\\bin\\pg_dump.exe" -h ${host} -p ${port} -U ${user} -d ${dbname} -f "${outputFile}"`, {
    env: { ...process.env, PGPASSWORD: password },
    stdio: 'inherit'
  });
  console.log('✅ Database backup completed successfully!');
} catch (err) {
  console.error('❌ Failed to run pg_dump:', err.message);
  process.exit(1);
}
