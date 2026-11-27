const db = require('./db');

// Runs fn(client) inside one PostgreSQL transaction; commits on success, rolls back on any error.
// options.lockKey: take a transaction-scoped advisory lock first, so transactions that touch the same
// rows in different orders run one after another instead of deadlocking.
async function withTransaction(fn, options = {}) {
  if (db.isMemoryMode) {
    throw { statusCode: 501, message: 'This operation requires PostgreSQL (not available in the in-memory sandbox).' };
  }
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    if (options.lockKey !== undefined) await client.query('SELECT pg_advisory_xact_lock($1)', [options.lockKey]);
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackErr) {
      // connection already gone; original error is what matters
    }
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { withTransaction };
