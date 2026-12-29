import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { ReadingModal } from '../components/dashboard/ReadingModal';
import { AppRoutes } from '../App';
import { AuthProvider } from '../context/AuthContext';
import { SelectedDateProvider } from '../context/SelectedDateContext';
import { getTodayDateString } from '../lib/glucose';

const mockUser = {
  id: 'u-1',
  name: 'Maya Demo',
  email: 'maya@example.com',
  targets: { fastingMin: 80, fastingMax: 130, postmealMin: 80, postmealMax: 180 },
};

describe('ReadingModal validation & failed-request preservation', () => {
  const today = getTodayDateString();

  it('validates required value, whole numbers 40-600, duplicate slots, and preserves entered values on error', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockRejectedValueOnce(new Error('Network hiccup — please retry'));
    const onClose = vi.fn();

    render(
      <ReadingModal
        isOpen
        mode="add"
        defaultDate={today}
        defaultSlot="after_lunch"
        occupiedSlots={['morning_fasting']}
        onClose={onClose}
        onSave={onSave}
      />,
    );

    // Empty value
    await user.click(screen.getByRole('button', { name: /Save reading/i }));
    expect(await screen.findByText(/Glucose value is required/i)).toBeInTheDocument();

    // Decimal rejected
    const valueInput = screen.getByLabelText(/Glucose value/i);
    await user.type(valueInput, '120.5');
    await user.click(screen.getByRole('button', { name: /Save reading/i }));
    expect(await screen.findByText(/whole number without decimals/i)).toBeInTheDocument();

    // Out of bounds (< 40 and > 600)
    await user.clear(valueInput);
    await user.type(valueInput, '39');
    await user.click(screen.getByRole('button', { name: /Save reading/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/between 40 and 600/i);

    await user.clear(valueInput);
    await user.type(valueInput, '601');
    await user.click(screen.getByRole('button', { name: /Save reading/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/between 40 and 600/i);

    // Duplicate slot rejected
    await user.clear(valueInput);
    await user.type(valueInput, '115');
    await user.selectOptions(screen.getByLabelText(/Time slot/i), 'morning_fasting');
    await user.click(screen.getByRole('button', { name: /Save reading/i }));
    expect(await screen.findByText(/already has a reading/i)).toBeInTheDocument();

    // Switch to open slot, submit, server fails -> entered values preserved!
    await user.selectOptions(screen.getByLabelText(/Time slot/i), 'after_lunch');
    await user.type(screen.getByLabelText(/Notes/i), 'Salad bowl');
    await user.click(screen.getByRole('button', { name: /Save reading/i }));

    expect(await screen.findByText(/Network hiccup/i)).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(valueInput).toHaveValue('115');
    expect(screen.getByLabelText(/Notes/i)).toHaveValue('Salad bowl');
  });
});

describe('Overview dashboard CRUD refresh & Reports empty state', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('updates ring progress, reading card, and daily stats after adding a reading', async () => {
    const user = userEvent.setup();
    const today = getTodayDateString();
    let readings = [];

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url, options) => {
        if (url === '/api/auth/me') {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({ success: true, user: mockUser }),
          });
        }
        if (url === '/api/readings' && options?.method === 'POST') {
          const body = JSON.parse(options.body);
          const created = {
            id: 'r-1',
            ...body,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          readings = [created];
          return Promise.resolve({
            ok: true,
            status: 201,
            json: async () => ({ success: true, reading: created }),
          });
        }
        if (String(url).startsWith('/api/readings?date=')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({ success: true, readings, count: readings.length }),
          });
        }
        if (String(url).startsWith('/api/reports/summary')) {
          const count = readings.length;
          const avg = count ? readings[0].valueMgDl : null;
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({
              success: true,
              report: {
                period: 'daily',
                selectedDate: today,
                periodStart: today,
                periodEnd: today,
                stats: { highest: avg, lowest: avg, average: avg, count },
                inTargetCount: count,
                bySlot: [],
                dailyAverages: count ? [{ date: today, average: avg, count, highest: avg, lowest: avg }] : [],
                readings,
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

    expect(
      await screen.findByText(/0 of 4 readings recorded/i, {}, { timeout: 5000 }),
    ).toBeInTheDocument();

    await user.click(
      await screen.findByRole('button', { name: /Add Morning \(fasting\) reading/i }),
    );
    await user.type(screen.getByLabelText(/Glucose value/i), '105');
    await user.click(screen.getByRole('button', { name: /Save reading/i }));

    await waitFor(() => {
      expect(screen.getByText(/1 of 4 readings recorded/i)).toBeInTheDocument();
    });
    expect(screen.getAllByText(/105/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/1 in target/i)).toBeInTheDocument();
  });

  it('shows friendly empty state on Reports page when no readings exist', async () => {
    const today = getTodayDateString();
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
        if (String(url).startsWith('/api/reports/summary')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({
              success: true,
              report: {
                period: 'mtd',
                selectedDate: today,
                periodStart: today.slice(0, 8) + '01',
                periodEnd: today,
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

    render(
      <MemoryRouter initialEntries={['/reports']}>
        <AuthProvider>
          <SelectedDateProvider>
            <AppRoutes />
          </SelectedDateProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/No readings for this period/i)).toBeInTheDocument();
  });
});
