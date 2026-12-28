import { useCallback } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BrandMark } from '../common/BrandMark';

const FOOD_IMAGE_SRC = '/images/auth-breakfast.jpg';
const FOOD_IMAGE_ALT =
  'Sunlit breakfast tabletop with a flaky croissant, Greek yogurt bowl topped with fresh berries and mint leaves, and a ceramic cup of coffee';

export function AuthLayout({ heading, subheading, children, footer }) {
  const location = useLocation();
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
      rawX.set(nx * -12);
      rawY.set(ny * -12);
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
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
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
            className="inline-flex min-h-touch items-center gap-2 rounded-full border border-white/90 bg-white/75 px-4 text-sm font-medium text-berry-700 shadow-[0_8px_20px_-14px_rgba(51,16,26,0.22)] backdrop-blur-md transition-all duration-150 hover:bg-white hover:text-berry-900 active:translate-y-px"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to home</span>
          </Link>
        </div>
      </header>

      {/* Main Two-Column / Adaptive Auth Shell */}
      <main
        id="auth-main"
        className="flex flex-1 items-center py-4 pb-[max(1.75rem,env(safe-area-inset-bottom))] sm:py-6 lg:py-8"
      >
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[1.06fr_1fr] lg:gap-10 xl:gap-14">
            {/* Tablet Portrait Compact Food Banner (md only) */}
            <div className="relative hidden overflow-hidden rounded-[28px] border border-white/85 shadow-[0_18px_40px_-24px_rgba(140,15,42,0.18)] md:block lg:hidden">
              <img
                src={FOOD_IMAGE_SRC}
                alt={FOOD_IMAGE_ALT}
                className="h-44 w-full object-cover object-[50%_38%]"
              />
              <div className="pointer-events-none absolute inset-x-4 bottom-3.5">
                <div className="inline-block rounded-2xl border border-white/75 bg-white/60 px-4 py-2 backdrop-blur-md">
                  <p className="text-sm font-semibold tracking-tight text-berry-900">
                    Small habits. Daily balance.
                  </p>
                </div>
              </div>
            </div>

            {/* Desktop Editorial Food Photography Panel (lg+) */}
            <motion.aside
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              onPointerMove={handlePhotoMove}
              onPointerLeave={handlePhotoLeave}
              aria-label="Sweety calm daily balance"
              className="relative hidden aspect-[4/4.35] w-full max-h-[680px] overflow-hidden rounded-[32px] border border-white/85 bg-rosewash-50 shadow-[0_26px_64px_-28px_rgba(140,15,42,0.22)] lg:block"
            >
              <motion.img
                src={FOOD_IMAGE_SRC}
                alt={FOOD_IMAGE_ALT}
                style={
                  prefersReducedMotion
                    ? undefined
                    : { x: parallaxX, y: parallaxY, scale: 1.05 }
                }
                className="h-full w-full object-cover object-center will-change-transform"
              />

              {/* Subtle bottom vignette to ensure calm legibility */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-berry-900/20 via-berry-900/5 to-transparent"
              />

              {/* Subtle frosted-glass caption overlay */}
              <div className="absolute inset-x-6 bottom-6 xl:inset-x-8 xl:bottom-8">
                <div className="rounded-[24px] border border-white/75 bg-white/60 px-6 py-4 shadow-[0_12px_32px_-16px_rgba(51,16,26,0.2)] backdrop-blur-md">
                  <p className="text-lg font-semibold tracking-tight text-berry-900 xl:text-[1.2rem]">
                    Small habits. Daily balance.
                  </p>
                  <p className="mt-0.5 text-sm text-berry-700">
                    Thoughtful daily glucose tracking without the clutter.
                  </p>
                </div>
              </div>
            </motion.aside>

            {/* Clean Centered Authentication Form */}
            <div className="flex w-full justify-center">
              <motion.section
                key={location.pathname}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                className="w-full max-w-[420px] rounded-[28px] border border-white/90 bg-white/80 p-6 shadow-[0_18px_48px_-24px_rgba(51,16,26,0.14)] backdrop-blur-xl sm:p-8"
              >
                <div className="mb-6 space-y-1.5">
                  <h1 className="text-[clamp(1.65rem,1.45rem+0.6vw,2rem)] font-medium leading-tight tracking-[-0.02em] text-berry-900">
                    {heading}
                  </h1>
                  <p className="text-sm leading-relaxed text-berry-500">{subheading}</p>
                </div>

                {children}

                {footer ? (
                  <div className="mt-6 border-t border-berry-200/50 pt-5 text-center text-sm text-berry-500">
                    {footer}
                  </div>
                ) : null}
              </motion.section>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
