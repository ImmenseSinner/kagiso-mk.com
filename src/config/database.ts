/**
 * Sequelize connection (MySQL).
 * A singleton Sequelize instance shared across the app.
 */
import { Sequelize } from 'sequelize';
import { env } from './env';

export const sequelize = new Sequelize(
  env.db.name,
  env.db.user,
  env.db.password,
  {
    host: env.db.host,
    port: env.db.port,
    dialect: env.db.dialect,
    logging: env.isProd ? false : (msg) => console.log(msg),
    define: {
      timestamps: true,
      underscored: true, // snake_case columns
      charset: 'utf8mb4',
      collate: 'utf8mb4_unicode_ci',
    },
    pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
  }
);

/** Ensure the database exists, then authenticate. */
export async function connectDatabase(): Promise<void> {
  // MySQL doesn't let you USE a non-existent DB at connect time; create it first.
  const mysql = await import('mysql2/promise');
  const conn = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
  });
  await conn.query(
    `CREATE DATABASE IF NOT EXISTS \`${env.db.name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await conn.end();

  await sequelize.authenticate();
  console.log(`✓ MySQL connected: ${env.db.name}`);
}

export default sequelize;
