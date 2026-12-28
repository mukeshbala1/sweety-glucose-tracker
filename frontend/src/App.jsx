import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SelectedDateProvider } from './context/SelectedDateContext';
import { ProtectedRoute, PublicOnlyRoute } from './components/auth/RouteGuards';
import { BrandMark } from './components/common/BrandMark';
import { LandingPage } from './pages/LandingPage';

const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((mod) => ({ default: mod.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((mod) => ({ default: mod.RegisterPage })),
);
const OverviewPage = lazy(() =>
  import('./pages/OverviewPage').then((mod) => ({ default: mod.OverviewPage })),
);
const ReadingsPage = lazy(() =>
  import('./pages/ReadingsPage').then((mod) => ({ default: mod.ReadingsPage })),
);
const ReportsPage = lazy(() =>
  import('./pages/ReportsPage').then((mod) => ({ default: mod.ReportsPage })),
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((mod) => ({ default: mod.SettingsPage })),
);

function RouteLoadingFallback() {
  return (
    <div
      className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 px-6 text-center"
      role="status"
      aria-live="polite"
    >
      <BrandMark size="lg" />
      <p className="text-sm font-medium text-berry-500">Loading Sweety&hellip;</p>
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnlyRoute>
              <RegisterPage />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <OverviewPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/readings"
          element={
            <ProtectedRoute>
              <ReadingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports"
          element={
            <ProtectedRoute>
              <ReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SelectedDateProvider>
          <AppRoutes />
        </SelectedDateProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
