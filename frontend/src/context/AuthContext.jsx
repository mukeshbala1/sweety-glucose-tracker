import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { authApi, readCookie, setUnauthorizedListener, usersApi } from '../lib/api';
import { prefetchRoute } from '../lib/prefetch';

const AuthContext = createContext(null);
const CSRF_COOKIE_NAME = 'sweety_csrf';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasSessionHint] = useState(() => Boolean(readCookie(CSRF_COOKIE_NAME)));
  const [sessionNotice, setSessionNotice] = useState(null);

  const restoreAttemptedRef = useRef(false);
  const isMountedRef = useRef(false);
  const logoutInFlightRef = useRef(null);
  const authInFlightRef = useRef(null);

  const clearSessionNotice = useCallback(() => setSessionNotice(null), []);

  useEffect(() => {
    setUnauthorizedListener((error) => {
      setUser(null);
      setSessionNotice(
        error?.code === 'AUTH_TOKEN_EXPIRED'
          ? 'Your session expired. Please sign in again.'
          : 'Please sign in to continue.',
      );
    });

    return () => setUnauthorizedListener(null);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;

    // Prevent duplicate /api/auth/me calls inside a single AuthProvider lifecycle
    // (including React StrictMode double-invocation in development).
    if (!restoreAttemptedRef.current) {
      restoreAttemptedRef.current = true;

      authApi
        .me()
        .then((res) => {
          if (!isMountedRef.current) return;
          const nextUser = res.user || null;
          setUser(nextUser);
          if (nextUser) {
            prefetchRoute('/dashboard');
          }
        })
        .catch((error) => {
          if (!isMountedRef.current) return;
          setUser(null);
          if (error?.code === 'AUTH_TOKEN_EXPIRED') {
            setSessionNotice('Your session expired. Please sign in again.');
          }
        })
        .finally(() => {
          if (isMountedRef.current) {
            setIsLoading(false);
          }
        });
    }

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const login = useCallback(async ({ email, password }) => {
    if (authInFlightRef.current) {
      return authInFlightRef.current;
    }
    const promise = authApi
      .login({ email, password })
      .then((res) => {
        setUser(res.user);
        setSessionNotice(null);
        setIsLoading(false);
        prefetchRoute('/dashboard');
        return res.user;
      })
      .finally(() => {
        authInFlightRef.current = null;
      });
    authInFlightRef.current = promise;
    return promise;
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    if (authInFlightRef.current) {
      return authInFlightRef.current;
    }
    const promise = authApi
      .register({ name, email, password })
      .then((res) => {
        setUser(res.user);
        setSessionNotice(null);
        setIsLoading(false);
        prefetchRoute('/dashboard');
        return res.user;
      })
      .finally(() => {
        authInFlightRef.current = null;
      });
    authInFlightRef.current = promise;
    return promise;
  }, []);

  const logout = useCallback(async () => {
    if (logoutInFlightRef.current) {
      return logoutInFlightRef.current;
    }
    const promise = authApi
      .logout()
      .then(() => {
        setUser(null);
        setSessionNotice(null);
      })
      .catch((error) => {
        // If server already invalidated the session (401), treat client as signed out.
        // For network/5xx/CSRF errors, preserve client state so we never falsely report logout.
        if (error?.status === 401) {
          setUser(null);
          setSessionNotice(null);
          return;
        }
        throw error;
      })
      .finally(() => {
        logoutInFlightRef.current = null;
      });
    logoutInFlightRef.current = promise;
    return promise;
  }, []);

  const updateTargets = useCallback(async (targets) => {
    const res = await usersApi.updateTargets(targets);
    setUser(res.user);
    return res;
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      hasSessionHint,
      sessionNotice,
      clearSessionNotice,
      login,
      register,
      logout,
      updateTargets,
    }),
    [
      user,
      isLoading,
      hasSessionHint,
      sessionNotice,
      clearSessionNotice,
      login,
      register,
      logout,
      updateTargets,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }
  return ctx;
}
