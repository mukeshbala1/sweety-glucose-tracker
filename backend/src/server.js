import app from './app.js';
import { env } from './config/env.js';
import { closePool } from './db/pool.js';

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
