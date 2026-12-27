import { Router } from 'express';
import healthRoutes from './health.routes.js';

const router = Router();

router.use('/health', healthRoutes);

// Phase 2+ routes will be mounted here:
// router.use('/auth', authRoutes);
// router.use('/readings', readingsRoutes);
// router.use('/reports', reportsRoutes);

export default router;
