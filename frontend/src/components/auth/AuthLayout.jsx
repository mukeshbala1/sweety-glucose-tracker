import { useCallback } from 'react';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BrandMark } from '../common/BrandMark';
import { ThemeToggle } from '../common/ThemeToggle';

const DEFAULT_MEDIA = {
  src: '/images/auth-breakfast.jpg',
  alt: 'Sunlit breakfast tabletop with a flaky croissant, Greek yogurt bowl topped with fresh berries and mint leaves, and a ceramic cup of coffee',
  kicker: 'Daily balance',
  title: 'Small habits.\nDaily balance.',
  text: 'Track fasting and after-meal readings in one calm, focused space.',
  meta: '4 Daily Slots  ·  Instant Summaries  ·  Private Session',
};

export function AuthLayout({
  eyebrow,
  heading,
  headingAccent,
  subheading,
  children,
  footer,
  media = DEFAULT_MEDIA,
}) {
  const location = useLocation();
  const isRegister = location.pathname === '/register';
  const prefersReducedMotion = useReducedMotion();

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const parallaxX = useSpring(rawX, { stiffness: 120, damping: 26, mass: 0.4 });
  const parallaxY = useSpring(rawY, { stiffness: 120, damping: 26, mass: 0.4 });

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

  const [photoLine1, photoLine2] = media.title.split('\n');
  const resolvedEyebrow = eyebrow || (isRegister ? 'Begin your journey' : 'Welcome back');

  return (
    <div className="min-h-[100dvh] w-full overflow-x-clip bg-[#FFFCFC] lg:grid lg:grid-cols-[1.06fr_0.94fr]">
      <a href="#auth-main" className="skip-link">
        Skip to form
      </a>

      {/* LEFT: Full-Bleed Editorial Visual Column (Desktop lg+) */}
      <aside
        onPointerMove={handlePhotoMove}
        onPointerLeave={handlePhotoLeave}
        aria-label={media.title.replace('\n', ' ')}
        className="relative hidden min-h-[100dvh] overflow-hidden bg-berry-900 lg:block"
      >
        <AnimatePresence mode="wait">
          <motion.img
            key={media.src}
            src={media.src}
            alt={media.alt}
            initial={prefersReducedMotion ? false : { opacity: 0.35, scale: 1.07 }}
            animate={{ opacity: 1, scale: 1.05 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0.35 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            style={prefersReducedMotion ? undefined : { x: parallaxX, y: parallaxY }}
            className="absolute inset-0 h-full w-full object-cover object-center will-change-transform"
          />
        </AnimatePresence>

        {/* Refined layered editorial scrims */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-berry-900/45 via-transparent to-berry-900/80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-ruby-900/35 via-transparent to-transparent"
        />

        {/* Top-left floating brand lockup */}
        <div className="relative z-10 flex items-center justify-between p-9 xl:p-11">
          <Link
            to="/"
            className="inline-flex min-h-touch items-center gap-3 rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-white backdrop-blur-md transition-colors hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            aria-label="Sweety home"
          >
            <BrandMark size="sm" variant="glass" />
            <span className="text-base font-bold tracking-tight">Sweety</span>
          </Link>
        </div>

        {/* Bottom-left magazine editorial typography */}
        <div className="absolute inset-x-9 bottom-10 z-10 xl:inset-x-12 xl:bottom-12">
          <motion.div
            key={media.title}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-lg space-y-4"
          >
            <div className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-rosewash-100/95">
              <span className="h-px w-7 bg-white/60" aria-hidden="true" />
              <span>{media.kicker}</span>
            </div>

            <h2 className="font-editorial text-[clamp(2.85rem,2.1rem+2.1vw,4.1rem)] font-normal leading-[0.98] tracking-[-0.015em] text-white drop-shadow-sm">
              {photoLine1}
              {photoLine2 ? (
                <>
                  <br />
                  <span className="italic text-rosewash-200">{photoLine2}</span>
                </>
              ) : null}
            </h2>

            <p className="max-w-md text-[15px] leading-relaxed text-white/85">{media.text}</p>

            <div className="border-t border-white/20 pt-4 text-[11px] font-medium uppercase tracking-[0.14em] text-white/75">
              {media.meta || DEFAULT_MEDIA.meta}
            </div>
          </motion.div>
        </div>
      </aside>

      {/* RIGHT (Desktop) / FULL-FLOW HERO SHEET (Mobile & Tablet) */}
      <div className="relative flex min-h-[100dvh] flex-col bg-[#FFFCFC]">
        {/* Mobile & Tablet Full-Bleed Editorial Hero Header (< lg) */}
        <div className="relative h-[200px] w-full shrink-0 overflow-hidden bg-berry-900 sm:h-[228px] md:h-[240px] lg:hidden">
          <AnimatePresence mode="wait">
            <motion.img
              key={media.src}
              src={media.src}
              alt={media.alt}
              initial={prefersReducedMotion ? false : { opacity: 0.4, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0.4 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 h-full w-full object-cover object-[50%_38%]"
            />
          </AnimatePresence>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-berry-900/45 via-berry-900/10 to-berry-900/80"
          />

          <header className="relative z-10 flex w-full items-center justify-between gap-3 px-4 pt-[max(0.85rem,env(safe-area-inset-top))] sm:px-6">
            <Link
              to="/"
              className="inline-flex min-h-touch items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-white backdrop-blur-md transition-colors hover:bg-white/25"
              aria-label="Sweety home"
            >
              <BrandMark size="sm" variant="glass" />
              <span className="text-sm font-bold tracking-tight">Sweety</span>
            </Link>

            <div className="flex items-center gap-2">
              <ThemeToggle variant="overlay" />
              <Link
                to="/"
                className="inline-flex min-h-touch items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/25"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Home</span>
              </Link>
            </div>
          </header>

          <div className="absolute inset-x-5 bottom-9 z-10 sm:inset-x-7 md:inset-x-0 md:mx-auto md:max-w-[460px] md:px-2">
            <div className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-rosewash-100/95">
              <span className="h-px w-5 bg-white/60" aria-hidden="true" />
              <span>{media.kicker}</span>
            </div>
            <p className="font-editorial mt-1 text-[1.95rem] font-normal leading-[1.02] tracking-[-0.01em] text-white drop-shadow-sm sm:text-[2.25rem]">
              {photoLine1}{' '}
              {photoLine2 ? <span className="italic text-rosewash-200">{photoLine2}</span> : null}
            </p>
          </div>
        </div>

        {/* Soft ambient radial wash (Desktop only) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0 hidden h-80 w-80 rounded-full opacity-55 blur-3xl lg:block"
          style={{
            background:
              'radial-gradient(circle, rgba(250, 221, 226, 0.55) 0%, rgba(255, 252, 252, 0) 72%)',
          }}
        />

        {/* Desktop Minimal Top Header */}
        <header className="relative z-10 hidden w-full items-center justify-end gap-2.5 px-10 pb-2 pt-[max(1.1rem,env(safe-area-inset-top))] lg:flex">
          <ThemeToggle />
          <Link
            to="/"
            className="inline-flex min-h-touch items-center gap-2 rounded-full border border-berry-200/70 bg-white px-4 text-sm font-medium text-berry-700 shadow-[0_2px_10px_-6px_rgba(51,16,26,0.18)] transition-all duration-150 hover:border-ruby-200 hover:bg-rosewash-50 hover:text-ruby-700 active:translate-y-px"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to home</span>
          </Link>
        </header>

        {/* Frameless Editorial Auth Canvas */}
        <main
          id="auth-main"
          className="relative z-20 -mt-6 flex flex-1 flex-col items-center rounded-t-[28px] bg-[#FFFCFC] px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-7 shadow-[0_-12px_32px_-18px_rgba(51,16,26,0.22)] sm:px-8 lg:mt-0 lg:justify-center lg:rounded-none lg:px-14 lg:py-6 lg:shadow-none"
        >
          <div className="w-full max-w-[440px]">
            {/* Minimalist Hairline Mode Switcher (No boxed rectangle!) */}
            <nav
              aria-label="Authentication mode"
              className="mb-8 flex items-center gap-7 border-b border-berry-200/55"
            >
              <Link
                to="/login"
                className={`relative inline-flex min-h-touch items-center pb-1 text-sm font-semibold transition-colors ${
                  !isRegister ? 'text-berry-900' : 'text-berry-400 hover:text-berry-700'
                }`}
              >
                <span>Sign in</span>
                {!isRegister ? (
                  <motion.span
                    layoutId="auth-mode-underline"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 460, damping: 36 }
                    }
                    className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-sweety-ruby"
                    aria-hidden="true"
                  />
                ) : null}
              </Link>

              <Link
                to="/register"
                className={`relative inline-flex min-h-touch items-center pb-1 text-sm font-semibold transition-colors ${
                  isRegister ? 'text-berry-900' : 'text-berry-400 hover:text-berry-700'
                }`}
              >
                <span>Create account</span>
                {isRegister ? (
                  <motion.span
                    layoutId="auth-mode-underline"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 460, damping: 36 }
                    }
                    className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-sweety-ruby"
                    aria-hidden="true"
                  />
                ) : null}
              </Link>
            </nav>

            <motion.section
              key={location.pathname}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="mb-7 space-y-2">
                <div className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-ruby-600">
                  <span
                    className="h-px w-6 bg-gradient-to-r from-ruby-500/30 to-ruby-500"
                    aria-hidden="true"
                  />
                  <span>{resolvedEyebrow}</span>
                </div>

                <h1 className="font-editorial text-[clamp(2.4rem,1.9rem+1.6vw,3.35rem)] font-normal leading-[1] tracking-[-0.015em] text-berry-900">
                  {heading}
                  {headingAccent ? (
                    <>
                      {' '}
                      <span className="sweety-hero-accent italic pr-1">{headingAccent}</span>
                    </>
                  ) : null}
                </h1>

                <p className="text-[14px] leading-relaxed text-berry-500 sm:text-[15px]">
                  {subheading}
                </p>
              </div>

              {children}

              {footer ? (
                <div className="mt-7 border-t border-berry-200/45 pt-4 text-center text-sm text-berry-500">
                  {footer}
                </div>
              ) : null}
            </motion.section>
          </div>
        </main>
      </div>
    </div>
  );
}
