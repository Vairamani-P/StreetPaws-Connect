import { Router } from 'express';
import { authenticate, requireRoles } from '../middleware/authMiddleware.js';
import validate from '../middleware/validate.js';
import {
  adminUserListSchema,
  adminUserStatusSchema,
  assignmentSchema,
  auditListSchema,
} from '../validation/userSchemas.js';
import { objectIdSchema, reportListSchema } from '../validation/reportSchemas.js';
import { assignReport, unassignReport } from '../controllers/assignmentController.js';
import { listAvailableVolunteers } from '../controllers/volunteerController.js';
import {
  getDashboardSummary,
  listAdminAuditEvents,
  listAdminUsers,
  updateAdminUser,
} from '../controllers/adminController.js';

const router = Router();

router.use(authenticate, requireRoles('admin'));
router.get('/summary', getDashboardSummary);
router.get('/users', validate({ query: adminUserListSchema }), listAdminUsers);
router.patch(
  '/users/:id/status',
  validate({ params: objectIdSchema, body: adminUserStatusSchema }),
  updateAdminUser,
);
router.get('/audit', validate({ query: auditListSchema }), listAdminAuditEvents);
router.get(
  '/volunteers/available',
  validate({ query: reportListSchema }),
  listAvailableVolunteers,
);
router.post(
  '/reports/:id/assignment',
  validate({ params: objectIdSchema, body: assignmentSchema }),
  assignReport,
);
router.delete(
  '/reports/:id/assignment',
  validate({ params: objectIdSchema }),
  unassignReport,
);

export default router;
