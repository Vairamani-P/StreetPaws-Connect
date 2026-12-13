import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import app from '../app.js';
import {
  createAccessToken,
  hashToken,
  refreshTokenDurationMs,
  setAuthCookies,
  verifyAccessToken,
} from '../utils/tokenService.js';

let server;
let baseUrl;
const originalAccessSecret = process.env.JWT_ACCESS_SECRET;
const originalSmtp = {
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  user: process.env.SMTP_USER,
  password: process.env.SMTP_PASSWORD,
};

before(async () => {
  process.env.JWT_ACCESS_SECRET = 'test-access-secret-that-is-long-enough-to-use';
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  if (originalAccessSecret === undefined) {
    delete process.env.JWT_ACCESS_SECRET;
  } else {
    process.env.JWT_ACCESS_SECRET = originalAccessSecret;
  }
  for (const [key, value] of Object.entries({
    SMTP_HOST: originalSmtp.host,
    SMTP_PORT: originalSmtp.port,
    SMTP_USER: originalSmtp.user,
    SMTP_PASSWORD: originalSmtp.password,
  })) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

test('access tokens are signed and contain the user role', () => {
  const token = createAccessToken({ id: 'user-id', role: 'volunteer' });
  const payload = verifyAccessToken(token);

  assert.equal(payload.sub, 'user-id');
  assert.equal(payload.role, 'volunteer');
  assert.equal(payload.type, 'access');
});

test('access tokens reject example and shared production secrets', () => {
  const previousAccessSecret = process.env.JWT_ACCESS_SECRET;
  const previousRefreshSecret = process.env.JWT_REFRESH_SECRET;
  try {
    process.env.JWT_ACCESS_SECRET = 'replace-with-a-long-example-access-secret';
    process.env.JWT_REFRESH_SECRET = 'separate-long-enough-refresh-secret-value';
    assert.throws(() => createAccessToken({ id: 'user-id', role: 'user' }), {
      code: 'AUTH_NOT_CONFIGURED',
    });

    test('refresh cookie lifetime follows the configured refresh-token duration', () => {
      assert.equal(refreshTokenDurationMs('12h'), 12 * 60 * 60 * 1000);
      assert.equal(refreshTokenDurationMs('2 days'), 2 * 24 * 60 * 60 * 1000);
      assert.throws(() => refreshTokenDurationMs('invalid'), { code: 'AUTH_NOT_CONFIGURED' });

      const cookies = [];
      setAuthCookies(
        { cookie: (...args) => cookies.push(args) },
        'access-token',
        'refresh-token',
        'csrf-token',
        refreshTokenDurationMs('12h'),
      );
      assert.equal(cookies.find(([name]) => name === 'streetpaws_refresh')[2].maxAge, 12 * 60 * 60 * 1000);
      assert.equal(cookies.find(([name]) => name === 'streetpaws_csrf')[2].maxAge, 12 * 60 * 60 * 1000);
    });

    process.env.JWT_ACCESS_SECRET = 'same-long-secret-that-should-not-be-shared';
    process.env.JWT_REFRESH_SECRET = process.env.JWT_ACCESS_SECRET;
    assert.throws(() => createAccessToken({ id: 'user-id', role: 'user' }), {
      code: 'AUTH_NOT_CONFIGURED',
    });
  } finally {
    if (previousAccessSecret === undefined) delete process.env.JWT_ACCESS_SECRET;
    else process.env.JWT_ACCESS_SECRET = previousAccessSecret;
    if (previousRefreshSecret === undefined) delete process.env.JWT_REFRESH_SECRET;
    else process.env.JWT_REFRESH_SECRET = previousRefreshSecret;
  }
});

test('token hashes are deterministic and do not reveal the original token', () => {
  const digest = hashToken('private-refresh-token');

  assert.equal(digest, hashToken('private-refresh-token'));
  assert.notEqual(digest, 'private-refresh-token');
});

test('current-user route requires authentication', async () => {
  const response = await fetch(`${baseUrl}/api/v1/auth/me`);
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'UNAUTHENTICATED');
});

test('admin management routes require authentication', async () => {
  const response = await fetch(`${baseUrl}/api/v1/admin/users`);
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'UNAUTHENTICATED');
});

test('cookie-authenticated logout requires a CSRF header', async () => {
  const response = await fetch(`${baseUrl}/api/v1/auth/logout`, {
    method: 'POST',
    headers: {
      cookie: 'streetpaws_access=access-token; streetpaws_csrf=csrf-token',
      'content-type': 'application/json',
    },
    body: '{}',
  });
  const body = await response.json();

  assert.equal(response.status, 403);
  assert.equal(body.error.code, 'CSRF_REQUIRED');
});

test('registration fails explicitly when email delivery is not configured', async () => {
  delete process.env.SMTP_HOST;
  delete process.env.SMTP_PORT;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASSWORD;

  const response = await fetch(`${baseUrl}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      name: 'Test Rescuer',
      email: 'rescuer@example.com',
      password: 'a-long-password',
    }),
  });
  const body = await response.json();

  assert.equal(response.status, 503);
  assert.equal(body.error.code, 'EMAIL_NOT_CONFIGURED');
});
