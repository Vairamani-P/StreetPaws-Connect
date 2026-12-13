import { Link, NavLink, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/', { replace: true });
  }

  return (
    <header className="site-header">
      <Link className="brand" to="/" aria-label="StreetPaws Connect home">
        <span className="brand-mark" aria-hidden="true">SP</span>
        <span>StreetPaws<span className="brand-light">Connect</span></span>
      </Link>
      <nav className="main-nav" aria-label="Main navigation">
        <NavLink to="/reports">Reports</NavLink>
        <NavLink to="/report">Report a dog</NavLink>
        {user?.role === 'volunteer' && <NavLink to="/volunteer">Volunteer</NavLink>}
        {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
      </nav>
      <div className="header-account">
        {user ? (
          <>
            <span className="header-user">{user.name}</span>
            <button type="button" className="button button-small button-secondary" onClick={handleLogout}>
              Sign out
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" className="header-login">Sign in</NavLink>
            <Link to="/register" className="button button-small button-primary">Join us</Link>
          </>
        )}
      </div>
    </header>
  );
}
