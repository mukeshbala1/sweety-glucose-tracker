import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Mail, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../lib/glucose';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { SurfaceCard } from '../components/layout/SurfaceCard';
import { TargetSettingsForm } from '../components/settings/TargetSettingsForm';

export function SettingsPage() {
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

  return (
    <DashboardLayout>
      <div className="mb-6 space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ruby-600">
          Preferences
        </p>
        <h1 className="text-fluid-title font-light leading-tight tracking-tight text-berry-900">
          Account &amp; target settings
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-[var(--grid-gap)] lg:grid-cols-[0.85fr_1.45fr]">
        <SurfaceCard variant="ruby" className="flex flex-col justify-between gap-6 p-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3.5">
              <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-lg font-bold text-white shadow-inner backdrop-blur-sm">
                {getInitials(user?.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-lg font-semibold text-white">{user?.name}</p>
                <p className="truncate text-xs text-rosewash-100/85">{user?.email}</p>
              </div>
            </div>

            <div className="space-y-2.5 rounded-2xl border border-white/15 bg-white/10 p-4 text-sm text-white">
              <div className="flex items-center gap-2.5">
                <User className="h-4 w-4 shrink-0 text-rosewash-100" aria-hidden="true" />
                <span className="truncate">{user?.name}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-rosewash-100" aria-hidden="true" />
                <span className="truncate">{user?.email}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="sweety-btn-white w-full text-sm"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {signingOut ? 'Signing out…' : 'Logout'}
          </button>
        </SurfaceCard>

        <TargetSettingsForm />
      </div>
    </DashboardLayout>
  );
}
