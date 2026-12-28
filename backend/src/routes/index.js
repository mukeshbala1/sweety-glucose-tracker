import { Router } from 'express';
import healthRoutes from './health.routes.js';
import { createAuthRouter } from './auth.routes.js';
import usersRoutes from './users.routes.js';
import readingsRoutes from './readings.routes.js';
import reportsRoutes from './reports.routes.js';

export function createApiRouter({ authRateLimiter } = {}) {
  const router = Router();

  router.use('/health', healthRoutes);
  router.use('/auth', createAuthRouter({ rateLimiter: authRateLimiter }));
  router.use('/users', usersRoutes);
  router.use('/readings', readingsRoutes);
  router.use('/reports', reportsRoutes);

  return router;
}

export default createApiRouter();
