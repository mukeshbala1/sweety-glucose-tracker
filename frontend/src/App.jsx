import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SelectedDateProvider } from './context/SelectedDateContext';
import { ProtectedRoute, PublicOnlyRoute } from './components/auth/RouteGuards';
import { SweetyLoader } from './components/common/SweetyLoader';
import { LandingPage } from './pages/LandingPage';
import { routeLoaders } from './lib/prefetch';

const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((mod) => ({ default: mod.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((mod) => ({ default: mod.RegisterPage })),
);
const OverviewPage = lazy(() =>
  routeLoaders['/dashboard']().then((mod) => ({ default: mod.OverviewPage })),
);
const ReadingsPage = lazy(() =>
  routeLoaders['/readings']().then((mod) => ({ default: mod.ReadingsPage })),
);
const ReportsPage = lazy(() =>
  routeLoaders['/reports']().then((mod) => ({ default: mod.ReportsPage })),
);
const SettingsPage = lazy(() =>
  routeLoaders['/settings']().then((mod) => ({ default: mod.SettingsPage })),
);

export function AppRoutes() {
  return (
    <Suspense fallback={<SweetyLoader label="Loading page…" />}>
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
