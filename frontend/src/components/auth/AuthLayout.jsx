import { useCallback } from 'react';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BrandMark } from '../common/BrandMark';

const DEFAULT_MEDIA = {
  src: '/images/auth-breakfast.jpg',
  alt: 'Sunlit breakfast tabletop with a flaky croissant, Greek yogurt bowl topped with fresh berries and mint leaves, and a ceramic cup of coffee',
  kicker: 'Daily balance',
  title: 'Small habits. Daily balance.',
  text: 'Thoughtful daily glucose tracking, designed for everyday calm.',
};

export function AuthLayout({ heading, subheading, children, footer, media = DEFAULT_MEDIA }) {
  const location = useLocation();
  const isRegister = location.pathname === '/register';
  const prefersReducedMotion = useReducedMotion();

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const parallaxX = useSpring(rawX, { stiffness: 120, damping: 24, mass: 0.4 });
  const parallaxY = useSpring(rawY, { stiffness: 120, damping: 24, mass: 0.4 });

  const handlePhotoMove = useCallback(
    (event) => {
      if (prefersReducedMotion || event.pointerType !== 'mouse') return;
      const rect = event.currentTarget.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      rawX.set(nx * -10);
      rawY.set(ny * -10);
    },
    [prefersReducedMotion, rawX, rawY],
  );

  const handlePhotoLeave = useCallback(() => {
    rawX.set(0);
    rawY.set(0);
  }, [rawX, rawY]);

  return (
    <div className="flex min-h-[100dvh] w-full flex-col overflow-x-clip">
      <a href="#auth-main" className="skip-link">
        Skip to form
      </a>

      {/* Minimal Top Navigation */}
      <header className="w-full pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="mx-auto flex w-full max-w-[1040px] items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="inline-flex min-h-touch items-center gap-2.5 rounded-full pr-2 text-berry-900 transition-opacity hover:opacity-85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ruby-600"
            aria-label="Sweety home"
          >
            <BrandMark size="md" />
            <span className="text-lg font-bold tracking-tight">Sweety</span>
          </Link>

          <Link
            to="/"
            className="inline-flex min-h-touch items-center gap-2 rounded-full border border-white/90 bg-white/80 px-4 text-sm font-medium text-berry-700 shadow-[0_8px_20px_-14px_rgba(51,16,26,0.2)] backdrop-blur-md transition-all duration-150 hover:bg-white hover:text-berry-900 active:translate-y-px"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to home</span>
          </Link>
        </div>
      </header>

      {/* Main Unified Split Glass Card */}
      <main
        id="auth-main"
        className="flex flex-1 items-start justify-center py-4 pb-[max(1.75rem,env(safe-area-inset-bottom))] sm:items-center sm:py-6 lg:py-8"
      >
        <div className="mx-auto w-full max-w-[1040px] px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto grid w-full max-w-[440px] overflow-hidden rounded-[28px] border border-white/90 bg-white/85 shadow-[0_24px_64px_-28px_rgba(140,15,42,0.18)] backdrop-blur-xl md:max-w-[540px] lg:max-w-none lg:grid-cols-[1.06fr_1fr] lg:rounded-[32px]"
          >
            {/* Tablet Portrait Compact Food Banner (md only) */}
            <div className="relative hidden overflow-hidden border-b border-white/80 md:block lg:hidden">
              <img
                key={media.src}
                src={media.src}
                alt={media.alt}
                className="h-44 w-full object-cover object-[50%_38%]"
              />
              <div className="pointer-events-none absolute inset-x-4 bottom-3.5">
                <div className="inline-flex flex-col rounded-2xl border border-white/90 bg-white/80 px-4 py-2 shadow-[0_8px_24px_-12px_rgba(51,16,26,0.2)] backdrop-blur-xl">
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-ruby-600">
                    {media.kicker}
                  </span>
                  <p className="text-sm font-semibold tracking-tight text-berry-900">
                    {media.title}
                  </p>
                </div>
              </div>
            </div>

            {/* Desktop Full-Height Editorial Food Photography Column (lg+) */}
            <aside
              onPointerMove={handlePhotoMove}
              onPointerLeave={handlePhotoLeave}
              aria-label={media.title}
              className="relative hidden min-h-[600px] overflow-hidden bg-rosewash-50 lg:block"
            >
              <AnimatePresence mode="wait">
                <motion.img
                  key={media.src}
                  src={media.src}
                  alt={media.alt}
                  initial={prefersReducedMotion ? false : { opacity: 0.4, scale: 1.07 }}
                  animate={{ opacity: 1, scale: 1.05 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0.4 }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  style={
                    prefersReducedMotion
                      ? undefined
                      : { x: parallaxX, y: parallaxY }
                  }
                  className="absolute inset-0 h-full w-full object-cover object-center will-change-transform"
                />
              </AnimatePresence>

              {/* Subtle bottom gradient for crisp caption contrast */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-berry-900/25 via-berry-900/5 to-transparent"
              />

              {/* High-contrast frosted glass editorial caption */}
              <div className="absolute inset-x-6 bottom-6 xl:inset-x-7 xl:bottom-7">
                <motion.div
                  key={media.title}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, ease: 'easeOut' }}
                  className="rounded-[22px] border border-white/90 bg-white/80 px-5 py-4 shadow-[0_14px_34px_-16px_rgba(51,16,26,0.22)] backdrop-blur-xl"
                >
                  <span className="inline-block text-[10px] font-bold uppercase tracking-[0.16em] text-ruby-600">
                    {media.kicker}
                  </span>
                  <p className="mt-1 text-[1.125rem] font-semibold leading-snug tracking-[-0.015em] text-berry-900">
                    {media.title}
                  </p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-berry-600">
                    {media.text}
                  </p>
                </motion.div>
              </div>
            </aside>

            {/* Right Form Column (Equal-Height Balanced Surface) */}
            <div className="flex flex-col justify-center bg-gradient-to-b from-white/90 to-rosewash-50/50 p-6 sm:p-8 lg:p-10">
              <div className="mx-auto w-full max-w-[380px]">
                {/* Segmented Pill Switcher (Sign in | Create account) */}
                <nav
                  aria-label="Authentication mode"
                  className="mb-6 grid grid-cols-2 rounded-full border border-berry-200/50 bg-rosewash-50/80 p-1"
                >
                  <Link
                    to="/login"
                    className={`relative flex min-h-touch items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                      !isRegister ? 'text-berry-900' : 'text-berry-500 hover:text-berry-800'
                    }`}
                  >
                    {!isRegister ? (
                      <motion.span
                        layoutId="auth-mode-pill"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 420, damping: 34 }
                        }
                        className="absolute inset-0 rounded-full border border-white bg-white shadow-[0_6px_14px_-8px_rgba(51,16,26,0.22)]"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span className="relative z-10">Sign in</span>
                  </Link>

                  <Link
                    to="/register"
                    className={`relative flex min-h-touch items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                      isRegister ? 'text-berry-900' : 'text-berry-500 hover:text-berry-800'
                    }`}
                  >
                    {isRegister ? (
                      <motion.span
                        layoutId="auth-mode-pill"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 420, damping: 34 }
                        }
                        className="absolute inset-0 rounded-full border border-white bg-white shadow-[0_6px_14px_-8px_rgba(51,16,26,0.22)]"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span className="relative z-10">Create account</span>
                  </Link>
                </nav>

                <motion.section
                  key={location.pathname}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="mb-5 space-y-1">
                    <h1 className="text-[clamp(1.6rem,1.4rem+0.55vw,1.95rem)] font-semibold leading-tight tracking-[-0.025em] text-berry-900">
                      {heading}
                    </h1>
                    <p className="text-sm leading-relaxed text-berry-500">{subheading}</p>
                  </div>

                  {children}

                  {footer ? (
                    <div className="mt-5 border-t border-berry-200/50 pt-4 text-center text-sm text-berry-500">
                      {footer}
                    </div>
                  ) : null}
                </motion.section>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
