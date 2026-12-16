import mysql from 'mysql2/promise';
import { env } from './env.js';

let pool = null;

/**
 * Returns the singleton MySQL connection pool.
 */
export function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      host: env.db.host,
      port: env.db.port,
      user: env.db.user,
      password: env.db.password,
      database: env.db.database,
      waitForConnections: true,
      connectionLimit: env.db.connectionLimit,
      queueLimit: 0,
      connectTimeout: 3000,
      namedPlaceholders: false,
      decimalNumbers: true,
      ...(env.db.ssl ? { ssl: { rejectUnauthorized: false } } : {}),
    });
  }
  return pool;
}

/**
 * Allows injecting a custom/mock pool in automated tests.
 */
export function setPool(customPool) {
  pool = customPool;
}

/**
 * Executes a parameterized SQL query and returns rows.
 */
export async function query(sql, params = []) {
  const [rows] = await getPool().execute(sql, params);
  return rows;
}

/**
 * Executes a callback inside a MySQL transaction.
 */
export async function withTransaction(callback) {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const result = await callback(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Verifies MySQL connectivity.
 */
export async function testConnection() {
  const conn = await getPool().getConnection();
  try {
    await conn.ping();
    return true;
  } finally {
    conn.release();
  }
}
