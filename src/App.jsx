import { QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout.jsx';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';
import RoleRoute from './components/auth/RoleRoute.jsx';
import ErrorState from './components/common/ErrorState.jsx';
import useAuth from './hooks/useAuth.js';
import queryClient from './lib/queryClient.js';

const Home = lazy(() => import('./components/Home.jsx'));
const ReportDog = lazy(() => import('./components/ReportDog.jsx'));
const ReportsList = lazy(() => import('./ReportsList.jsx'));
const ReportDetail = lazy(() => import('./pages/ReportDetail.jsx'));
const VolunteerDashboard = lazy(() => import('./pages/VolunteerDashboard.jsx'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard.jsx'));
const Login = lazy(() => import('./components/auth/Login.jsx'));
const Register = lazy(() => import('./components/auth/Register.jsx'));
const ForgotPassword = lazy(() => import('./components/auth/ForgotPassword.jsx'));
const ResetPassword = lazy(() => import('./components/auth/ResetPassword.jsx'));
const VerifyEmail = lazy(() => import('./components/auth/VerifyEmail.jsx'));
const NotFound = lazy(() => import('./components/common/NotFound.jsx'));

function AccountPage() {
  const { user } = useAuth();
  return (
    <section className="page-section narrow-section">
      <p className="eyebrow">Your account</p>
      <h1>Welcome, {user.name}</h1>
      <p>You are signed in as a {user.role}.</p>
      <Link className="button button-primary" to="/reports/mine">View your reports</Link>
    </section>
  );
}

function ForbiddenPage() {
  return (
    <ErrorState
      title="You don’t have access to this page"
      message="Sign in with an account that has the required role, or return to the home page."
    />
  );
}

function ApplicationRoutes() {
  const { status, sessionError, restoreSession } = useAuth();

  if (status === 'error') {
    return (
      <ErrorState
        title="Unable to connect"
        message={sessionError}
        onRetry={restoreSession}
      />
    );
  }

  return (
    <Suspense fallback={<div className="loading-page">Loading page…</div>}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Home />} />
          <Route path="reports" element={<ReportsList />} />
          <Route path="reports/:id" element={<ReportDetail />} />
          <Route path="report" element={<ReportDog />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="forgot-password" element={<ForgotPassword />} />
          <Route path="reset-password" element={<ResetPassword />} />
          <Route path="verify-email" element={<VerifyEmail />} />
          <Route path="forbidden" element={<ForbiddenPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="account" element={<AccountPage />} />
            <Route path="reports/mine" element={<ReportsList mine />} />
            <Route element={<RoleRoute roles={['volunteer']} />}>
              <Route path="volunteer" element={<VolunteerDashboard />} />
            </Route>
            <Route element={<RoleRoute roles={['admin']} />}>
              <Route path="admin" element={<AdminDashboard />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ApplicationRoutes />
    </QueryClientProvider>
  );
}
