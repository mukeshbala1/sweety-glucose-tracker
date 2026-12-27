import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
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

describe('Public Sweety landing page & polished auth copy', () => {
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
      screen.getByText(/Track your daily glucose readings, discover meaningful trends/i),
    ).toBeInTheDocument();

    // Sample labels clearly shown
    expect(screen.getAllByText(/sample/i).length).toBeGreaterThanOrEqual(2);

    // Features & How it works headings
    expect(screen.getByText('Four daily glucose reading slots')).toBeInTheDocument();
    expect(screen.getByText('Daily and monthly reports')).toBeInTheDocument();
    expect(screen.getByText('Create your account')).toBeInTheDocument();
    expect(screen.getByText('Explore your reports')).toBeInTheDocument();

    // Mobile hamburger opens & closes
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
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Welcome back/i })).toBeInTheDocument();
    });
    expect(document.body.textContent).not.toMatch(/\b(JWT|CSRF|HttpOnly|Phase 2B|Phase 3)\b/i);
    unmount();

    renderAt('/register');
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Create your account/i })).toBeInTheDocument();
    });
    expect(document.body.textContent).not.toMatch(/\b(JWT|CSRF|HttpOnly|UTF-8 bytes|Phase 2B)\b/i);
  });
});
