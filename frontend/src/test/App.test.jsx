import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider } from '../context/AuthContext';

function renderAt(route) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Phase 2B Authentication & Target Settings UI', () => {
  beforeEach(() => {
    document.cookie = 'sweety_csrf=test-csrf-token-value-0123456789abcdef; path=/';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('redirects unauthenticated users from /dashboard to /login and toggles password visibility', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({
          success: false,
          error: { code: 'AUTH_REQUIRED', message: 'Authentication is required.' },
        }),
      }),
    );

    renderAt('/dashboard');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Welcome back/i })).toBeInTheDocument();
    });

    const passwordInput = screen.getByLabelText(/^Password$/i);
    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: /Show password/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: /Hide password/i }));
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('validates login inline and signs in successfully', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockImplementation((url) => {
      if (url === '/api/auth/me') {
        return Promise.resolve({
          ok: false,
          status: 401,
          json: async () => ({ error: { code: 'AUTH_REQUIRED', message: 'Required' } }),
        });
      }
      if (url === '/api/auth/login') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            user: {
              id: 'user-1',
              name: 'Maya Demo',
              email: 'maya@example.com',
              targets: { fastingMin: 80, fastingMax: 130, postmealMin: 80, postmealMax: 180 },
            },
          }),
        });
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/login');

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Sign in/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Sign in/i }));
    expect(await screen.findByText(/Enter a valid email address/i)).toBeInTheDocument();
    expect(screen.getByText(/Password is required/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Email address/i), 'maya@example.com');
    await user.type(screen.getByLabelText(/^Password$/i), 'StrongPass#123');
    await user.click(screen.getByRole('button', { name: /Sign in/i }));

    expect(await screen.findByRole('heading', { name: /Hello, Maya Demo/i })).toBeInTheDocument();
  });

  it('validates registration password confirmation and creates an account', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockImplementation((url) => {
      if (url === '/api/auth/me') {
        return Promise.resolve({
          ok: false,
          status: 401,
          json: async () => ({ error: { code: 'AUTH_REQUIRED', message: 'Required' } }),
        });
      }
      if (url === '/api/auth/register') {
        return Promise.resolve({
          ok: true,
          status: 201,
          json: async () => ({
            success: true,
            user: {
              id: 'user-2',
              name: 'Aarav Rao',
              email: 'aarav@example.com',
              targets: { fastingMin: 80, fastingMax: 130, postmealMin: 80, postmealMax: 180 },
            },
          }),
        });
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/register');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Create your account/i })).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/Full name/i), 'Aarav Rao');
    await user.type(screen.getByLabelText(/Email address/i), 'aarav@example.com');
    await user.type(screen.getByLabelText(/^Password$/i), 'StrongPass#123');
    await user.type(screen.getByLabelText(/^Confirm password$/i), 'DifferentPass#123');
    await user.click(screen.getByRole('button', { name: /Create account/i }));

    expect(await screen.findByText(/Passwords do not match/i)).toBeInTheDocument();

    const confirmInput = screen.getByLabelText(/^Confirm password$/i);
    await user.clear(confirmInput);
    await user.type(confirmInput, 'StrongPass#123');
    await user.click(screen.getByRole('button', { name: /Create account/i }));

    expect(await screen.findByRole('heading', { name: /Hello, Aarav Rao/i })).toBeInTheDocument();
  });

  it('validates target ranges and sends X-CSRF-Token when updating personal targets', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockImplementation((url, options) => {
      if (url === '/api/auth/me') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            user: {
              id: 'user-3',
              name: 'Maya Demo',
              email: 'maya@example.com',
              targets: { fastingMin: 80, fastingMax: 130, postmealMin: 80, postmealMax: 180 },
            },
          }),
        });
      }
      if (url === '/api/users/targets' && options?.method === 'PATCH') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            user: {
              id: 'user-3',
              name: 'Maya Demo',
              email: 'maya@example.com',
              targets: { fastingMin: 75, fastingMax: 125, postmealMin: 85, postmealMax: 170 },
            },
          }),
        });
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/dashboard');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Personal Target Ranges/i })).toBeInTheDocument();
    });

    const fastingMin = document.getElementById('fasting-min');
    const fastingMax = document.getElementById('fasting-max');
    const postmealMin = document.getElementById('postmeal-min');
    const postmealMax = document.getElementById('postmeal-max');

    // Invalid: min >= max
    await user.clear(fastingMin);
    await user.type(fastingMin, '140');
    await user.click(screen.getByRole('button', { name: /Save target settings/i }));
    expect(await screen.findByText(/Maximum must be greater than minimum/i)).toBeInTheDocument();

    // Valid update
    await user.clear(fastingMin);
    await user.type(fastingMin, '75');
    await user.clear(fastingMax);
    await user.type(fastingMax, '125');
    await user.clear(postmealMin);
    await user.type(postmealMin, '85');
    await user.clear(postmealMax);
    await user.type(postmealMax, '170');
    await user.click(screen.getByRole('button', { name: /Save target settings/i }));

    expect(await screen.findByText(/Personal tracking targets saved/i)).toBeInTheDocument();

    const patchCall = fetchMock.mock.calls.find(([url]) => url === '/api/users/targets');
    expect(patchCall[1].credentials).toBe('include');
    expect(patchCall[1].headers['X-CSRF-Token']).toBe('test-csrf-token-value-0123456789abcdef');
  });
});
