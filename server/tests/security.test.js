import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import express from 'express';
import { getClientOrigin, parseAllowedOrigins } from '../config/cors.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { createSecurityDirectives } from '../middleware/securityMiddleware.js';

let server;
let baseUrl;

before(async () => {
  const app = express();
  app.use(createRateLimiter({ limit: 1, windowMs: 60_000, scope: 'test' }));
  app.get('/', (_request, response) => response.json({ success: true }));
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test('CORS allowlist accepts only configured origins and HTTPS in production', () => {
  assert.deepEqual(
    [...parseAllowedOrigins('https://app.example.com,https://admin.example.com', 'production')],
    ['https://app.example.com', 'https://admin.example.com'],
  );
  assert.throws(() => parseAllowedOrigins('http://app.example.com', 'production'));
  assert.throws(() => parseAllowedOrigins('https://app.example.com/path', 'production'));
  assert.throws(() => parseAllowedOrigins(undefined, 'production'));
  assert.equal(
    getClientOrigin('https://app.example.com,https://admin.example.com', 'production'),
    'https://app.example.com',
  );
});

test('CSP only upgrades insecure requests in production', () => {
  assert.equal(createSecurityDirectives('development').upgradeInsecureRequests, undefined);
  assert.deepEqual(createSecurityDirectives('production').upgradeInsecureRequests, []);
});

test('rate limit responses use the standard API error shape', async () => {
  const firstResponse = await fetch(baseUrl);
  const limitedResponse = await fetch(baseUrl);
  const body = await limitedResponse.json();

  assert.equal(firstResponse.status, 200);
  assert.equal(limitedResponse.status, 429);
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'RATE_LIMITED');
});
