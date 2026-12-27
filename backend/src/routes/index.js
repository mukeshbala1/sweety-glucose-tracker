import { Router } from 'express';
import healthRoutes from './health.routes.js';
import { createAuthRouter } from './auth.routes.js';
import usersRoutes from './users.routes.js';

export function createApiRouter({ authRateLimiter } = {}) {
  const router = Router();

  router.use('/health', healthRoutes);
  router.use('/auth', createAuthRouter({ rateLimiter: authRateLimiter }));
  router.use('/users', usersRoutes);

  // Phase 3 routes will be mounted here:
  // router.use('/readings', readingsRoutes);
  // router.use('/reports', reportsRoutes);

  return router;
}

export default createApiRouter();
