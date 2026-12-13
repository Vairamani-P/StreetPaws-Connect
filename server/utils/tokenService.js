import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import AppError from './AppError.js';

const ACCESS_COOKIE = 'streetpaws_access';
const REFRESH_COOKIE = 'streetpaws_refresh';
const CSRF_COOKIE = 'streetpaws_csrf';
const ACCESS_TTL = process.env.JWT_ACCESS_EXPIRES || '15m';
const REFRESH_TTL = process.env.JWT_REFRESH_EXPIRES || '7d';

function durationMilliseconds(value) {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value * 1000;
  const match = /^(\d+(?:\.\d+)?)\s*(milliseconds?|msecs?|ms|seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)?$/i
    .exec(String(value).trim());
  if (!match) {
    throw new AppError('JWT_REFRESH_EXPIRES is not a valid token duration', 503, 'AUTH_NOT_CONFIGURED');
  }
  const units = {
    ms: 1,
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
    w: 7 * 24 * 60 * 60 * 1000,
    y: 365 * 24 * 60 * 60 * 1000,
  };
  const unitText = match[2]?.toLowerCase();
  const unit = !unitText
    ? null
    : unitText.startsWith('ms') || unitText.startsWith('milli')
      ? 'ms'
      : unitText.startsWith('s')
        ? 's'
        : unitText.startsWith('m')
          ? 'm'
          : unitText.startsWith('h')
            ? 'h'
            : unitText.startsWith('d')
              ? 'd'
              : unitText.startsWith('w')
                ? 'w'
                : 'y';
  const milliseconds = Number(match[1]) * (unit ? units[unit] : 1);
  if (!Number.isFinite(milliseconds) || milliseconds <= 0) {
    throw new AppError('JWT_REFRESH_EXPIRES is not a valid token duration', 503, 'AUTH_NOT_CONFIGURED');
  }
  return milliseconds;
}

export function refreshTokenDurationMs(value = REFRESH_TTL) {
  return durationMilliseconds(value);
}

function getSecret(name) {
  const secret = process.env[name];
  const otherName = name === 'JWT_ACCESS_SECRET' ? 'JWT_REFRESH_SECRET' : 'JWT_ACCESS_SECRET';
  if (
    !secret ||
    secret.length < 32 ||
    secret.startsWith('replace-with-') ||
    (process.env[otherName] && secret === process.env[otherName])
  ) {
    throw new AppError(`${name} must be configured with at least 32 characters`, 503, 'AUTH_NOT_CONFIGURED');
  }
  return secret;
}

function cookieOptions(maxAge, path = '/api') {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path,
    maxAge,
  };
}

export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export function issueOneTimeToken() {
  return randomBytes(32).toString('base64url');
}

export function verifyOneTimeToken(rawToken, storedHash) {
  if (!rawToken || !storedHash) return false;
  const candidate = Buffer.from(hashToken(rawToken), 'hex');
  const expected = Buffer.from(storedHash, 'hex');
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

export function createAccessToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, type: 'access' },
    getSecret('JWT_ACCESS_SECRET'),
    { expiresIn: ACCESS_TTL, issuer: 'streetpaws-connect', audience: 'streetpaws-client' },
  );
}

export function createRefreshToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, type: 'refresh' },
    getSecret('JWT_REFRESH_SECRET'),
    {
      expiresIn: REFRESH_TTL,
      issuer: 'streetpaws-connect',
      audience: 'streetpaws-client',
      jwtid: randomBytes(16).toString('hex'),
    },
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, getSecret('JWT_ACCESS_SECRET'), {
    issuer: 'streetpaws-connect',
    audience: 'streetpaws-client',
  });
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, getSecret('JWT_REFRESH_SECRET'), {
    issuer: 'streetpaws-connect',
    audience: 'streetpaws-client',
  });
}

export function refreshExpirationDate() {
  return new Date(Date.now() + refreshTokenDurationMs());
}

export function setAuthCookies(
  response,
  accessToken,
  refreshToken,
  csrfToken,
  refreshMaxAgeMs = refreshTokenDurationMs(),
) {
  response.cookie(ACCESS_COOKIE, accessToken, cookieOptions(15 * 60 * 1000));
  response.cookie(REFRESH_COOKIE, refreshToken, cookieOptions(refreshMaxAgeMs, '/api/v1/auth'));
  response.cookie(CSRF_COOKIE, csrfToken, {
    ...cookieOptions(refreshMaxAgeMs),
    httpOnly: false,
  });
}

export function clearAuthCookies(response) {
  response.clearCookie(ACCESS_COOKIE, cookieOptions(0));
  response.clearCookie(REFRESH_COOKIE, cookieOptions(0, '/api/v1/auth'));
  response.clearCookie(CSRF_COOKIE, { ...cookieOptions(0), httpOnly: false });
}

export function getAccessCookieName() {
  return ACCESS_COOKIE;
}

export function getRefreshCookieName() {
  return REFRESH_COOKIE;
}

export function getCsrfCookieName() {
  return CSRF_COOKIE;
}
