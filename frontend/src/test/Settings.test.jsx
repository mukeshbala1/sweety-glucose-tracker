import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { SelectedDateProvider } from '../context/SelectedDateContext';
import { SettingsPage } from '../pages/SettingsPage';

const baseUser = {
  id: 'user-settings-1',
  name: 'Mukesh Demo',
  email: 'demo@sweety.local',
  timezone: 'Asia/Kolkata',
  today: '2026-12-29',
  targets: {
    fastingMin: 80,
    fastingMax: 130,
    postmealMin: 80,
    postmealMax: 180,
  },
};

function renderSettings(fetchImpl) {
  vi.stubGlobal('fetch', fetchImpl);
  return render(
    <MemoryRouter initialEntries={['/settings']}>
      <AuthProvider>
        <SelectedDateProvider>
          <SettingsPage />
        </SelectedDateProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Phase 10 Settings Page Redesign', () => {
  beforeEach(() => {
    document.cookie = 'sweety_csrf=settings-csrf-token-0123456789abcdef; path=/';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders compact profile header without duplicate account info and both target cards', async () => {
    renderSettings(
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ success: true, user: baseUser }),
      }),
    );

    expect(await screen.findByRole('heading', { name: /^Settings$/i })).toBeInTheDocument();
    expect(screen.getByText('Mukesh Demo')).toBeInTheDocument();
    expect(screen.getByText('demo@sweety.local')).toBeInTheDocument();
    // Ensure email is shown only once (no duplicate account info)
    expect(screen.getAllByText('demo@sweety.local')).toHaveLength(1);
    expect(screen.getByText('Morning (fasting)')).toBeInTheDocument();
    expect(screen.getByText('After meals')).toBeInTheDocument();
    expect(screen.getByText('Breakfast')).toBeInTheDocument();
    expect(screen.getByText('Lunch')).toBeInTheDocument();
    expect(screen.getByText('Dinner')).toBeInTheDocument();
    expect(screen.getByText(/Personal tracking preferences, not medical advice/i)).toBeInTheDocument();
  });

  it('synchronizes dual-handle range sliders with numeric inputs and restores defaults', async () => {
    const user = userEvent.setup();
    renderSettings(
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ success: true, user: baseUser }),
      }),
    );

    await screen.findByText('demo@sweety.local');
    const fastingMinSlider = screen.getByLabelText('Fasting minimum slider');
    const fastingMaxSlider = screen.getByLabelText('Fasting maximum slider');
    const fastingMinInput = document.getElementById('fasting-min');
    const fastingMaxInput = document.getElementById('fasting-max');

    await waitFor(() => expect(fastingMinInput).toHaveValue(80));
    fireEvent.change(fastingMinSlider, { target: { value: '75' } });
    fireEvent.change(fastingMaxSlider, { target: { value: '145' } });
    await waitFor(() => {
      expect(fastingMinInput).toHaveValue(75);
      expect(fastingMaxInput).toHaveValue(145);
    });

    const postmealMaxSlider = screen.getByLabelText('After-meal maximum slider');
    const postmealMaxInput = document.getElementById('postmeal-max');
    fireEvent.change(postmealMaxSlider, { target: { value: '195' } });
    expect(postmealMaxInput).toHaveValue(195);

    await user.click(screen.getByRole('button', { name: /Restore defaults/i }));
    expect(fastingMinInput).toHaveValue(80);
    expect(fastingMaxInput).toHaveValue(130);
    expect(document.getElementById('postmeal-min')).toHaveValue(80);
    expect(postmealMaxInput).toHaveValue(180);
  });

  it('validates invalid min/max combinations and displays API errors cleanly', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockImplementation((url, options) => {
      if (url === '/api/auth/me') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({ success: true, user: baseUser }),
        });
      }
      if (url === '/api/users/targets' && options?.method === 'PATCH') {
        return Promise.resolve({
          ok: false,
          status: 500,
          json: async () => ({
            success: false,
            error: { code: 'SERVER_ERROR', message: 'Unable to save right now.' },
          }),
        });
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });

    renderSettings(fetchMock);
    await screen.findByText('demo@sweety.local');

    const fastingMin = document.getElementById('fasting-min');
    await user.clear(fastingMin);
    await user.type(fastingMin, '150');
    await user.click(screen.getByRole('button', { name: /Save settings/i }));
    expect(await screen.findByText(/Maximum must be greater than minimum/i)).toBeInTheDocument();

    // Fix value and verify API error handling
    await user.clear(fastingMin);
    await user.type(fastingMin, '78');
    await user.click(screen.getByRole('button', { name: /Save settings/i }));
    expect(await screen.findByText(/Unable to save right now/i)).toBeInTheDocument();
  });

  it('saves targets with CSRF token and shows saved confirmation state', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockImplementation((url, options) => {
      if (url === '/api/auth/me') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({ success: true, user: baseUser }),
        });
      }
      if (url === '/api/users/targets' && options?.method === 'PATCH') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            user: {
              ...baseUser,
              targets: { fastingMin: 70, fastingMax: 120, postmealMin: 85, postmealMax: 165 },
            },
          }),
        });
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });

    renderSettings(fetchMock);
    await screen.findByText('demo@sweety.local');

    fireEvent.change(screen.getByLabelText('Fasting minimum slider'), { target: { value: '70' } });
    fireEvent.change(screen.getByLabelText('Fasting maximum slider'), { target: { value: '120' } });
    fireEvent.change(screen.getByLabelText('After-meal minimum slider'), { target: { value: '85' } });
    fireEvent.change(screen.getByLabelText('After-meal maximum slider'), { target: { value: '165' } });

    await user.click(screen.getByRole('button', { name: /Save settings/i }));

    await waitFor(() => {
      expect(screen.getByText(/Personal tracking targets saved/i)).toBeInTheDocument();
    });

    const patchCall = fetchMock.mock.calls.find(([url]) => url === '/api/users/targets');
    expect(patchCall[1].headers['X-CSRF-Token']).toBe('settings-csrf-token-0123456789abcdef');
    expect(JSON.parse(patchCall[1].body)).toEqual({
      targetFastingMin: 70,
      targetFastingMax: 120,
      targetPostmealMin: 85,
      targetPostmealMax: 165,
    });
  });
});
