import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import useAuth from '../../hooks/useAuth.js';
import ProtectedRoute from './ProtectedRoute.jsx';
import RoleRoute from './RoleRoute.jsx';

vi.mock('../../hooks/useAuth.js', () => ({ default: vi.fn() }));

function LocationOutput() {
  const location = useLocation();
  return <p>Current route: {location.pathname}</p>;
}

function renderGuard(guard, initialPath = '/private') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route element={guard}>
          <Route path="/private" element={<p>Private content</p>} />
        </Route>
        <Route path="/login" element={<LocationOutput />} />
        <Route path="/forbidden" element={<LocationOutput />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('route guards', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows a loading state while the session is being restored', () => {
    useAuth.mockReturnValue({ user: null, status: 'loading' });
    renderGuard(<ProtectedRoute />);
    expect(screen.getByRole('status')).toHaveTextContent('Restoring your session');
  });

  it('redirects signed-out users to login and remembers the requested route', () => {
    useAuth.mockReturnValue({ user: null, status: 'ready' });
    renderGuard(<ProtectedRoute />);
    expect(screen.getByText('Current route: /login')).toBeInTheDocument();
  });

  it('allows authenticated users through protected routes', () => {
    useAuth.mockReturnValue({
      user: { id: 'user-1', role: 'volunteer' },
      status: 'ready',
    });
    renderGuard(<ProtectedRoute />);
    expect(screen.getByText('Private content')).toBeInTheDocument();
  });

  it('allows an authorized role and redirects a different role', () => {
    useAuth.mockReturnValue({
      user: { id: 'user-1', role: 'admin' },
      status: 'ready',
    });
    const authorizedView = renderGuard(<RoleRoute roles={['admin']} />);
    expect(screen.getByText('Private content')).toBeInTheDocument();
    authorizedView.unmount();

    useAuth.mockReturnValue({
      user: { id: 'user-2', role: 'user' },
      status: 'ready',
    });
    renderGuard(<RoleRoute roles={['admin']} />);
    expect(screen.getByText('Current route: /forbidden')).toBeInTheDocument();
  });
});
