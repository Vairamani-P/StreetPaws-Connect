import { Router } from 'express';
import authRoutes from './authRoutes.js';
import reportRoutes from './reportRoutes.js';
import volunteerRoutes from './volunteerRoutes.js';
import adminRoutes from './adminRoutes.js';

const router = Router();

router.get('/health', (_request, response) => {
  response.json({
    status: 'ok',
    service: 'streetpaws-api',
    timestamp: new Date().toISOString(),
  });
});

router.get('/v1/health', (_request, response) => {
  response.json({
    status: 'ok',
    service: 'streetpaws-api',
    timestamp: new Date().toISOString(),
  });
});

router.use('/v1/auth', authRoutes);
router.use('/v1/reports', reportRoutes);
router.use('/v1/volunteers', volunteerRoutes);
router.use('/v1/admin', adminRoutes);

export default router;
