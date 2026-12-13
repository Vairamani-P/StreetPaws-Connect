import assert from 'node:assert/strict';
import { test } from 'node:test';
import AppError from '../utils/AppError.js';
import { assertReportTransition } from '../services/workflowService.js';
import { buildAssignedReportFilter } from '../controllers/volunteerController.js';

test('admin can verify and assign a new report through valid transitions', () => {
  assert.doesNotThrow(() =>
    assertReportTransition({ currentStatus: 'new', nextStatus: 'verified', role: 'admin' }),
  );
  assert.doesNotThrow(() =>
    assertReportTransition({ currentStatus: 'verified', nextStatus: 'assigned', role: 'admin' }),
  );
});

test('volunteer can start and resolve assigned work only', () => {
  assert.doesNotThrow(() =>
    assertReportTransition({ currentStatus: 'assigned', nextStatus: 'in_progress', role: 'volunteer' }),
  );
  assert.doesNotThrow(() =>
    assertReportTransition({ currentStatus: 'in_progress', nextStatus: 'resolved', role: 'volunteer' }),
  );
  assert.throws(
    () => assertReportTransition({ currentStatus: 'assigned', nextStatus: 'closed', role: 'volunteer' }),
    (error) => error instanceof AppError && error.statusCode === 409,
  );
});

test('closed reports cannot be reset to new', () => {
  assert.throws(
    () => assertReportTransition({ currentStatus: 'closed', nextStatus: 'new', role: 'admin' }),
    (error) => error.code === 'INVALID_STATUS_TRANSITION',
  );
});

test('volunteer report filters exclude rejected reports and reject direct rejected filters', () => {
  const volunteerId = 'volunteer-id';
  assert.deepEqual(buildAssignedReportFilter({}, volunteerId), {
    assignedVolunteer: volunteerId,
    status: { $ne: 'rejected' },
  });
  assert.deepEqual(buildAssignedReportFilter({ status: 'assigned' }, volunteerId), {
    assignedVolunteer: volunteerId,
    status: 'assigned',
  });
  assert.throws(
    () => buildAssignedReportFilter({ status: 'rejected' }, volunteerId),
    (error) => error instanceof AppError && error.statusCode === 403,
  );
});
