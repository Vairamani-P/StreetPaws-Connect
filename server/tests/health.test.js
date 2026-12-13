import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import app from '../app.js';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test('health endpoint returns service status', async () => {
  const response = await fetch(`${baseUrl}/api/v1/health`);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.status, 'ok');
  assert.equal(body.service, 'streetpaws-api');
  assert.ok(body.timestamp);
  assert.ok(response.headers.get('x-request-id'));
  assert.match(response.headers.get('content-security-policy'), /default-src 'self'/);
});

test('CORS allows the configured client and rejects unknown origins', async () => {
  const allowed = await fetch(`${baseUrl}/api/v1/health`, {
    headers: { origin: 'http://localhost:5173' },
  });
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:5173');

  const rejected = await fetch(`${baseUrl}/api/v1/health`, {
    headers: { origin: 'https://untrusted.example' },
  });
  const body = await rejected.json();
  assert.equal(rejected.status, 403);
  assert.equal(body.error.code, 'CORS_ORIGIN_DENIED');
});

test('unknown endpoint returns a structured 404 response', async () => {
  const response = await fetch(`${baseUrl}/api/not-a-route`);
  const body = await response.json();

  assert.equal(response.status, 404);
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'NOT_FOUND');
});
