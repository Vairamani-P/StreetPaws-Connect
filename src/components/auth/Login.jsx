import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useState } from 'react';
import useAuth from '../../hooks/useAuth.js';
import AuthPanel from './AuthPanel.jsx';
import FormField from './FormField.jsx';

const schema = z.object({
  email: z.email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});

function getErrorMessage(error) {
  return error.response?.data?.error?.message || 'We could not sign you in. Please try again.';
}

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [notice, setNotice] = useState(
    typeof location.state?.message === 'string' ? location.state.message : '',
  );
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  async function onSubmit(values) {
    setNotice('');
    setFormError('');
    try {
      await login(values);
      navigate(location.state?.from || '/', { replace: true });
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  }

  return (
    <AuthPanel
      eyebrow="Welcome back"
      title="Sign in to help."
      description="Keep up with the reports and rescue work that matter to your community."
      footer={<>New to StreetPaws? <Link to="/register">Create an account</Link></>}
    >
      <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="form-heading">
          <h2>Sign in</h2>
          <p>Use the email address linked to your account.</p>
        </div>
        {notice && <p className="inline-notice" role="status">{notice}</p>}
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
        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Your password"
          error={errors.password?.message}
          {...register('password')}
        />
        <div className="form-options">
          <Link to="/forgot-password">Forgot password?</Link>
        </div>
        <button className="button button-primary button-wide" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </AuthPanel>
  );
}
