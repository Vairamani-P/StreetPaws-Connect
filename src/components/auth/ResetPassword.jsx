import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { z } from 'zod';
import api from '../../lib/api.js';
import AuthPanel from './AuthPanel.jsx';
import FormField from './FormField.jsx';

const schema = z.object({
  password: z.string().min(8, 'Password must have at least 8 characters').max(128),
  confirmPassword: z.string(),
}).refine((value) => value.password === value.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  async function onSubmit(values) {
    setFormError('');
    try {
      await api.post('/auth/reset-password', { token, password: values.password });
      navigate('/login', { replace: true, state: { message: 'Password updated. Sign in with your new password.' } });
    } catch (error) {
      setFormError(error.response?.data?.error?.message || 'We could not reset your password.');
    }
  }

  return (
    <AuthPanel
      eyebrow="Account recovery"
      title="Choose a new password."
      description="Use a strong password that you do not use on other sites."
      footer={<>Need a new reset link? <Link to="/forgot-password">Request one</Link></>}
    >
      <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="form-heading"><h2>Set a new password</h2></div>
        {!token && <p className="form-alert" role="alert">This reset link is incomplete. Request a new one.</p>}
        {formError && <p className="form-alert" role="alert">{formError}</p>}
        <FormField
          id="password"
          label="New password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          error={errors.password?.message}
          {...register('password')}
        />
        <FormField
          id="confirmPassword"
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          placeholder="Enter it again"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <button className="button button-primary button-wide" type="submit" disabled={isSubmitting || !token}>
          {isSubmitting ? 'Updating…' : 'Update password'}
        </button>
      </form>
    </AuthPanel>
  );
}
