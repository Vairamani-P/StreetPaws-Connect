import AppError from '../utils/AppError.js';
import {
  getAccessCookieName,
  verifyAccessToken,
} from '../utils/tokenService.js';
import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';

export const authenticate = asyncHandler(async (request, _response, next) => {
  const authorization = request.get('authorization');
  const bearerToken = authorization?.startsWith('Bearer ')
    ? authorization.slice(7)
    : null;
  const token = request.cookies[getAccessCookieName()] || bearerToken;

  if (!token) {
    throw new AppError('Authentication is required', 401, 'UNAUTHENTICATED');
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (error) {
    if (!['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) {
      throw error;
    }
    throw new AppError('Authentication token is invalid or expired', 401, 'INVALID_TOKEN');
  }

  if (payload.type !== 'access' || !payload.sub) {
    throw new AppError('Authentication token is invalid', 401, 'INVALID_TOKEN');
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) {
    throw new AppError('Account is unavailable', 401, 'ACCOUNT_UNAVAILABLE');
  }

  request.user = user;
  next();
});

export const optionalAuthenticate = asyncHandler(async (request, _response, next) => {
  const authorization = request.get('authorization');
  const bearerToken = authorization?.startsWith('Bearer ')
    ? authorization.slice(7)
    : null;
  const token = request.cookies[getAccessCookieName()] || bearerToken;

  if (!token) {
    next();
    return;
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (error) {
    if (!['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) {
      throw error;
    }
    throw new AppError('Authentication token is invalid or expired', 401, 'INVALID_TOKEN');
  }

  if (payload.type !== 'access' || !payload.sub) {
    throw new AppError('Authentication token is invalid', 401, 'INVALID_TOKEN');
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) {
    throw new AppError('Account is unavailable', 401, 'ACCOUNT_UNAVAILABLE');
  }

  request.user = user;
  next();
});

export function requireRoles(...roles) {
  return (request, _response, next) => {
    if (!request.user || !roles.includes(request.user.role)) {
      next(new AppError('You are not allowed to perform this action', 403, 'FORBIDDEN'));
      return;
    }
    next();
  };
}
