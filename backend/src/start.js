import { env } from './config/env.js';
import { runMigrations } from './db/migrate.js';
import { closePool, getPool } from './db/pool.js';
import app from './app.js';

// Single-process production entrypoint: checks pending migrations using the direct URL
// when configured (or reuses the shared pool when identical) without spawning a second
// npm/node process on cold start.
async function start() {
  if (process.env.AUTO_MIGRATE !== 'false') {
    const startedAt = Date.now();
    const useDirect =
      Boolean(env.directDatabaseUrl) && env.directDatabaseUrl !== env.databaseUrl;
    const result = await runMigrations(useDirect ? {} : { pool: getPool() });
    // eslint-disable-next-line no-console
    console.log(
      `[startup] Migrations checked in ${Date.now() - startedAt}ms (applied: ${result.applied.length}, skipped: ${result.skipped.length})`,
    );
  }

  const server = app.listen(env.port, env.host, () => {
    // eslint-disable-next-line no-console
    console.log(`${env.appName} listening on http://${env.host}:${env.port} (${env.nodeEnv})`);
  });

  const shutdown = (signal) => {
    // eslint-disable-next-line no-console
    console.log(`Received ${signal}. Closing Sweety API server...`);
    server.close(async () => {
      await closePool().catch(() => {});
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch(async (error) => {
  // eslint-disable-next-line no-console
  console.error('[startup] Fatal error:', error?.message || error);
  await closePool().catch(() => {});
  process.exit(1);
});
