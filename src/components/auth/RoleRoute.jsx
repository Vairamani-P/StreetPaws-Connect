import { Navigate, Outlet } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';
import Loading from '../common/Loading.jsx';

export default function RoleRoute({ roles }) {
  const { user, status } = useAuth();
  if (status === 'loading') return <Loading label="Checking your access" />;
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to="/forbidden" replace />;
  return <Outlet />;
}
