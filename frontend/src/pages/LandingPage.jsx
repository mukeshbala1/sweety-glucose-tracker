import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Clock3,
  History,
  LineChart,
  LockKeyhole,
  NotebookPen,
  SlidersHorizontal,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Container } from '../components/layout/Container';
import { BrandMark } from '../components/common/BrandMark';
import { LandingNavbar } from '../components/home/LandingNavbar';
import { FoodPlateShowcase } from '../components/home/FoodPlateShowcase';

const FEATURES = [
  {
    icon: Clock3,
    title: 'Four daily slots',
    description:
      'Log morning fasting, after breakfast, after lunch, and after dinner with built-in duplicate protection.',
  },
  {
    icon: BarChart3,
    title: 'Clear period reports',
    description:
      'View highest, lowest, average, and count summaries across daily, month-to-date, and previous calendar month views.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Personal target ranges',
    description:
      'Configure fasting and after-meal tracking ranges with smooth dual-handle sliders tailored to your routine.',
  },
  {
    icon: History,
    title: 'Full reading history',
    description:
      'Filter past entries by date range or meal slot, add notes, edit mistakes fast, and delete entries cleanly.',
  },
];

const STEPS = [
  {
    step: '01',
    icon: UserPlus,
    title: 'Create your account',
    description:
      'Set up a private workspace in seconds with secure cookie-based authentication.',
  },
  {
    step: '02',
    icon: NotebookPen,
    title: 'Record your readings',
    description:
      'Add fasting and post-meal glucose values with instant validation and slot guidance.',
  },
  {
    step: '03',
    icon: LineChart,
    title: 'Review your trends',
    description:
      'Explore daily balance rings, interactive trend charts, and clean monthly summaries.',
  },
];

