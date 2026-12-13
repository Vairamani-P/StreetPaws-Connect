import { rateLimit } from 'express-rate-limit';
import logger from '../config/logger.js';

export function createRateLimiter({ limit, windowMs, scope }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler(_request, response) {
      logger.warn({ event: 'rate_limit_exceeded', scope });
      response.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many requests. Please try again later.',
        },
      });
    },
  });
}

export const apiRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  scope: 'api',
});

export const authRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  scope: 'authentication',
});

export const uploadRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  scope: 'report_upload',
});
