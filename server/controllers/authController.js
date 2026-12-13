import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import User from '../models/User.js';
import RefreshToken from '../models/RefreshToken.js';
import {
  createAccessToken,
  createRefreshToken,
  hashToken,
  issueOneTimeToken,
  setAuthCookies,
  clearAuthCookies,
  getRefreshCookieName,
  verifyOneTimeToken,
  verifyRefreshToken,
} from '../utils/tokenService.js';
import {
  assertEmailConfigured,
  sendPasswordResetEmail,
  sendVerificationEmail,
} from '../services/emailService.js';

const passwordCost = 12;

function csrfToken() {
  return randomBytes(32).toString('base64url');
}

function sendSession(response, user, csrf) {
  const accessToken = createAccessToken(user);
  const refreshToken = createRefreshToken(user);
  const refreshPayload = verifyRefreshToken(refreshToken);
  const refreshExpiresAt = new Date(refreshPayload.exp * 1000);
  const refreshMaxAgeMs = Math.max(0, refreshExpiresAt.getTime() - Date.now());
  const refreshRecord = new RefreshToken({
    user: user._id,
    tokenHash: hashToken(refreshToken),
    expiresAt: refreshExpiresAt,
  });

  return refreshRecord.save().then(() => {
    setAuthCookies(response, accessToken, refreshToken, csrf, refreshMaxAgeMs);
    return response.json({ success: true, data: { user: user.toJSON(), csrfToken: csrf } });
  });
}

export const register = asyncHandler(async (request, response) => {
  assertEmailConfigured();
  const { name, email, password } = request.validatedBody;
  const existingUser = await User.exists({ email });
  if (existingUser) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_IN_USE');
  }

  const verificationToken = issueOneTimeToken();
  const user = new User({
    name,
    email,
    passwordHash: await bcrypt.hash(password, passwordCost),
    emailVerificationTokenHash: hashToken(verificationToken),
    emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });
  await user.save();

  try {
    await sendVerificationEmail(user.email, verificationToken);
  } catch (error) {
    await User.deleteOne({ _id: user._id });
    throw error;
  }

  response.status(201).json({
    success: true,
    message: 'Account created. Check your email to verify it before signing in.',
  });
});

export const login = asyncHandler(async (request, response) => {
  const { email, password } = request.validatedBody;
  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordMatches = user
    ? await bcrypt.compare(password, user.passwordHash)
    : await bcrypt.compare(password, '$2b$12$C6UzMDM.H6dfI/f/IKcEe.0DpK2QxU.S/0N4Xn2r5XxhON5qz0P6e');

  if (!user || !passwordMatches || !user.isActive) {
    throw new AppError('Email or password is incorrect', 401, 'INVALID_CREDENTIALS');
  }
  if (!user.isEmailVerified) {
    throw new AppError('Verify your email before signing in', 403, 'EMAIL_NOT_VERIFIED');
  }

  await sendSession(response, user, csrfToken());
});

export const refresh = asyncHandler(async (request, response) => {
  const token = request.cookies[getRefreshCookieName()];
  if (!token) {
    throw new AppError('Refresh token is required', 401, 'UNAUTHENTICATED');
  }

  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch (error) {
    if (!['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) {
      throw error;
    }
    clearAuthCookies(response);
    throw new AppError('Refresh token is invalid or expired', 401, 'INVALID_REFRESH_TOKEN');
  }

  if (payload.type !== 'refresh') {
    throw new AppError('Refresh token is invalid', 401, 'INVALID_REFRESH_TOKEN');
  }

  const oldRecord = await RefreshToken.findOne({
    tokenHash: hashToken(token),
    user: payload.sub,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });
  if (!oldRecord) {
    clearAuthCookies(response);
    throw new AppError('Refresh token has been revoked', 401, 'INVALID_REFRESH_TOKEN');
  }

  const revoked = await RefreshToken.updateOne(
    { _id: oldRecord._id, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
  if (revoked.modifiedCount !== 1) {
    clearAuthCookies(response);
    throw new AppError('Refresh token has already been used', 401, 'INVALID_REFRESH_TOKEN');
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive || !user.isEmailVerified) {
    clearAuthCookies(response);
    throw new AppError('Account is unavailable', 401, 'ACCOUNT_UNAVAILABLE');
  }

  await sendSession(response, user, csrfToken());
});

export const logout = asyncHandler(async (request, response) => {
  const token = request.cookies[getRefreshCookieName()];
  if (token) {
    await RefreshToken.updateOne(
      { tokenHash: hashToken(token), revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  }
  clearAuthCookies(response);
  response.json({ success: true, message: 'Signed out successfully' });
});

export const currentUser = asyncHandler(async (request, response) => {
  response.json({ success: true, data: { user: request.user.toJSON() } });
});

export const verifyEmail = asyncHandler(async (request, response) => {
  const { token } = request.validatedBody;
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpiresAt: { $gt: new Date() },
    isEmailVerified: false,
  }).select('+emailVerificationTokenHash +emailVerificationExpiresAt');

  if (!user || !verifyOneTimeToken(token, user.emailVerificationTokenHash)) {
    throw new AppError('Verification link is invalid or expired', 400, 'INVALID_VERIFICATION_TOKEN');
  }

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpiresAt = undefined;
  await user.save();
  response.json({ success: true, message: 'Email verified. You can now sign in.' });
});

export const forgotPassword = asyncHandler(async (request, response) => {
  assertEmailConfigured();
  const { email } = request.validatedBody;
  const user = await User.findOne({ email });

  if (user && user.isActive) {
    const token = issueOneTimeToken();
    user.passwordResetTokenHash = hashToken(token);
    user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();
    try {
      await sendPasswordResetEmail(user.email, token);
    } catch (error) {
      user.passwordResetTokenHash = undefined;
      user.passwordResetExpiresAt = undefined;
      await user.save();
      throw error;
    }
  }

  response.json({
    success: true,
    message: 'If an active account exists, password reset instructions have been sent.',
  });
});

export const resetPassword = asyncHandler(async (request, response) => {
  const { token, password } = request.validatedBody;
  const user = await User.findOne({
    passwordResetTokenHash: hashToken(token),
    passwordResetExpiresAt: { $gt: new Date() },
    isActive: true,
  }).select('+passwordResetTokenHash +passwordResetExpiresAt');

  if (!user || !verifyOneTimeToken(token, user.passwordResetTokenHash)) {
    throw new AppError('Password reset link is invalid or expired', 400, 'INVALID_RESET_TOKEN');
  }

  user.passwordHash = await bcrypt.hash(password, passwordCost);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpiresAt = undefined;
  await user.save();
  await RefreshToken.updateMany(
    { user: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );

  response.json({ success: true, message: 'Password updated. Please sign in again.' });
});

export const createCsrfToken = asyncHandler(async (_request, response) => {
  const token = csrfToken();
  response.cookie('streetpaws_csrf', token, {
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  response.json({ success: true, data: { csrfToken: token } });
});
