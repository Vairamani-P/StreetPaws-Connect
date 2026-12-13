import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { z } from 'zod';
import useAuth from '../../hooks/useAuth.js';
import AuthPanel from './AuthPanel.jsx';
import FormField from './FormField.jsx';

const schema = z.object({
  name: z.string().trim().min(2, 'Name must have at least 2 characters').max(80),
  email: z.email('Enter a valid email address'),
  password: z.string().min(8, 'Password must have at least 8 characters').max(128),
});

function getErrorMessage(error) {
  return error.response?.data?.error?.message || 'We could not create your account. Please try again.';
}

export default function Register() {
  const { register: createAccount } = useAuth();
  const [formError, setFormError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  async function onSubmit(values) {
    setFormError('');
    try {
      await createAccount(values);
      setSubmitted(true);
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  }

  return (
    <AuthPanel
      eyebrow="Join the community"
      title="A small action can help."
      description="Create an account to follow your reports and stay connected with local rescue work."
      footer={<>Already have an account? <Link to="/login">Sign in</Link></>}
    >
      {submitted ? (
        <div className="success-panel" role="status">
          <span className="success-icon" aria-hidden="true">✓</span>
          <h2>Check your inbox</h2>
          <p>Your account is created. Follow the verification link in your email, then sign in.</p>
          <Link className="button button-primary button-wide" to="/login">Go to sign in</Link>
        </div>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="form-heading">
            <h2>Create your account</h2>
            <p>It only takes a moment to get started.</p>
          </div>
          {formError && <p className="form-alert" role="alert">{formError}</p>}
          <FormField
            id="name"
            label="Full name"
            autoComplete="name"
            placeholder="Your name"
            error={errors.name?.message}
            {...register('name')}
          />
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
            autoComplete="new-password"
            placeholder="At least 8 characters"
            error={errors.password?.message}
            {...register('password')}
          />
          <button className="button button-primary button-wide" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account…' : 'Create account'}
          </button>
          <p className="form-legal">
            By continuing, you agree to use StreetPaws Connect responsibly and protect the privacy of reporters.
          </p>
        </form>
      )}
    </AuthPanel>
  );
}
