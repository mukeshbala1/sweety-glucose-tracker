import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../App';

describe('App foundation shell', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders Sweety branding and displays API health response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          status: 'ok',
          service: 'Sweety API',
          environment: 'test',
        }),
      }),
    );

    render(<App />);

    expect(screen.getByText('Sweety')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Airy, glass-soft glucose tracking/i }),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Sweety API')).toBeInTheDocument();
    });
    expect(screen.getByText('ok')).toBeInTheDocument();
  });
});
