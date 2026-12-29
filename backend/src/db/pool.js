import pg from 'pg';
import { env } from '../config/env.js';

const { Pool } = pg;

export function buildPoolConfig(connectionString = env.databaseUrl) {
  if (!connectionString) {
    throw new Error(
      'DATABASE_URL is not configured. Copy backend/.env.example to backend/.env and set DATABASE_URL.',
    );
  }

  return {
    connectionString,
    max: env.dbPoolMax,
    idleTimeoutMillis: env.dbIdleTimeoutMs,
    connectionTimeoutMillis: env.dbConnectionTimeoutMs,
    statement_timeout: env.dbStatementTimeoutMs,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10000,
    ssl: env.dbSsl ? { rejectUnauthorized: true } : false,
  };
}

export function createPool(connectionString = env.databaseUrl) {
  const pool = new Pool(buildPoolConfig(connectionString));

  pool.on('error', (error) => {
    // Log error code/message only — never log connection strings or credentials
    // eslint-disable-next-line no-console
    console.error('[Sweety DB Pool Error]', error?.code || error?.message || 'Unknown error');
  });

  return pool;
}

let sharedPool = null;

export function getPool() {
  if (!sharedPool) {
    sharedPool = createPool(env.databaseUrl);
  }
  return sharedPool;
}

export async function closePool(pool = sharedPool) {
  if (!pool) return;
  await pool.end();
  if (pool === sharedPool) {
    sharedPool = null;
  }
}
