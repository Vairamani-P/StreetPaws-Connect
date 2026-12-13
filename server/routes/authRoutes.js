import { Router } from 'express';
import validate from '../middleware/validate.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { authRateLimit } from '../middleware/rateLimit.js';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '../validation/authSchemas.js';
import {
  createCsrfToken,
  currentUser,
  forgotPassword,
  login,
  logout,
  refresh,
  register,
  resetPassword,
  verifyEmail,
} from '../controllers/authController.js';

const router = Router();
router.get('/csrf', createCsrfToken);
router.post('/register', authRateLimit, validate({ body: registerSchema }), register);
router.post('/login', authRateLimit, validate({ body: loginSchema }), login);
router.post('/refresh', authRateLimit, refresh);
router.post('/logout', logout);
router.get('/me', authenticate, currentUser);
router.post('/verify-email', authRateLimit, validate({ body: verifyEmailSchema }), verifyEmail);
router.post('/forgot-password', authRateLimit, validate({ body: forgotPasswordSchema }), forgotPassword);
router.post('/reset-password', authRateLimit, validate({ body: resetPasswordSchema }), resetPassword);

export default router;
