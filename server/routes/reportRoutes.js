import { Router } from 'express';
import { authenticate, optionalAuthenticate, requireRoles } from '../middleware/authMiddleware.js';
import validate from '../middleware/validate.js';
import {
  localImageParamsSchema,
  objectIdSchema,
  reportCreateSchema,
  reportImageParamsSchema,
  reportListSchema,
  reportStatusSchema,
  reportUpdateSchema,
} from '../validation/reportSchemas.js';
import {
  createReport,
  deleteReport,
  getMyReports,
  getReport,
  getReports,
  updateReport,
  updateReportStatus,
} from '../controllers/reportController.js';
import upload from '../middleware/upload.js';
import { deleteReportImage, getLocalReportImage, uploadReportImages } from '../controllers/uploadController.js';
import { uploadRateLimit } from '../middleware/rateLimit.js';

const router = Router();

router.get('/', optionalAuthenticate, validate({ query: reportListSchema }), getReports);
router.post('/', optionalAuthenticate, validate({ body: reportCreateSchema }), createReport);
router.get('/mine', authenticate, validate({ query: reportListSchema }), getMyReports);
router.get(
  '/images/:imageId',
  optionalAuthenticate,
  validate({ params: localImageParamsSchema }),
  getLocalReportImage,
);
router.post(
  '/:id/images',
  authenticate,
  validate({ params: objectIdSchema }),
  uploadRateLimit,
  upload.array('images', 5),
  uploadReportImages,
);
router.delete(
  '/:id/images/:imageId',
  authenticate,
  validate({ params: reportImageParamsSchema }),
  deleteReportImage,
);
router.get('/:id', optionalAuthenticate, validate({ params: objectIdSchema }), getReport);
router.patch(
  '/:id',
  authenticate,
  validate({ params: objectIdSchema, body: reportUpdateSchema }),
  updateReport,
);
router.delete('/:id', authenticate, validate({ params: objectIdSchema }), deleteReport);
router.patch(
  '/:id/status',
  authenticate,
  requireRoles('admin'),
  validate({ params: objectIdSchema, body: reportStatusSchema }),
  updateReportStatus,
);

export default router;
