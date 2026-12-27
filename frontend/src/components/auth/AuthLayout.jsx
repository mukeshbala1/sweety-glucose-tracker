import { motion } from 'framer-motion';
import { Droplet, ShieldCheck, SlidersHorizontal, Sparkles } from 'lucide-react';
import { Container } from '../layout/Container';

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: 'Private by design',
    text: 'HttpOnly cookie sessions and CSRF protection keep every reading account isolated.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Personal tracking ranges',
    text: 'Customize your own fasting and post-meal glucose ranges at any time.',
  },
  {
    icon: Sparkles,
    title: 'Calm daily clarity',
    text: 'Built for effortless 320px phone, tablet, and desktop glucose tracking.',
  },
];

export function AuthLayout({ heading, subheading, children, footer }) {
  return (
    <div className="flex min-h-[100dvh] w-full flex-col overflow-x-clip">
      <a href="#auth-main" className="skip-link">
        Skip to form
      </a>

      <main
        id="auth-main"
        className="flex flex-1 items-center py-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]"
      >
        <Container className="max-w-6xl">
          <div className="grid grid-cols-1 items-stretch gap-[var(--grid-gap)] lg:grid-cols-[1.06fr_1fr]">
            {/* Desktop Split-Screen Brand Panel */}
            <motion.aside
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="sweety-ruby-card relative hidden overflow-hidden p-8 lg:flex lg:flex-col lg:justify-between xl:p-10"
              aria-label="About Sweety"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-20 -left-16 h-72 w-72 rounded-full bg-ruby-900/35 blur-2xl"
              />

              <div className="relative flex items-center gap-3">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 text-white shadow-inner backdrop-blur-sm">
                  <Droplet className="h-6 w-6 fill-current" aria-hidden="true" />
                </span>
                <div>
                  <span className="block text-2xl font-bold tracking-tight text-white">Sweety</span>
                  <span className="block text-xs font-medium uppercase tracking-[0.14em] text-rosewash-100/80">
                    Glucose Tracker
                  </span>
                </div>
              </div>

              <div className="relative my-8 space-y-4">
                <h2 className="text-3xl font-light leading-[1.15] tracking-tight text-white xl:text-4xl">
                  Gentle visibility into every day&rsquo;s balance.
                </h2>
                <p className="max-w-md text-sm leading-relaxed text-rosewash-100/90 xl:text-base">
                  Sign in to manage your personal fasting and after-meal tracking ranges in one
                  airy, distraction-free space.
                </p>
              </div>

              <ul className="relative space-y-3.5">
                {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
                  <li
                    key={title}
                    className="flex items-start gap-3 rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm"
                  >
                    <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">{title}</p>
                      <p className="text-xs leading-relaxed text-rosewash-100/85">{text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </motion.aside>

            {/* Auth Form Glass Card */}
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className="sweety-panel mx-auto flex w-full max-w-lg flex-col justify-center p-5 sm:p-8 lg:max-w-none xl:p-10"
            >
              {/* Compact mobile/tablet brand bar */}
              <div className="mb-6 flex items-center gap-3 lg:hidden">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sweety-ruby text-white shadow-btn-primary">
                  <Droplet className="h-5 w-5 fill-current" aria-hidden="true" />
                </span>
                <div>
                  <span className="block text-xl font-bold leading-tight text-berry-900">
                    Sweety
                  </span>
                  <span className="block text-xs font-medium text-berry-500">
                    Blood Glucose Tracker
                  </span>
                </div>
              </div>

              <div className="mb-6 space-y-1.5">
                <h1 className="text-fluid-title font-light leading-tight tracking-tight text-berry-900">
                  {heading}
                </h1>
                <p className="text-sm text-berry-500">{subheading}</p>
              </div>

              {children}

              {footer ? (
                <div className="mt-6 border-t border-berry-200/50 pt-5 text-center text-sm text-berry-500">
                  {footer}
                </div>
              ) : null}
            </motion.section>
          </div>
        </Container>
      </main>
    </div>
  );
}