export function LandingPage() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <div className="flex min-h-[100dvh] w-full flex-col overflow-x-clip">
      <a href="#home" className="skip-link">
        Skip to content
      </a>

      <LandingNavbar />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section id="home" className="scroll-mt-24 py-8 sm:py-12 lg:py-16">
          <Container>
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.06fr_0.94fr] lg:gap-12">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                className="min-w-0 space-y-6 text-center lg:text-left"
              >
                <div className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-ruby-600 lg:justify-start">
                  <span
                    className="h-px w-7 bg-gradient-to-r from-ruby-500/30 to-ruby-500"
                    aria-hidden="true"
                  />
                  <span>Personal glucose tracking</span>
                </div>

                <h1 className="font-editorial text-[clamp(3.1rem,2rem+4.5vw,5.4rem)] font-normal leading-[0.98] tracking-[-0.015em] text-berry-900">
                  Your glucose.{' '}
                  <br className="hidden sm:block" />
                  <span className="sweety-hero-accent italic pr-1.5">Your journey.</span>
                </h1>

                <p className="mx-auto max-w-[30rem] text-[15px] font-normal leading-[1.7] tracking-[-0.005em] text-berry-500 sm:text-[17px] lg:mx-0">
                  Track daily glucose readings, uncover meaningful trends, and keep your personal
                  target ranges in one calm, focused space.
                </p>

                <div className="flex flex-col items-stretch justify-center gap-3 pt-1 sm:flex-row sm:items-center lg:justify-start">
                  {!isLoading && isAuthenticated ? (
                    <Link
                      to="/dashboard"
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-sweety-ruby px-6 text-[15px] font-semibold text-white shadow-[0_14px_26px_-12px_rgba(140,15,42,0.58),inset_0_1px_0_rgba(255,255,255,0.22)] transition-all duration-150 hover:brightness-105 active:translate-y-px"
                    >
                      Open dashboard
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  ) : (
                    <>
                      <Link
                        to="/register"
                        className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-sweety-ruby px-6 text-[15px] font-semibold text-white shadow-[0_14px_26px_-12px_rgba(140,15,42,0.58),inset_0_1px_0_rgba(255,255,255,0.22)] transition-all duration-150 hover:brightness-105 active:translate-y-px"
                      >
                        Start tracking free
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <a
                        href="#how-it-works"
                        className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-berry-200/80 bg-white/90 px-5 text-[15px] font-semibold text-berry-800 shadow-[0_1px_2px_rgba(51,16,26,0.04)] transition-colors hover:bg-white hover:text-ruby-600"
                      >
                        See how it works
                      </a>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-1 text-xs font-medium text-berry-400 lg:justify-start">
                  <span className="inline-flex items-center gap-1.5">
                    <LockKeyhole className="h-3.5 w-3.5 text-berry-400" aria-hidden="true" />
                    Private account isolation
                  </span>
                  <span className="hidden sm:inline" aria-hidden="true">&middot;</span>
                  <span>Preview illustration uses sample values</span>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.48, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
                className="min-w-0"
              >
                <FoodPlateShowcase />
              </motion.div>
            </div>
          </Container>
        </section>

        {/* FEATURES SECTION */}
        <section id="features" className="scroll-mt-24 py-12 sm:py-16">
          <Container>
            <div className="mx-auto mb-10 max-w-2xl space-y-2.5 text-center">
              <div className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-ruby-600">
                <span className="h-px w-6 bg-ruby-500/60" aria-hidden="true" />
                <span>Features</span>
                <span className="h-px w-6 bg-ruby-500/60" aria-hidden="true" />
              </div>
              <h2 className="font-editorial text-[clamp(2.25rem,1.7rem+2vw,3.3rem)] font-normal leading-[1.04] tracking-[-0.015em] text-berry-900">
                Designed for{' '}
                <span className="sweety-hero-accent italic pr-1">calm</span> daily tracking.
              </h2>
              <p className="text-sm text-berry-500 sm:text-[15px]">
                Every tool you need to turn everyday readings into clear, readable patterns.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map(({ icon: Icon, title, description }) => (
                <article
                  key={title}
                  className="flex h-full flex-col gap-4 rounded-[22px] border border-white/95 bg-white/90 p-6 shadow-[0_14px_34px_-22px_rgba(51,16,26,0.16)] backdrop-blur-xl transition-transform duration-200 hover:-translate-y-1 hover:shadow-[0_18px_40px_-22px_rgba(140,15,42,0.22)]"
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-rosewash-100/90 text-ruby-600">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="space-y-1.5">
                    <h3 className="text-[15px] font-bold leading-snug text-berry-900">{title}</h3>
                    <p className="text-sm leading-relaxed text-berry-500">{description}</p>
                  </div>
                </article>
              ))}
            </div>
          </Container>
        </section>

        {/* HOW IT WORKS SECTION */}
        <section id="how-it-works" className="scroll-mt-24 py-12 sm:py-16">
          <Container>
            <div className="mx-auto mb-10 max-w-2xl space-y-2.5 text-center">
              <div className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-ruby-600">
                <span className="h-px w-6 bg-ruby-500/60" aria-hidden="true" />
                <span>How it works</span>
                <span className="h-px w-6 bg-ruby-500/60" aria-hidden="true" />
              </div>
              <h2 className="font-editorial text-[clamp(2.25rem,1.7rem+2vw,3.3rem)] font-normal leading-[1.04] tracking-[-0.015em] text-berry-900">
                Three steps to a{' '}
                <span className="sweety-hero-accent italic pr-1">lasting rhythm.</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {STEPS.map(({ step, icon: Icon, title, description }) => (
                <article
                  key={step}
                  className="relative flex h-full flex-col gap-4 rounded-[22px] border border-white/95 bg-white/90 p-6 shadow-[0_14px_34px_-22px_rgba(51,16,26,0.16)] backdrop-blur-xl sm:p-7"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-sweety-ruby text-white shadow-[0_10px_20px_-10px_rgba(140,15,42,0.55)]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="numeric-light text-3xl font-bold text-rosewash-200">{step}</span>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-berry-900">{title}</h3>
                    <p className="text-sm leading-relaxed text-berry-500">{description}</p>
                  </div>
                </article>
              ))}
            </div>
          </Container>
        </section>

        {/* CLOSING EDITORIAL BAND (Single crisp action — no repeated button pairs) */}
        <section className="py-10 sm:py-14">
          <Container>
            <div className="relative overflow-hidden rounded-[26px] border border-ruby-800/30 bg-sweety-ruby px-6 py-10 text-center shadow-[0_24px_50px_-24px_rgba(140,15,42,0.5)] sm:px-10 sm:py-12 lg:px-14">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-ruby-900/45 blur-3xl"
              />

              <div className="relative mx-auto max-w-xl space-y-4">
                <h2 className="font-editorial text-[clamp(2.2rem,1.7rem+1.8vw,3.15rem)] font-normal leading-[1.04] tracking-[-0.015em] text-white">
                  Built for clarity,{' '}
                  <span className="italic text-rosewash-200">every single day.</span>
                </h2>
                <p className="text-sm leading-relaxed text-rosewash-100/90 sm:text-[15px]">
                  Your readings, trends, and personal ranges stay organized in one private place.
                </p>
                <div className="pt-2">
                  <Link
                    to={!isLoading && isAuthenticated ? '/dashboard' : '/register'}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-white px-6 text-[15px] font-semibold text-ruby-700 shadow-[0_12px_24px_-12px_rgba(51,16,26,0.35)] transition-all duration-150 hover:bg-rosewash-50 active:translate-y-px"
                  >
                    {!isLoading && isAuthenticated ? 'Go to dashboard' : 'Create your account'}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </Container>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="pb-[max(2rem,env(safe-area-inset-bottom))] pt-2">
        <Container>
          <div className="rounded-[22px] border border-white/95 bg-white/85 px-5 py-6 shadow-[0_10px_28px_-22px_rgba(51,16,26,0.16)] backdrop-blur-xl sm:px-7">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="flex items-center gap-2.5">
                <BrandMark size="sm" />
                <div>
                  <span className="block text-sm font-bold text-berry-900">Sweety</span>
                  <span className="block text-xs text-berry-500">Personal blood glucose tracking</span>
                </div>
              </div>

              <nav
                aria-label="Footer navigation"
                className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-berry-600"
              >
                <a href="#home" className="inline-flex min-h-touch min-w-touch items-center justify-center hover:text-ruby-600">
                  Home
                </a>
                <a href="#features" className="inline-flex min-h-touch items-center hover:text-ruby-600">
                  Features
                </a>
                <a
                  href="#how-it-works"
                  className="inline-flex min-h-touch items-center hover:text-ruby-600"
                >
                  How it works
                </a>
              </nav>
            </div>

            <div className="mt-4 border-t border-berry-200/50 pt-4 text-xs leading-relaxed text-berry-500">
              Sweety is a personal tracking tool and does not provide medical advice, diagnosis, or
              treatment. Default tracking ranges are configurable preferences only — please consult
              a qualified healthcare professional for medical guidance.
            </div>
          </div>
        </Container>
      </footer>
    </div>
  );
}
