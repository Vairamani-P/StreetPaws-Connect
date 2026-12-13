import { Router } from 'express';
import { authenticate, requireRoles } from '../middleware/authMiddleware.js';
import validate from '../middleware/validate.js';
import { reportListSchema, objectIdSchema, reportStatusSchema } from '../validation/reportSchemas.js';
import { volunteerProfileSchema } from '../validation/userSchemas.js';
import { updateReportStatus } from '../controllers/reportController.js';
import {
  ensureAssignedVolunteer,
  ensureVolunteerAccount,
  listAssignedReports,
  updateVolunteerProfile,
} from '../controllers/volunteerController.js';

const router = Router();

router.use(authenticate);
router.patch(
  '/me/profile',
  requireRoles('volunteer'),
  validate({ body: volunteerProfileSchema }),
  updateVolunteerProfile,
);
router.get(
  '/me/reports',
  requireRoles('volunteer'),
  validate({ query: reportListSchema }),
  listAssignedReports,
);
router.patch(
  '/reports/:id/status',
  ensureVolunteerAccount,
  validate({ params: objectIdSchema, body: reportStatusSchema }),
  ensureAssignedVolunteer,
  updateReportStatus,
);

export default router;
