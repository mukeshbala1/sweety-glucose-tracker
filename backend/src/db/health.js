import { env } from '../config/env.js';
import { getPool } from './pool.js';

export async function checkDatabaseConnection(pool) {
  const activePool = pool || (env.databaseUrl ? getPool() : null);

  if (!activePool) {
    return {
      ok: false,
      latencyMs: null,
      serverVersion: null,
      error: 'DATABASE_URL is not configured.',
    };
  }

  const startedAt = Date.now();
  try {
    const result = await activePool.query(
      'SELECT 1 AS ok, current_setting(\'server_version\') AS server_version',
    );
    const latencyMs = Date.now() - startedAt;
    const row = result.rows[0] || {};

    return {
      ok: row.ok === 1,
      latencyMs,
      serverVersion: row.server_version || null,
      error: null,
    };
  } catch (error) {
    return {
      ok: false,
      latencyMs: Date.now() - startedAt,
      serverVersion: null,
      error: error?.code || 'DB_CONNECTION_FAILED',
    };
  }
}
