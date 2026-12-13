import AppError from '../utils/AppError.js';

export function parseAllowedOrigins(value, nodeEnvironment = process.env.NODE_ENV) {
  const configuredOrigins = value?.split(/[,\s]+/).filter(Boolean);
  const origins = configuredOrigins?.length
    ? configuredOrigins
    : nodeEnvironment === 'production'
      ? []
      : ['http://localhost:5173'];

  if (!origins.length) {
    throw new Error('CLIENT_URL must contain at least one trusted origin in production');
  }

  return new Set(origins.map((origin) => {
    let parsed;
    try {
      parsed = new URL(origin);
    } catch {
      throw new Error('CLIENT_URL must contain only valid origins');
    }
    if (
      !['http:', 'https:'].includes(parsed.protocol) ||
      parsed.origin !== origin ||
      (nodeEnvironment === 'production' && parsed.protocol !== 'https:')
    ) {
      throw new Error('CLIENT_URL entries must be origins; production origins must use HTTPS');
    }
    return parsed.origin;
  }));
}

export function getClientOrigin(
  value = process.env.CLIENT_URL,
  nodeEnvironment = process.env.NODE_ENV,
) {
  return [...parseAllowedOrigins(value, nodeEnvironment)][0];
}

export function createCorsOptions(
  value = process.env.CLIENT_URL,
  nodeEnvironment = process.env.NODE_ENV,
) {
  const allowedOrigins = parseAllowedOrigins(value, nodeEnvironment);
  return {
    credentials: true,
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(new AppError('Origin is not allowed', 403, 'CORS_ORIGIN_DENIED'));
    },
  };
}
