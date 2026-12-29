import { motion, useReducedMotion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../lib/glucose';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { TargetSettingsForm } from '../components/settings/TargetSettingsForm';

export function SettingsPage() {
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();

  return (
    <DashboardLayout>
      <div className="mx-auto w-full max-w-[1160px] space-y-5 lg:space-y-6">
        {/* Editorial Header */}
        <header className="space-y-0.5">
          <div className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-ruby-600">
            <span className="h-px w-5 bg-ruby-500/60" aria-hidden="true" />
            <span>Preferences</span>
          </div>
          <h1 className="font-editorial text-[clamp(2.25rem,1.75rem+1.5vw,3rem)] font-normal leading-[1] tracking-[-0.015em] text-berry-900">
            <span className="sweety-hero-accent italic pr-1">Settings</span>
          </h1>
          <p className="pt-0.5 text-sm text-berry-500">
            Manage your profile and daily glucose tracking preferences.
          </p>
        </header>

        {/* Compact Full-Width Profile Card with 3D Glass Avatar & Translucent Rose Waves */}
        <motion.section
          aria-label="Account summary"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-[24px] border border-white/95 bg-gradient-to-r from-white/90 via-rosewash-50/85 to-rosewash-100/75 px-5 py-4 shadow-[0_14px_34px_-22px_rgba(140,15,42,0.2)] backdrop-blur-xl sm:px-7 sm:py-5"
        >
          {/* Decorative translucent rose waves */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 180"
            preserveAspectRatio="none"
            className="sweety-settings-waves pointer-events-none absolute inset-0 h-full w-full"
          >
            <path
              d="M -40 130 C 160 20, 320 175, 560 95 C 790 20, 990 155, 1240 60 L 1240 190 L -40 190 Z"
              fill="rgba(250, 210, 220, 0.32)"
            />
            <path
              d="M -40 155 C 200 65, 420 185, 690 110 C 900 50, 1080 140, 1240 85 L 1240 190 L -40 190 Z"
              fill="rgba(255, 255, 255, 0.42)"
            />
            <circle cx="96" cy="90" r="118" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="1.5" />
            <circle cx="96" cy="90" r="154" fill="none" stroke="rgba(200,16,46,0.08)" strokeWidth="1.2" />
          </svg>

          <div className="relative flex items-center gap-4 sm:gap-5">
            {/* Premium 3D Glass Circular Avatar */}
            <div
              aria-hidden="true"
              className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-white/95 bg-gradient-to-br from-rosewash-100 via-rosewash-200/80 to-rosewash-100 text-lg font-bold tracking-tight text-berry-900 shadow-[0_10px_22px_-10px_rgba(140,15,42,0.3),inset_0_2px_4px_rgba(255,255,255,0.95),inset_0_-3px_8px_rgba(200,16,46,0.1)] sm:h-16 sm:w-16 sm:text-xl"
            >
              <span
                className="pointer-events-none absolute inset-x-2 top-1 h-4 rounded-full bg-white/55 blur-[2px]"
              />
              <span className="relative">{getInitials(user?.name)}</span>
            </div>

            <div className="h-10 w-px shrink-0 bg-berry-200/60" aria-hidden="true" />

            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-berry-400">
                Account
              </p>
              <p className="truncate text-lg font-bold leading-snug tracking-[-0.015em] text-berry-900 sm:text-[1.3rem]">
                {user?.name}
              </p>
              <p className="truncate text-xs font-medium text-berry-500 sm:text-sm">
                {user?.email}
              </p>
            </div>
          </div>
        </motion.section>

        <TargetSettingsForm />
      </div>
    </DashboardLayout>
  );
}
