import mysql, { Pool } from "mysql2/promise";
import { config } from "./config.js";

let pool: Pool | null = null;

export async function ensureDatabaseAndTable(): Promise<Pool> {
  const bootstrapConnection = await mysql.createConnection({
    host: config.mysql.host,
    port: config.mysql.port,
    user: config.mysql.user,
    password: config.mysql.password,
  });

  await bootstrapConnection.query(
    `CREATE DATABASE IF NOT EXISTS \`${config.mysql.database}\`
     CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  await bootstrapConnection.end();

  pool = mysql.createPool({
    host: config.mysql.host,
    port: config.mysql.port,
    user: config.mysql.user,
    password: config.mysql.password,
    database: config.mysql.database,
    waitForConnections: true,
    connectionLimit: 10,
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS candles (
      instant DATETIME NOT NULL PRIMARY KEY,
      open DECIMAL(18,6) NOT NULL,
      high DECIMAL(18,6) NOT NULL,
      low DECIMAL(18,6) NOT NULL,
      close DECIMAL(18,6) NOT NULL,
      volume BIGINT NOT NULL DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  return pool;
}

export function getPool(): Pool {
  if (!pool) {
    throw new Error(
      "The MySQL pool is not initialised yet. Call ensureDatabaseAndTable() first.",
    );
  }
  return pool;
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
