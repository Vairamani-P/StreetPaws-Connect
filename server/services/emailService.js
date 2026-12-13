
import { Resend } from 'resend';
import AppError from '../utils/AppError.js';
import { getClientOrigin } from '../config/cors.js';

function getResendClient() {
  if (!process.env.RESEND_API_KEY) {
    throw new AppError(
      'Email delivery is not configured',
      503,
      'EMAIL_NOT_CONFIGURED'
    );
  }

  return new Resend(process.env.RESEND_API_KEY);
}

export function assertEmailConfigured() {
  getResendClient();
}

async function sendAccountEmail({ to, subject, text }) {
  const resend = getResendClient();

  const { error } = await resend.emails.send({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    text,
  });

  if (error) {
    throw new AppError(
      'Unable to send email',
      502,
      'EMAIL_DELIVERY_FAILED'
    );
  }
}

export async function sendVerificationEmail(to, token) {
  const url = new URL('/verify-email', getClientOrigin());
  url.searchParams.set('token', token);

  await sendAccountEmail({
    to,
    subject: 'Verify your StreetPaws Connect email',
    text: `Use this link to verify your email. It expires in 24 hours: ${url}`,
  });
}

export async function sendPasswordResetEmail(to, token) {
  const url = new URL('/reset-password', getClientOrigin());
  url.searchParams.set('token', token);

  await sendAccountEmail({
    to,
    subject: 'Reset your StreetPaws Connect password',
    text: `Use this link to reset your password. It expires in 30 minutes: ${url}`,
  });
}

