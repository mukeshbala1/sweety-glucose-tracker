import { useCallback, useEffect, useState } from 'react';
import { Activity, Droplet, LayoutGrid, Palette, RefreshCw } from 'lucide-react';
import { AppShell } from './components/layout/AppShell';
import { DashboardGrid } from './components/layout/DashboardGrid';
import { SurfaceCard } from './components/layout/SurfaceCard';
import { fetchHealth } from './lib/api';

const DESIGN_SWATCHES = [
  { name: 'Rose Canvas Start', hex: '#FFF7F7', swatchClass: 'bg-rosewash-50 border-rosewash-300' },
  { name: 'Rose Canvas End', hex: '#FADDE2', swatchClass: 'bg-rosewash-200 border-rosewash-300' },
  { name: 'Primary Ruby', hex: '#C8102E', swatchClass: 'bg-ruby-600 border-ruby-800' },
  { name: 'Bright Red', hex: '#D61F3C', swatchClass: 'bg-ruby-500 border-ruby-700' },
  { name: 'Deep Crimson', hex: '#8C0F2A', swatchClass: 'bg-ruby-800 border-ruby-900' },
  { name: 'Primary Ink', hex: '#33101A', swatchClass: 'bg-berry-900 border-berry-900' },
  { name: 'Secondary Ink', hex: '#7D4A56', swatchClass: 'bg-berry-500 border-berry-700' },
];

