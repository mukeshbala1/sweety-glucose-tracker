import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider } from '../context/AuthContext';
import { SelectedDateProvider } from '../context/SelectedDateContext';

const mockUser = {
  id: 'u-perf-1',
  name: 'Mukesh Demo',
  email: 'mukesh@example.com',
  targets: { fastingMin: 80, fastingMax: 130, postmealMin: 80, postmealMax: 180 },
};

function renderAt(route) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <SelectedDateProvider>
          <AppRoutes />
        </SelectedDateProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Auth performance, deduplication & honest logout', () => {
  beforeEach(() => {
    // Clear cookies between tests
    document.cookie = 'sweety_csrf=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('renders /login immediately when no session hint cookie is present', async () => {
    const fetchMock = vi.fn().mockReturnValue(new Promise(() => {}));
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/login');

    expect(await screen.findByRole('heading', { name: /Welcome back/i })).toBeInTheDocument();
    expect(screen.queryByText(/Restoring your session/i)).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/me', expect.any(Object));
  });

  it('prevents duplicate login submissions and skips redundant /api/auth/me after login', async () => {
    const user = userEvent.setup();
    let resolveLogin;
    const calls = [];

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url) => {
        calls.push(String(url));
        if (url === '/api/auth/me') {
          return Promise.resolve({
            ok: false,
            status: 401,
            json: async () => ({ error: { code: 'AUTH_REQUIRED', message: 'Required' } }),
          });
        }
        if (url === '/api/auth/login') {
          return new Promise((resolve) => {
            resolveLogin = resolve;
          });
        }
        if (String(url).startsWith('/api/reports/summary')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({
              success: true,
              report: {
                period: 'daily',
                periodStart: '2026-12-29',
                periodEnd: '2026-12-29',
                stats: { highest: null, lowest: null, average: null, count: 0 },
                inTargetCount: 0,
                bySlot: [],
                dailyAverages: [],
                readings: [],
              },
            }),
          });
        }
        throw new Error(`Unexpected fetch: ${url}`);
      }),
    );

    renderAt('/login');

    await user.type(await screen.findByLabelText(/Email address/i), 'mukesh@example.com');
    await user.type(screen.getByLabelText(/^Password$/i), 'StrongPass#123');

    const submitBtn = screen.getByRole('button', { name: /Sign in/i });
    await user.click(submitBtn);
    await user.click(submitBtn);

    expect(calls.filter((c) => c === '/api/auth/login')).toHaveLength(1);
    expect(screen.getByRole('button', { name: /Signing in/i })).toBeDisabled();

    await act(async () => {
      resolveLogin({
        ok: true,
        status: 200,
        json: async () => ({ success: true, user: mockUser }),
      });
    });

    expect(await screen.findByRole('heading', { name: /Glucose overview/i })).toBeInTheDocument();
    // Initial mount /api/auth/me only — never called again after login
    expect(calls.filter((c) => c === '/api/auth/me')).toHaveLength(1);
    // OverviewPage skips redundant /api/readings?date=... request
    expect(calls.filter((c) => c.startsWith('/api/readings?date='))).toHaveLength(0);
    expect(calls.filter((c) => c.startsWith('/api/reports/summary'))).toHaveLength(2);
  });

  it('shows a calm notice when sign-in takes longer than expected', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    let resolveLogin;

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url) => {
        if (url === '/api/auth/me') {
          return Promise.resolve({
            ok: false,
            status: 401,
            json: async () => ({ error: { code: 'AUTH_REQUIRED', message: 'Required' } }),
          });
        }
        if (url === '/api/auth/login') {
          return new Promise((resolve) => {
            resolveLogin = resolve;
          });
        }
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            report: {
              period: 'daily',
              stats: { highest: null, lowest: null, average: null, count: 0 },
              inTargetCount: 0,
              bySlot: [],
              dailyAverages: [],
              readings: [],
            },
          }),
        });
      }),
    );

    renderAt('/login');
    await user.type(await screen.findByLabelText(/Email address/i), 'mukesh@example.com');
    await user.type(screen.getByLabelText(/^Password$/i), 'StrongPass#123');
    await user.click(screen.getByRole('button', { name: /Sign in/i }));

    await act(async () => {
      vi.advanceTimersByTime(2600);
    });

    expect(screen.getByText(/taking longer than usual/i)).toBeInTheDocument();

    await act(async () => {
      resolveLogin({
        ok: true,
        status: 200,
        json: async () => ({ success: true, user: mockUser }),
      });
    });

    expect(await screen.findByRole('heading', { name: /Glucose overview/i })).toBeInTheDocument();
  });

  it('keeps user signed in and shows honest error when logout fails over network', async () => {
    document.cookie = 'sweety_csrf=valid-csrf-token-1234567890; path=/';
    const user = userEvent.setup();
    let shouldFailLogout = true;

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url) => {
        if (url === '/api/auth/me') {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({ success: true, user: mockUser }),
          });
        }
        if (url === '/api/auth/logout') {
          if (shouldFailLogout) {
            return Promise.reject(new TypeError('Failed to fetch'));
          }
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({ success: true, message: 'Signed out' }),
          });
        }
        if (String(url).startsWith('/api/reports/summary')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({
              success: true,
              report: {
                period: 'daily',
                periodStart: '2026-12-29',
                periodEnd: '2026-12-29',
                stats: { highest: null, lowest: null, average: null, count: 0 },
                inTargetCount: 0,
                bySlot: [],
                dailyAverages: [],
                readings: [],
              },
            }),
          });
        }
        throw new Error(`Unexpected fetch: ${url}`);
      }),
    );

    renderAt('/dashboard');
    expect(await screen.findByRole('heading', { name: /Glucose overview/i })).toBeInTheDocument();

    const logoutBtn = screen.getByRole('button', { name: /^Sign out$/i });
    await user.click(logoutBtn);

    expect(
      await screen.findByText(/Couldn't sign you out right now/i),
    ).toBeInTheDocument();
    // Still on dashboard — did NOT falsely log user out!
    expect(screen.getByRole('heading', { name: /Glucose overview/i })).toBeInTheDocument();

    // Retry logout after connection recovers
    shouldFailLogout = false;
    await user.click(screen.getByRole('button', { name: /^Sign out$/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Welcome back/i })).toBeInTheDocument();
    });
  });
});
