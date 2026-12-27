import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Droplet, LogOut, ShieldCheck } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { SurfaceCard } from '../components/layout/SurfaceCard';
import { TargetSettingsForm } from '../components/settings/TargetSettingsForm';
import { useAuth } from '../context/AuthContext';

export function DashboardPlaceholderPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  const header = (
    <div className="sweety-glass flex flex-wrap items-center justify-between gap-3 rounded-panel px-4 py-3 sm:px-6">
      <div className="flex items-center gap-3">
        <span
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sweety-ruby text-white shadow-btn-primary"
          aria-hidden="true"
        >
          <Droplet className="h-5 w-5 fill-current" />
        </span>
        <div className="min-w-0">
          <span className="block text-xl font-bold leading-tight text-berry-900">Sweety</span>
          <span className="block truncate text-xs font-medium text-berry-500">
            Phase 2B Session Workspace
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <span className="hidden rounded-full border border-white/95 bg-white/75 px-3.5 py-2 text-xs font-medium text-berry-700 sm:inline-flex">
          {user?.email}
        </span>
        <button
          type="button"
          onClick={handleLogout}
          disabled={signingOut}
          className="sweety-btn-glass text-sm"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    </div>
  );

  return (
    <AppShell header={header}>
      <div className="grid grid-cols-1 gap-[var(--grid-gap)] lg:grid-cols-[0.85fr_1.45fr]">
        <SurfaceCard variant="ruby" className="flex flex-col justify-between gap-6 p-6">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Signed in securely
            </span>
            <h1 className="text-fluid-title font-light leading-tight text-white">
              Hello, {user?.name || 'there'}.
            </h1>
            <p className="text-sm leading-relaxed text-rosewash-100/90">
              Your HttpOnly cookie session is active. This temporary placeholder holds your
              personal target settings until the full Sweety dashboard, readings log, reports, and
              interactive glass droplet arrive in Phase 3.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-white/20 bg-white/10 p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-rosewash-100/80">
                Fasting target
              </p>
              <p className="numeric-light mt-1 text-2xl text-white">
                {user?.targets?.fastingMin}&ndash;{user?.targets?.fastingMax}
              </p>
              <p className="text-[11px] text-rosewash-100/75">mg/dL</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-rosewash-100/80">
                After-meal target
              </p>
              <p className="numeric-light mt-1 text-2xl text-white">
                {user?.targets?.postmealMin}&ndash;{user?.targets?.postmealMax}
              </p>
              <p className="text-[11px] text-rosewash-100/75">mg/dL</p>
            </div>
          </div>
        </SurfaceCard>

        <TargetSettingsForm />
      </div>
    </AppShell>
  );
}
