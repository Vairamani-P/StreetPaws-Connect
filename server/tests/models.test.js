import assert from 'node:assert/strict';
import { test } from 'node:test';
import mongoose from 'mongoose';
import {
  AuditEvent,
  User,
  Report,
  ReportStatusHistory,
  RefreshToken,
} from '../models/index.js';

test('user validation rejects an invalid role', async () => {
  const user = new User({
    name: 'Test User',
    email: 'Test@Example.com',
    passwordHash: 'hashed-password',
    role: 'owner',
  });

  assert.equal(user.email, 'test@example.com');
  await assert.rejects(
    user.validate(),
    (error) => error instanceof mongoose.Error.ValidationError && Boolean(error.errors.role),
  );
});

test('report validation accepts valid coordinates and rejects invalid coordinates', async () => {
  const validReport = new Report({
    title: 'Injured dog near school',
    description: 'A dog needs immediate rescue assistance.',
    category: 'injured',
    location: { type: 'Point', coordinates: [77.5946, 12.9716] },
  });

  await validReport.validate();

  const invalidReport = new Report({
    title: 'Injured dog',
    description: 'A dog needs rescue assistance.',
    category: 'injured',
    location: { type: 'Point', coordinates: [181, 95] },
  });

  await assert.rejects(
    invalidReport.validate(),
    (error) =>
      error instanceof mongoose.Error.ValidationError &&
      Boolean(error.errors['location.coordinates']),
  );
});

test('status history requires a report and status, and defaults system actor data', async () => {
  const history = new ReportStatusHistory({ newStatus: 'resolved' });
  await assert.rejects(
    history.validate(),
    (error) =>
      error instanceof mongoose.Error.ValidationError &&
      Boolean(error.errors.report),
  );

  const anonymousSubmission = new ReportStatusHistory({
    report: new mongoose.Types.ObjectId(),
    newStatus: 'new',
    actorType: 'system',
  });
  await anonymousSubmission.validate();
  assert.equal(anonymousSubmission.changedBy, null);
});

test('refresh token requires user, hash, and expiry', async () => {
  const token = new RefreshToken();
  await assert.rejects(
    token.validate(),
    (error) =>
      error instanceof mongoose.Error.ValidationError &&
      Boolean(error.errors.user) &&
      Boolean(error.errors.tokenHash) &&
      Boolean(error.errors.expiresAt),
  );
});

test('audit event validates its actor, action, and target', async () => {
  const validEvent = new AuditEvent({
    actor: new mongoose.Types.ObjectId(),
    action: 'user.updated',
    targetType: 'user',
    targetId: new mongoose.Types.ObjectId(),
    summary: 'Updated account status',
  });
  await validEvent.validate();

  const invalidEvent = new AuditEvent({
    actor: new mongoose.Types.ObjectId(),
    action: 'secret.read',
    targetType: 'user',
    targetId: new mongoose.Types.ObjectId(),
    summary: 'Unexpected event',
  });
  await assert.rejects(
    invalidEvent.validate(),
    (error) =>
      error instanceof mongoose.Error.ValidationError &&
      Boolean(error.errors.action),
  );
});
