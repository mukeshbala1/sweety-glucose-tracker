import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider } from '../context/AuthContext';
import { SelectedDateProvider, useSelectedDate } from '../context/SelectedDateContext';
import { getTodayDateString } from '../lib/glucose';

const mockUser = {
  id: 'u-p7',
  name: 'Sweety Demo',
  email: 'demo@sweety.local',
  timezone: 'Asia/Kolkata',
  today: '2026-12-28',
  targets: { fastingMin: 80, fastingMax: 130, postmealMin: 80, postmealMax: 180 },
};

describe('Phase 7 Timezone consistency & midnight rollover', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('computes today identically across Asia/Kolkata, UTC, and America/New_York boundaries', () => {
    const instant = new Date('2026-12-27T20:00:00Z');
    expect(getTodayDateString(instant, 'Asia/Kolkata')).toBe('2026-12-28');
    expect(getTodayDateString(instant, 'UTC')).toBe('2026-12-27');
    expect(getTodayDateString(instant, 'America/New_York')).toBe('2026-12-27');
  });

  it('advances selectedDate on midnight rollover when viewing today, and preserves historical selections', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-27T18:29:45Z')); // 23:59:45 IST

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          user: { ...mockUser, timezone: 'Asia/Kolkata', today: '2026-12-27' },
        }),
      }),
    );

    function Probe() {
      const { today, selectedDate, setSelectedDate } = useSelectedDate();
      return (
        <div>
          <span data-testid="today">{today}</span>
          <span data-testid="selected">{selectedDate}</span>
          <button type="button" onClick={() => setSelectedDate('2026-12-20')}>
            Pick historical
          </button>
        </div>
      );
    }

    const { unmount } = render(
      <AuthProvider>
        <SelectedDateProvider>
          <Probe />
        </SelectedDateProvider>
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('today')).toHaveTextContent('2026-12-27'));
    expect(screen.getByTestId('selected')).toHaveTextContent('2026-12-27');

    // Advance past midnight IST (00:00:15 IST on Dec 28)
    await act(async () => {
      vi.setSystemTime(new Date('2026-12-27T18:30:20Z'));
      vi.advanceTimersByTime(31_000);
    });

    await waitFor(() => expect(screen.getByTestId('today')).toHaveTextContent('2026-12-28'));
    expect(screen.getByTestId('selected')).toHaveTextContent('2026-12-28');
    unmount();

    // Now verify historical selection is preserved across midnight rollover
    vi.setSystemTime(new Date('2026-12-27T18:29:45Z'));
    render(
      <AuthProvider>
        <SelectedDateProvider>
          <Probe />
        </SelectedDateProvider>
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('today')).toHaveTextContent('2026-12-27'));
    await userEvent.click(screen.getByRole('button', { name: /Pick historical/i }));
    expect(screen.getByTestId('selected')).toHaveTextContent('2026-12-20');

    await act(async () => {
      vi.setSystemTime(new Date('2026-12-27T18:30:20Z'));
      vi.advanceTimersByTime(31_000);
    });

    await waitFor(() => expect(screen.getByTestId('today')).toHaveTextContent('2026-12-28'));
    expect(screen.getByTestId('selected')).toHaveTextContent('2026-12-20');
  });
});

describe('Phase 7 Stale-data guard, Retry recovery & Server-side pagination', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('hides previous-date data on failed request and recovers via Retry button', async () => {
    const user = userEvent.setup();
    let failDec27 = true;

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
        if (String(url).includes('2026-12-27') && failDec27) {
          return Promise.resolve({
            ok: false,
            status: 500,
            json: async () => ({ error: { message: 'Temporary database outage' } }),
          });
        }
        if (String(url).startsWith('/api/readings?date=2026-12-28')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({
              success: true,
              readings: [{ id: 'r1', readingDate: '2026-12-28', slot: 'morning_fasting', valueMgDl: 111 }],
              count: 1,
            }),
          });
        }
        if (String(url).startsWith('/api/readings?date=2026-12-27')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({
              success: true,
              readings: [{ id: 'r2', readingDate: '2026-12-27', slot: 'after_lunch', valueMgDl: 145 }],
              count: 1,
            }),
          });
        }
        if (String(url).startsWith('/api/reports/summary')) {
          const is27 = String(url).includes('2026-12-27');
          const val = is27 ? 145 : 111;
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({
              success: true,
              report: {
                period: 'daily',
                selectedDate: is27 ? '2026-12-27' : '2026-12-28',
                periodStart: is27 ? '2026-12-27' : '2026-12-28',
                periodEnd: is27 ? '2026-12-27' : '2026-12-28',
                stats: { highest: val, lowest: val, average: val, count: 1 },
                inTargetCount: 1,
                bySlot: [],
                dailyAverages: [{ date: is27 ? '2026-12-27' : '2026-12-28', average: val, count: 1 }],
                readings: [
                  {
                    id: is27 ? 'r2' : 'r1',
                    readingDate: is27 ? '2026-12-27' : '2026-12-28',
                    slot: is27 ? 'after_lunch' : 'morning_fasting',
                    valueMgDl: val,
                  },
                ],
              },
            }),
          });
        }
        throw new Error(`Unexpected fetch: ${url}`);
      }),
    );

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AuthProvider>
          <SelectedDateProvider>
            <AppRoutes />
          </SelectedDateProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    // Wait for Dec 28 reading (111) to appear
    expect(await screen.findAllByText(/111/, {}, { timeout: 5000 })).toBeTruthy();

    // Switch to Dec 27 (API fails) -> 111 must NEVER stay visible!
    const dateInput = screen.getAllByLabelText(/Selected date/i)[0];
    fireEvent.change(dateInput, { target: { value: '2026-12-27' } });

    expect(await screen.findByText(/Temporary database outage/i)).toBeInTheDocument();
    expect(screen.queryByText('111')).not.toBeInTheDocument();

    // Retry succeeds -> Dec 27 reading (145) loads!
    failDec27 = false;
    await user.click(screen.getByRole('button', { name: /Retry/i }));
    expect(await screen.findAllByText(/145/)).toBeTruthy();
  });

  it('sends server-side slot, page, and limit=12 parameters on ReadingsPage', async () => {
    const user = userEvent.setup();
    const calls = [];

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url) => {
        calls.push(String(url));
        if (url === '/api/auth/me') {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({ success: true, user: mockUser }),
          });
        }
        if (String(url).startsWith('/api/readings?')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({
              success: true,
              readings: [],
              count: 0,
              pagination: { page: 1, limit: 12, total: 0, totalPages: 1, hasMore: false },
            }),
          });
        }
        throw new Error(`Unexpected fetch: ${url}`);
      }),
    );

    render(
      <MemoryRouter initialEntries={['/readings']}>
        <AuthProvider>
          <SelectedDateProvider>
            <AppRoutes />
          </SelectedDateProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: /Reading history/i });
    await waitFor(() => {
      expect(calls.some((c) => c.includes('page=1') && c.includes('limit=12'))).toBe(true);
    });

    await user.selectOptions(screen.getByLabelText(/Time slot/i), 'after_lunch');
    await waitFor(() => {
      expect(calls.some((c) => c.includes('slot=after_lunch') && c.includes('page=1') && c.includes('limit=12'))).toBe(true);
    });
  });
});
