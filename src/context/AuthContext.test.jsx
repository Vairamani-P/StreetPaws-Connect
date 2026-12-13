import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from './AuthContext.jsx';
import useAuth from '../hooks/useAuth.js';
import api, { initializeCsrf } from '../lib/api.js';

vi.mock('../lib/api.js', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
  initializeCsrf: vi.fn(),
}));

function SessionProbe() {
  const { user, status, login, logout } = useAuth();
  return (
    <div>
      <span>{status}</span>
      <span>{user?.name || 'signed out'}</span>
      <button onClick={() => login({ email: 'rescue@example.com', password: 'password' })}>Login</button>
      <button onClick={() => logout().catch(() => {})}>Logout</button>
    </div>
  );
}

describe('AuthProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    initializeCsrf.mockResolvedValue('csrf-token');
  });

  it('restores a signed-in user from the current-user endpoint', async () => {
    api.get.mockResolvedValue({
      data: { data: { user: { id: 'user-1', name: 'Rescue User', role: 'user' } } },
    });

    render(<AuthProvider><SessionProbe /></AuthProvider>);

    expect(await screen.findByText('Rescue User')).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith('/auth/me');
    expect(await screen.findByText('ready')).toBeInTheDocument();
  });

  it('treats an unauthenticated current-user response as a signed-out session', async () => {
    api.get.mockRejectedValue({ response: { status: 401 } });

    render(<AuthProvider><SessionProbe /></AuthProvider>);

    expect(await screen.findByText('signed out')).toBeInTheDocument();
    expect(await screen.findByText('ready')).toBeInTheDocument();
  });

  it('updates the session after login and clears it even when logout fails', async () => {
    api.get.mockRejectedValue({ response: { status: 401 } });
    api.post
      .mockResolvedValueOnce({
        data: { data: { user: { id: 'user-1', name: 'Rescue User', role: 'user' } } },
      })
      .mockRejectedValueOnce(new Error('Network disconnected'));

    render(<AuthProvider><SessionProbe /></AuthProvider>);

    fireEvent.click(await screen.findByRole('button', { name: 'Login' }));
    expect(await screen.findByText('Rescue User')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
    await waitFor(() => expect(screen.getByText('signed out')).toBeInTheDocument());
  });

  it('surfaces session restoration failures and retries on request', async () => {
    api.get
      .mockRejectedValueOnce(new Error('Connection unavailable'))
      .mockResolvedValueOnce({
        data: { data: { user: { id: 'user-2', name: 'Recovered User', role: 'user' } } },
      });

    function RetryProbe() {
      const { status, restoreSession } = useAuth();
      return (
        <div>
          <span>{status}</span>
          <button onClick={restoreSession}>Retry</button>
        </div>
      );
    }

    render(<AuthProvider><RetryProbe /></AuthProvider>);
    expect(await screen.findByText('error')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('ready')).toBeInTheDocument();
  });
});
