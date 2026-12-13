import { randomUUID } from 'node:crypto';
import logger from '../config/logger.js';

export default function requestLogger(request, response, next) {
  const requestId = randomUUID();
  const startedAt = performance.now();
  response.setHeader('X-Request-Id', requestId);
  response.once('finish', () => {
    logger.info({
      event: 'http_request',
      requestId,
      method: request.method,
      path: request.path,
      statusCode: response.statusCode,
      durationMs: Math.round(performance.now() - startedAt),
    });
  });
  next();
}
