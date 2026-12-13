import { timingSafeEqual } from 'node:crypto';
import AppError from '../utils/AppError.js';
import { getAccessCookieName, getCsrfCookieName, getRefreshCookieName } from '../utils/tokenService.js';

const unsafeMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export default function requireCsrf(request, _response, next) {
  const isCookieAuthenticated =
    Boolean(request.cookies?.[getAccessCookieName()]) ||
    Boolean(request.cookies?.[getRefreshCookieName()]);

  if (!unsafeMethods.has(request.method) || !isCookieAuthenticated) {
    next();
    return;
  }

  const cookieToken = request.cookies[getCsrfCookieName()];
  const headerToken = request.get('x-csrf-token');
  if (!cookieToken || !headerToken) {
    next(new AppError('CSRF token is required', 403, 'CSRF_REQUIRED'));
    return;
  }

  const cookieBuffer = Buffer.from(cookieToken);
  const headerBuffer = Buffer.from(headerToken);
  if (
    cookieBuffer.length !== headerBuffer.length ||
    !timingSafeEqual(cookieBuffer, headerBuffer)
  ) {
    next(new AppError('CSRF token is invalid', 403, 'CSRF_INVALID'));
    return;
  }

  next();
}
