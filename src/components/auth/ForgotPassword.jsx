import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { z } from 'zod';
import api from '../../lib/api.js';
import AuthPanel from './AuthPanel.jsx';
import FormField from './FormField.jsx';

const schema = z.object({ email: z.email('Enter a valid email address') });

export default function ForgotPassword() {
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  async function onSubmit(values) {
    setFormError('');
    try {
      await api.post('/auth/forgot-password', values);
      setSent(true);
    } catch (error) {
      setFormError(error.response?.data?.error?.message || 'We could not submit that request.');
    }
  }

  return (
    <AuthPanel
      eyebrow="Account recovery"
      title="Let’s get you back in."
      description="We’ll send a reset link if there is an active account with that email address."
      footer={<>Remembered your password? <Link to="/login">Sign in</Link></>}
    >
      {sent ? (
        <div className="success-panel" role="status">
          <h2>Check your inbox</h2>
          <p>If that email belongs to an active account, password reset instructions are on the way.</p>
        </div>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="form-heading"><h2>Reset your password</h2></div>
          {formError && <p className="form-alert" role="alert">{formError}</p>}
          <FormField
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <button className="button button-primary button-wide" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      )}
    </AuthPanel>
  );
}
