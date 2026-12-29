import { useCallback } from 'react';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock3, LockKeyhole, SlidersHorizontal } from 'lucide-react';
import { BrandMark } from '../common/BrandMark';
import { ThemeToggle } from '../common/ThemeToggle';

const DEFAULT_MEDIA = {
  src: '/images/auth-breakfast.jpg',
  alt: 'Sunlit breakfast tabletop with a flaky croissant, Greek yogurt bowl topped with fresh berries and mint leaves, and a ceramic cup of coffee',
  kicker: 'Daily balance',
  title: 'Small habits.\nDaily balance.',
  text: 'Track fasting and after-meal readings in one calm, focused space.',
  highlights: [
    { icon: Clock3, label: '4 daily slots' },
    { icon: CheckCircle2, label: 'Instant summaries' },
  ],
};

export function AuthLayout({ heading, subheading, children, footer, media = DEFAULT_MEDIA }) {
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

  const highlights = media.highlights || DEFAULT_MEDIA.highlights;

  return (
    <div className="min-h-[100dvh] w-full overflow-x-clip bg-[#FFFCFC] lg:grid lg:grid-cols-[1.05fr_1fr]">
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

        {/* Refined layered editorial scrims for high contrast & depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-berry-900/40 via-transparent to-berry-900/75"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-ruby-900/35 via-transparent to-transparent"
        />

        {/* Top-left floating brand lockup */}
        <div className="relative z-10 flex items-center justify-between p-8 xl:p-10">
          <Link
            to="/"
            className="inline-flex min-h-touch items-center gap-3 rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-white backdrop-blur-md transition-colors hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            aria-label="Sweety home"
          >
            <BrandMark size="sm" variant="glass" />
            <span className="text-base font-bold tracking-tight">Sweety</span>
          </Link>
        </div>

        {/* Bottom-left editorial copy + subtle feature pills */}
        <div className="absolute inset-x-8 bottom-8 z-10 xl:inset-x-10 xl:bottom-10">
          <motion.div
            key={media.title}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-md space-y-4"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-rosewash-200" aria-hidden="true" />
              {media.kicker}
            </span>

            <h2 className="whitespace-pre-line text-[clamp(2rem,1.4rem+1.6vw,2.9rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-white drop-shadow-sm">
              {media.title}
            </h2>

            <p className="text-[15px] leading-relaxed text-white/85">{media.text}</p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {highlights.map(({ icon: Icon, label }) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md"
                >
                  <Icon className="h-3.5 w-3.5 text-rosewash-200" aria-hidden="true" />
                  {label}
                </span>
              ))}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md">
                {isRegister ? (
                  <SlidersHorizontal className="h-3.5 w-3.5 text-rosewash-200" aria-hidden="true" />
                ) : (
                  <LockKeyhole className="h-3.5 w-3.5 text-rosewash-200" aria-hidden="true" />
                )}
                {isRegister ? 'Custom ranges' : 'Private session'}
              </span>
            </div>
          </motion.div>
        </div>
      </aside>

      {/* RIGHT (Desktop) / FULL-FLOW HERO SHEET (Mobile & Tablet) */}
      <div className="relative flex min-h-[100dvh] flex-col bg-[#FFFCFC]">
        {/* Mobile & Tablet Full-Bleed App-Style Editorial Hero Header (< lg) */}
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

          {/* Atmospheric dark-berry scrims for crisp legibility */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-berry-900/45 via-berry-900/10 to-berry-900/75"
          />

          {/* Floating glass top controls over hero photo */}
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

          {/* Crisp mobile editorial headline over hero */}
          <div className="absolute inset-x-5 bottom-9 z-10 sm:inset-x-7 md:mx-auto md:max-w-[460px] md:inset-x-0 md:px-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-rosewash-200" aria-hidden="true" />
              {media.kicker}
            </span>
            <p className="mt-1.5 text-[1.35rem] font-semibold leading-tight tracking-[-0.025em] text-white drop-shadow-sm sm:text-2xl">
              {media.title.replace('\n', ' ')}
            </p>
          </div>
        </div>

        {/* Whisper-soft radial rose accent (Desktop only) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0 hidden h-72 w-72 rounded-full opacity-60 blur-3xl lg:block"
          style={{
            background:
              'radial-gradient(circle, rgba(250, 221, 226, 0.55) 0%, rgba(255, 252, 252, 0) 72%)',
          }}
        />

        {/* Desktop Minimal Top Header (lg+) */}
        <header className="relative z-10 hidden w-full items-center justify-end gap-2.5 px-10 pb-2 pt-[max(1rem,env(safe-area-inset-top))] lg:flex">
          <ThemeToggle />
          <Link
            to="/"
            className="inline-flex min-h-touch items-center gap-2 rounded-full border border-berry-200/70 bg-white px-4 text-sm font-medium text-berry-700 shadow-[0_2px_10px_-6px_rgba(51,16,26,0.18)] transition-all duration-150 hover:border-ruby-200 hover:bg-rosewash-50 hover:text-ruby-700 active:translate-y-px"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to home</span>
          </Link>
        </header>

        {/* Overlapping Modern Bottom Sheet (Mobile/Tablet) & Clean Canvas (Desktop) */}
        <main
          id="auth-main"
          className="relative z-20 -mt-6 flex flex-1 flex-col items-center rounded-t-[28px] bg-[#FFFCFC] px-5 pt-6 pb-[max(2rem,env(safe-area-inset-bottom))] shadow-[0_-12px_32px_-18px_rgba(51,16,26,0.22)] sm:px-8 lg:mt-0 lg:justify-center lg:rounded-none lg:px-12 lg:py-4 lg:shadow-none"
        >
          <div className="w-full max-w-[420px] lg:max-w-[396px]">
            {/* Modern Segmented Mode Switcher */}
            <nav
              aria-label="Authentication mode"
              className="mb-6 grid grid-cols-2 rounded-xl border border-berry-200/60 bg-rosewash-50/80 p-1 lg:mb-7"
            >
              <Link
                to="/login"
                className={`relative flex min-h-touch items-center justify-center rounded-lg text-sm font-semibold transition-colors ${
                  !isRegister ? 'text-berry-900' : 'text-berry-500 hover:text-berry-800'
                }`}
              >
                {!isRegister ? (
                  <motion.span
                    layoutId="auth-mode-tab"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 460, damping: 36 }
                    }
                    className="absolute inset-0 rounded-lg border border-berry-200/50 bg-white shadow-[0_2px_8px_-4px_rgba(51,16,26,0.16)]"
                    aria-hidden="true"
                  />
                ) : null}
                <span className="relative z-10">Sign in</span>
              </Link>

              <Link
                to="/register"
                className={`relative flex min-h-touch items-center justify-center rounded-lg text-sm font-semibold transition-colors ${
                  isRegister ? 'text-berry-900' : 'text-berry-500 hover:text-berry-800'
                }`}
              >
                {isRegister ? (
                  <motion.span
                    layoutId="auth-mode-tab"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 460, damping: 36 }
                    }
                    className="absolute inset-0 rounded-lg border border-berry-200/50 bg-white shadow-[0_2px_8px_-4px_rgba(51,16,26,0.16)]"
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
              <div className="mb-5 space-y-1 lg:mb-6 lg:space-y-1.5">
                <h1 className="text-[clamp(1.6rem,1.4rem+0.6vw,2.05rem)] font-semibold leading-tight tracking-[-0.03em] text-berry-900">
                  {heading}
                </h1>
                <p className="text-sm leading-relaxed text-berry-500 lg:text-[15px]">{subheading}</p>
              </div>

              {children}

              {footer ? (
                <div className="mt-5 border-t border-berry-200/50 pt-4 text-center text-sm text-berry-500 lg:mt-6 lg:pt-5">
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
