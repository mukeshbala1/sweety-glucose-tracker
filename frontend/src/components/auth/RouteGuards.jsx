import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { SweetyLoader } from '../common/SweetyLoader';

export function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <SweetyLoader label="Checking your session…" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return children;
}

export function PublicOnlyRoute({ children }) {
  const { isAuthenticated, isLoading, hasSessionHint } = useAuth();

  // If a session cookie hint exists, wait for verification so signed-in users never see a login flash.
  // Otherwise render /login and /register immediately without blocking on /api/auth/me.
  if (isLoading && hasSessionHint) {
    return <SweetyLoader label="Restoring your session…" />;
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
