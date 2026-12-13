import helmet from 'helmet';

export function createSecurityDirectives(nodeEnvironment = process.env.NODE_ENV) {
  const directives = {
    defaultSrc: ["'self'"],
    baseUri: ["'self'"],
    connectSrc: ["'self'", 'https://*.tile.openstreetmap.org'],
    fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
    formAction: ["'self'"],
    frameAncestors: ["'none'"],
    imgSrc: [
      "'self'",
      'data:',
      'blob:',
      'https://*.tile.openstreetmap.org',
      'https://res.cloudinary.com',
    ],
    objectSrc: ["'none'"],
    scriptSrc: ["'self'"],
    styleSrc: [
      "'self'",
      "'unsafe-inline'",
      'https://fonts.googleapis.com',
    ],
  };
  if (nodeEnvironment === 'production') directives.upgradeInsecureRequests = [];
  return directives;
}

export default function securityMiddleware(nodeEnvironment = process.env.NODE_ENV) {
  return helmet({
    contentSecurityPolicy: {
      directives: createSecurityDirectives(nodeEnvironment),
    },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  });
}