export default function App() {
  const [health, setHealth] = useState({ status: 'checking', payload: null, error: null });

  const checkHealth = useCallback(async (signal) => {
    setHealth({ status: 'checking', payload: null, error: null });
    try {
      const payload = await fetchHealth(signal);
      setHealth({ status: 'ok', payload, error: null });
    } catch (error) {
      if (error?.name === 'AbortError') return;
      setHealth({
        status: 'offline',
        payload: null,
        error: error?.message || 'Backend API unreachable',
      });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    checkHealth(controller.signal);
    return () => controller.abort();
  }, [checkHealth]);

  const header = (
    <div className="sweety-glass flex flex-wrap items-center justify-between gap-3 rounded-panel px-4 py-3 sm:px-6">
      <div className="flex items-center gap-3">
        <span
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sweety-ruby text-white shadow-btn-primary"
          aria-hidden="true"
        >
          <Droplet className="h-5 w-5 fill-current" />
        </span>
        <div>
          <span className="block text-xl font-bold leading-tight tracking-tight text-berry-900 sm:text-2xl">
            Sweety
          </span>
          <span className="block text-xs font-medium text-berry-500">
            Phase 1 Foundation &middot; Rose-White Glass System
          </span>
        </div>
      </div>

      <span className="inline-flex min-h-touch items-center gap-2 rounded-full border border-white/95 bg-white/75 px-4 text-xs font-semibold text-berry-700 shadow-sm sm:text-sm">
        <span className="h-2 w-2 rounded-full bg-ruby-600" aria-hidden="true" />
        Awaiting Phase 2 Approval
      </span>
    </div>
  );

  const footer = (
    <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-berry-500 sm:text-sm">
      <span>Sweety &middot; Kenpath Junior Full Stack Developer Assessment</span>
      <span>Responsive foundation: 320px &ndash; 2560px+ &middot; 1366&times;920 reference</span>
    </div>
  );

  return (
    <AppShell header={header} footer={footer}>
      <section className="mb-[var(--grid-gap)]">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-ruby-600">
          Project Foundation Ready
        </p>
        <h1 className="text-fluid-hero font-light leading-[1.08] tracking-tight text-berry-900">
          Airy, glass-soft glucose tracking.
        </h1>
        <p className="mt-3 max-w-2xl text-fluid-body text-berry-500">
          This minimal Phase 1 shell verifies the rose-white Sweety design tokens, bundled Manrope
          variable font with light-weight tabular numbers, translucent glass &amp; ruby surfaces,
          fluid three-column grid, and Express API proxy before feature work starts in Phase 2.
        </p>
      </section>

      <DashboardGrid
        left={
          <div className="flex h-full flex-col gap-[var(--grid-gap)]">
            <SurfaceCard variant="ruby" className="flex flex-col gap-3 p-5 sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-rosewash-100/90">
                Ruby Gradient Token
              </p>
              <p className="numeric-light text-fluid-stat leading-none text-white">
                124 <span className="text-base font-normal text-rosewash-100/90">mg/dL</span>
              </p>
              <p className="text-xs text-rosewash-100/85">
                Reserved for the Phase 3 latest reading card &amp; 60&ndash;200 tick scale.
              </p>
              <button type="button" className="sweety-btn-white mt-1 self-start text-sm">
                White Action Token
              </button>
            </SurfaceCard>

            <SurfaceCard className="flex flex-1 flex-col gap-4 p-5 sm:p-6">
              <div className="flex items-center gap-2.5 text-berry-900">
                <Palette className="h-5 w-5 text-ruby-600" aria-hidden="true" />
                <h2 className="text-base font-semibold">Color Tokens</h2>
              </div>
              <ul className="grid grid-cols-1 gap-2 xs:grid-cols-2 md:grid-cols-1">
                {DESIGN_SWATCHES.map((swatch) => (
                  <li
                    key={swatch.hex}
                    className="flex items-center gap-3 rounded-2xl border border-white/90 bg-white/60 p-2"
                  >
                    <span
                      className={`h-8 w-8 shrink-0 rounded-xl border ${swatch.swatchClass}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-berry-900">
                        {swatch.name}
                      </div>
                      <div className="font-mono text-[11px] text-berry-500">{swatch.hex}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </SurfaceCard>
          </div>
        }
        center={
          <SurfaceCard
            variant="panel"
            className="flex h-full flex-col justify-between gap-6 p-5 sm:p-6"
          >
            <div>
              <div className="flex items-center gap-2.5 text-berry-900">
                <LayoutGrid className="h-5 w-5 text-ruby-600" aria-hidden="true" />
                <h2 className="text-lg font-semibold">Responsive Grid Slot</h2>
              </div>
              <p className="mt-2 text-sm text-berry-500">
                Adapts fluidly from a single stacked column on phones (320px) to 2 columns on
                portrait tablets (768px) and 3 balanced columns on landscape tablets (1024px /
                1366&times;920 reference) and desktops up to 2560px+.
              </p>
            </div>

            <div className="sweety-bubble mx-auto flex w-full max-w-xs flex-col items-center justify-center rounded-panel px-6 py-9 text-center">
              <p className="numeric-light text-fluid-stat leading-none text-ruby-600">120.3</p>
              <p className="mt-2 text-xs font-semibold uppercase tracking-[0.1em] text-berry-500">
                Manrope Light &middot; mg/dL
              </p>
              <p className="mt-2 text-xs text-berry-500">
                44px touch targets &middot; focus rings &middot; reduced motion
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button type="button" className="sweety-btn-primary text-sm">
                Ruby 3D Button
              </button>
              <button type="button" className="sweety-btn-glass text-sm">
                Glass Button
              </button>
            </div>
          </SurfaceCard>
        }
        right={
          <SurfaceCard
            variant="report"
            className="flex h-full flex-col justify-between gap-5 p-5 sm:p-6"
          >
            <div>
              <div className="flex items-center gap-2.5">
                <Activity className="h-5 w-5 text-rosewash-100" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-white">API Health Check</h2>
              </div>
              <p className="mt-1 text-sm text-rosewash-100/85">
                Probes{' '}
                <code className="rounded bg-white/15 px-1.5 py-0.5 text-xs">/api/health</code> via
                the Vite dev proxy.
              </p>
            </div>

            <div
              role="status"
              aria-live="polite"
              className="rounded-2xl border border-white/20 bg-black/15 p-4 text-sm"
            >
              {health.status === 'checking' && (
                <p className="text-rosewash-100/90">Checking backend health&hellip;</p>
              )}
              {health.status === 'ok' && (
                <dl className="space-y-2 text-white">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-rosewash-100/80">Status</dt>
                    <dd className="font-semibold text-emerald-200">{health.payload.status}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-rosewash-100/80">Service</dt>
                    <dd className="truncate font-medium">{health.payload.service}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-rosewash-100/80">Environment</dt>
                    <dd className="font-medium">{health.payload.environment}</dd>
                  </div>
                </dl>
              )}
              {health.status === 'offline' && (
                <div className="space-y-1">
                  <p className="font-semibold text-amber-200">Backend offline</p>
                  <p className="text-xs text-rosewash-100/85">{health.error}</p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => checkHealth()}
              className="sweety-btn-white w-full text-sm"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Re-check API
            </button>
          </SurfaceCard>
        }
      />
    </AppShell>
  );
}
