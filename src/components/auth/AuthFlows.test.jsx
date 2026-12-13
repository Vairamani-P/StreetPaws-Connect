import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import useAuth from '../../hooks/useAuth.js';
import api from '../../lib/api.js';
import ForgotPassword from './ForgotPassword.jsx';
import Login from './Login.jsx';
import ResetPassword from './ResetPassword.jsx';

vi.mock('../../hooks/useAuth.js', () => ({ default: vi.fn() }));
vi.mock('../../lib/api.js', () => ({
  default: { post: vi.fn() },
}));

function LocationMessage() {
  const location = useLocation();
  return <p>{location.state?.message || location.pathname}</p>;
}

describe('authentication flows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuth.mockReturnValue({ login: vi.fn() });
  });

  it('shows the success message after following a password reset flow', () => {
    render(
      <MemoryRouter initialEntries={[{
        pathname: '/login',
        state: { message: 'Password updated. Sign in with your new password.' },
      }]}>
        <Routes><Route path="/login" element={<Login />} /></Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Password updated.');
  });

  it('submits forgot-password requests and displays generic confirmation', async () => {
    const user = userEvent.setup();
    api.post.mockResolvedValue({ data: { success: true } });
    render(
      <MemoryRouter>
        <ForgotPassword />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('Email'), 'rescuer@example.com');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(await screen.findByRole('status')).toHaveTextContent('If that email belongs to an active account');
    expect(api.post).toHaveBeenCalledWith('/auth/forgot-password', { email: 'rescuer@example.com' });
  });

  it('does not submit a reset with a missing token and validates matching passwords', async () => {
    const user = userEvent.setup();
    const missingTokenView = render(
      <MemoryRouter initialEntries={['/reset-password']}>
        <Routes><Route path="/reset-password" element={<ResetPassword />} /></Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('button', { name: 'Update password' })).toBeDisabled();
    expect(api.post).not.toHaveBeenCalled();
    missingTokenView.unmount();

    render(
      <MemoryRouter initialEntries={['/reset-password?token=valid-token']}>
        <Routes><Route path="/reset-password" element={<ResetPassword />} /></Routes>
      </MemoryRouter>,
    );
    const passwordFields = screen.getAllByLabelText(/password/i);
    await user.type(passwordFields[0], 'new-password-123');
    await user.type(passwordFields[1], 'different-password');
    await user.click(screen.getAllByRole('button', { name: 'Update password' }).at(-1));

    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('posts the reset token and password, then navigates with a confirmation', async () => {
    const user = userEvent.setup();
    api.post.mockResolvedValue({ data: { success: true } });
    render(
      <MemoryRouter initialEntries={['/reset-password?token=one-time-token']}>
        <Routes>
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/login" element={<LocationMessage />} />
        </Routes>
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('New password'), 'new-password-123');
    await user.type(screen.getByLabelText('Confirm new password'), 'new-password-123');
    await user.click(screen.getByRole('button', { name: 'Update password' }));

    expect(await screen.findByText('Password updated. Sign in with your new password.')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/auth/reset-password', {
      token: 'one-time-token',
      password: 'new-password-123',
    });
  });

  it('shows a visible error when a password reset request fails', async () => {
    const user = userEvent.setup();
    api.post.mockRejectedValue({
      response: { data: { error: { message: 'Reset link expired' } } },
    });
    render(
      <MemoryRouter initialEntries={['/reset-password?token=expired-token']}>
        <Routes><Route path="/reset-password" element={<ResetPassword />} /></Routes>
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('New password'), 'new-password-123');
    await user.type(screen.getByLabelText('Confirm new password'), 'new-password-123');
    await user.click(screen.getByRole('button', { name: 'Update password' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Reset link expired');
  });
});
