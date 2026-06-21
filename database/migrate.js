/**
 * Migration runner.
 * Creates the database (if missing) and applies schema.sql in one
 * multi-statement execution (reliable handling of comments & views).
 * Usage:  npm run migrate
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../config/env');

async function run() {
  console.log('▶️  Running migrations…');

  const root = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    ssl: env.db.ssl ? { rejectUnauthorized: true } : undefined,
    multipleStatements: true,
  });

  await root.query(
    `CREATE DATABASE IF NOT EXISTS \`${env.db.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await root.query(`USE \`${env.db.database}\``);
  console.log(`   ✓ Database '${env.db.database}' ready.`);

  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await root.query(sql);
  console.log('   ✓ Schema applied (tables, indexes & views created).');

  await root.end();
  console.log('✅ Migrations complete.\n');
}

run().catch((err) => {
  console.error('❌ Migration failed:', err.message);
  process.exit(1);
});
