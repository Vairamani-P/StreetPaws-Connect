import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registerSchema } from '../validation/authSchemas.js';
import {
  objectIdSchema,
  reportCreateSchema,
  reportListSchema,
  reportStatusSchema,
} from '../validation/reportSchemas.js';
import {
  adminUserListSchema,
  adminUserStatusSchema,
  auditListSchema,
} from '../validation/userSchemas.js';

test('registration accepts valid public fields and rejects a short password', () => {
  const valid = registerSchema.parse({
    name: 'Rescue User',
    email: 'USER@Example.com',
    password: 'a-long-password',
  });
  assert.equal(valid.email, 'user@example.com');

  assert.throws(() =>
    registerSchema.parse({
      name: 'R',
      email: 'invalid',
      password: 'short',
    }),
  );
});

test('registration rejects privileged fields', () => {
  assert.throws(() =>
    registerSchema.parse({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'a-long-password',
      role: 'admin',
    }),
  );
});

test('report creation validates coordinates and fields', () => {
  const report = reportCreateSchema.parse({
    title: 'Dog beside railway',
    description: 'This dog appears injured and needs assistance.',
    category: 'injured',
    location: { coordinates: [77.5946, 12.9716] },
  });

  assert.equal(report.location.type, 'Point');
  assert.throws(() =>
    reportCreateSchema.parse({
      title: 'Dog',
      description: 'Too short',
      category: 'unknown',
      location: { coordinates: [181, 95] },
    }),
  );
});

test('ObjectId, status, and pagination schemas reject invalid values', () => {
  assert.throws(() => objectIdSchema.parse({ id: 'not-an-id' }));
  assert.throws(() => reportStatusSchema.parse({ status: 'deleted' }));
  assert.throws(() => reportListSchema.parse({ page: 0, limit: 101 }));
  assert.throws(() => reportListSchema.parse({ latitude: 12.9 }));
  assert.throws(() => reportListSchema.parse({ latitude: 12.9, longitude: 77.5 }));
});

test('admin filters validate pagination, roles, and audit event types', () => {
  assert.equal(adminUserListSchema.parse({ page: '2', role: 'volunteer' }).page, 2);
  assert.throws(() => adminUserListSchema.parse({ role: 'superuser' }));
  assert.throws(() => adminUserListSchema.parse({ isActive: 'yes' }));
  assert.equal(auditListSchema.parse({ action: 'user.updated' }).limit, 25);
  assert.throws(() => auditListSchema.parse({ action: 'secret.read' }));
});

test('admin user updates require a boolean active flag and allow only known roles', () => {
  assert.deepEqual(adminUserStatusSchema.parse({ isActive: false, role: 'user' }), {
    isActive: false,
    role: 'user',
  });
  assert.throws(() => adminUserStatusSchema.parse({ isActive: 'false' }));
  assert.throws(() => adminUserStatusSchema.parse({ isActive: true, role: 'owner' }));
});
