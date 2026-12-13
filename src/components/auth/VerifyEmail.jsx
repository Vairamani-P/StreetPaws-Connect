import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../../lib/api.js';
import Loading from '../common/Loading.jsx';
import AuthPanel from './AuthPanel.jsx';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    async function verify() {
      if (!token) {
        setMessage('This verification link is incomplete.');
        setStatus('error');
        return;
      }
      try {
        const response = await api.post('/auth/verify-email', { token });
        if (active) {
          setMessage(response.data.message || 'Your email is verified.');
          setStatus('success');
        }
      } catch (error) {
        if (active) {
          setMessage(error.response?.data?.error?.message || 'This link may be expired or invalid.');
          setStatus('error');
        }
      }
    }
    verify();
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <AuthPanel
      eyebrow="Email verification"
      title={status === 'success' ? 'You’re all set.' : 'Confirming your email.'}
      description="Email verification helps protect accounts and rescue reports."
      footer={status !== 'loading' && <Link to="/login">Continue to sign in</Link>}
    >
      {status === 'loading' ? (
        <Loading label="Verifying your email" />
      ) : (
        <div className={status === 'success' ? 'success-panel' : 'feedback-panel'} role="status">
          <h2>{status === 'success' ? 'Email verified' : 'Verification not complete'}</h2>
          <p>{message}</p>
        </div>
      )}
    </AuthPanel>
  );
}
