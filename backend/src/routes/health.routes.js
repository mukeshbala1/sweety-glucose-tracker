import { Router } from 'express';
import { env } from '../config/env.js';
import { checkDatabaseConnection } from '../db/health.js';
import { getTodayInTimezone } from '../utils/readingsValidation.js';

const router = Router();

// Liveness probe — confirms the Express API process is running
router.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    service: env.appName,
    environment: env.nodeEnv,
    timezone: env.appTimezone,
    today: getTodayInTimezone(env.appTimezone),
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
  });
});

// Readiness probe — confirms PostgreSQL connectivity without exposing secrets
router.get('/ready', async (_req, res) => {
  const db = await checkDatabaseConnection();

  if (!db.ok) {
    return res.status(503).json({
      success: false,
      status: 'degraded',
      service: env.appName,
      database: {
        status: 'unavailable',
        error: db.error,
      },
      timestamp: new Date().toISOString(),
    });
  }

  return res.status(200).json({
    success: true,
    status: 'ready',
    service: env.appName,
    database: {
      status: 'connected',
      latencyMs: db.latencyMs,
      serverVersion: db.serverVersion,
    },
    timestamp: new Date().toISOString(),
  });
});

export default router;
