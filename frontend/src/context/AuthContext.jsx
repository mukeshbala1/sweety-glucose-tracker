import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, setUnauthorizedListener, usersApi } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionNotice, setSessionNotice] = useState(null);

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
    const controller = new AbortController();

    async function restoreSession() {
      try {
        const res = await authApi.me(controller.signal);
        setUser(res.user || null);
      } catch (error) {
        if (error?.name === 'AbortError') return;
        setUser(null);
        if (error?.code === 'AUTH_TOKEN_EXPIRED') {
          setSessionNotice('Your session expired. Please sign in again.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    restoreSession();
    return () => controller.abort();
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const res = await authApi.login({ email, password });
    setUser(res.user);
    setSessionNotice(null);
    return res.user;
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    const res = await authApi.register({ name, email, password });
    setUser(res.user);
    setSessionNotice(null);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      setSessionNotice(null);
    }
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
      sessionNotice,
      clearSessionNotice,
      login,
      register,
      logout,
      updateTargets,
    }),
    [user, isLoading, sessionNotice, clearSessionNotice, login, register, logout, updateTargets],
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
