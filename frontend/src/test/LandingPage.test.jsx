import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider } from '../context/AuthContext';
import { SelectedDateProvider } from '../context/SelectedDateContext';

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

describe('Public Sweety food-inspired landing page & polished auth copy', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders the public homepage at / without authentication and toggles mobile menu', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ error: { code: 'AUTH_REQUIRED', message: 'Required' } }),
      }),
    );

    renderAt('/');

    expect(
      screen.getByRole('heading', { name: /Your glucose\.\s*Your journey\./i }),
    ).toBeInTheDocument();
    expect(
      screen.getByAltText(/golden croissant, fresh strawberries/i),
    ).toBeInTheDocument();

    const menuBtn = screen.getByRole('button', { name: /Open navigation menu/i });
    expect(menuBtn).toHaveAttribute('aria-expanded', 'false');
    await user.click(menuBtn);
    expect(screen.getByRole('button', { name: /Close navigation menu/i })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('shows Dashboard link in navbar when user is authenticated', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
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
      }),
    );

    renderAt('/');

    await waitFor(() => {
      expect(screen.getByRole('link', { name: /^Dashboard$/i })).toBeInTheDocument();
    });
  });

  it('omits patient-facing technical jargon from Login and Register pages', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ error: { code: 'AUTH_REQUIRED', message: 'Required' } }),
      }),
    );

    const { unmount } = renderAt('/login');
    expect(
      await screen.findByRole('heading', { name: /Welcome back/i }, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/\b(JWT|CSRF|HttpOnly|Phase 2B|Phase 3)\b/i);
    unmount();

    renderAt('/register');
    expect(
      await screen.findByRole('heading', { name: /Create your account/i }, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/\b(JWT|CSRF|HttpOnly|UTF-8 bytes|Phase 2B)\b/i);
  });
});
