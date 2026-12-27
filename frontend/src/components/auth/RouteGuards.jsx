import { Navigate, useLocation } from 'react-router-dom';
import { Droplet } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

function FullScreenLoading() {
  return (
    <div
      className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 px-6 text-center"
      role="status"
      aria-live="polite"
    >
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-sweety-ruby text-white shadow-btn-primary">
        <Droplet className="h-6 w-6 fill-current" aria-hidden="true" />
      </span>
      <p className="text-sm font-medium text-berry-500">Checking your Sweety session&hellip;</p>
    </div>
  );
}

export function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <FullScreenLoading />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return children;
}

export function PublicOnlyRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <FullScreenLoading />;
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
