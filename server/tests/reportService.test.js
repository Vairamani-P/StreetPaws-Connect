import assert from 'node:assert/strict';
import { test } from 'node:test';
import AppError from '../utils/AppError.js';
import { serializeReport } from '../services/reportService.js';

const sampleReport = {
  _id: 'report-id',
  reporter: 'owner-id',
  title: 'Dog near park',
  address: 'Exact street address',
  isPublicLocation: true,
  location: { type: 'Point', coordinates: [77.5946, 12.9716] },
};

test('public report serialization hides reporter and exact address and rounds coordinates', () => {
  const result = serializeReport(sampleReport, null);

  assert.equal(result.reporter, undefined);
  assert.equal(result.address, undefined);
  assert.deepEqual(result.location.coordinates, [77.59, 12.97]);
});

test('private locations are not returned to public viewers', () => {
  const result = serializeReport({ ...sampleReport, isPublicLocation: false }, null);

  assert.equal(result.location, null);
});

test('report owner can see exact location and address', () => {
  const result = serializeReport(sampleReport, { id: 'owner-id', role: 'user' });

  assert.equal(result.address, 'Exact street address');
  assert.deepEqual(result.location.coordinates, [77.5946, 12.9716]);
});

test('public users cannot request rejected reports', async () => {
  const { listReports } = await import('../services/reportService.js');

  await assert.rejects(
    listReports(
      { page: 1, limit: 20, status: 'rejected' },
      null,
    ),
    (error) => error instanceof AppError && error.statusCode === 403,
  );
});
