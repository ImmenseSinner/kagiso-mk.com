/**
 * MySQL connection pool (mysql2/promise).
 *
 * Uses a singleton pool so the whole app shares one set of connections.
 * Provides:
 *   - pool.query(...)            : convenience query helper
 *   - pool.getConnection()       : for transactions
 *   - pool.testConnection()      : health check
 *   - pool.withTransaction(fn)   : run fn inside BEGIN/COMMIT/ROLLBACK
 */
const mysql = require('mysql2/promise');
const env = require('./env');

let pool = null;

function createPool() {
  return mysql.createPool({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.database,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4',
    timezone: 'Z',
    ssl: env.db.ssl ? { rejectUnauthorized: true } : undefined,
    // Convert MySQL DATE/TIME/DATETIME to JS Date objects
    dateStrings: false,
  });
}

function getPool() {
  if (!pool) pool = createPool();
  return pool;
}

/**
 * Run an async function inside a transaction.
 * Commits on success, rolls back on error.
 */
async function withTransaction(fn) {
  const p = getPool();
  const conn = await p.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function testConnection() {
  const p = getPool();
  const [rows] = await p.query('SELECT NOW() AS now, DATABASE() AS db');
  return rows[0];
}

module.exports = {
  getPool,
  query: (...args) => getPool().query(...args),
  withTransaction,
  testConnection,
};
