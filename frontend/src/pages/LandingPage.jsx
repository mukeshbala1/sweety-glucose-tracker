import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Clock3,
  Droplet,
  History,
  SlidersHorizontal,
  UserPlus,
  NotebookPen,
  LineChart,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Container } from '../components/layout/Container';
import { LandingNavbar } from '../components/home/LandingNavbar';
import { GlassDropletHero } from '../components/home/GlassDroplet';

const FEATURES = [
  {
    icon: Clock3,
    title: 'Four daily glucose reading slots',
    description:
      'Keep every day organized across morning fasting, after breakfast, after lunch, and after dinner with clear duplicate protection.',
  },
  {
    icon: BarChart3,
    title: 'Daily and monthly reports',
    description:
      'See your highest, lowest, average, and count summaries across today, month-to-date, and the previous calendar month.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Personal glucose tracking ranges',
    description:
      'Set the fasting and after-meal ranges you prefer to track against, and adjust them whenever your routine changes.',
  },
  {
    icon: History,
    title: 'Reading history management',
    description:
      'Review past entries by date or range, add optional notes, edit mistakes quickly, and remove readings anytime.',
  },
];

const STEPS = [
  {
    step: '01',
    icon: UserPlus,
    title: 'Create your account',
    description:
      'Sign up in seconds to keep your readings and personal tracking preferences in your own private space.',
  },
  {
    step: '02',
    icon: NotebookPen,
    title: 'Record your readings',
    description:
      'Log fasting and after-meal values with simple validation so every entry stays clean and accurate.',
  },
  {
    step: '03',
    icon: LineChart,
    title: 'Explore your reports',
    description:
      'Review clear daily snapshots and monthly patterns at a glance to stay informed over time.',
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
        <section id="home" className="scroll-mt-24 py-10 sm:py-14 lg:py-20">
          <Container>
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                className="min-w-0 space-y-6 text-center lg:text-left"
              >
                <div className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-white/95 bg-white/75 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-ruby-600 shadow-sm backdrop-blur-md">
                  <span className="h-2 w-2 rounded-full bg-ruby-500" aria-hidden="true" />
                  Personal glucose tracking
                </div>

                <h1 className="text-[clamp(2.35rem,1.45rem+3.4vw,4.35rem)] font-light leading-[1.05] tracking-[-0.03em] text-berry-900">
                  Your glucose.{' '}
                  <span className="font-normal text-ruby-600">Your journey.</span>
                </h1>

                <p className="mx-auto max-w-xl text-fluid-body leading-relaxed text-berry-500 lg:mx-0 lg:text-lg">
                  Track your daily glucose readings, discover meaningful trends, and manage your
                  personal tracking preferences in one beautifully simple space.
                </p>

                <div className="flex flex-col items-stretch justify-center gap-3 pt-1 sm:flex-row sm:items-center lg:justify-start">
                  {!isLoading && isAuthenticated ? (
                    <Link to="/dashboard" className="sweety-btn-primary text-base">
                      Go to Dashboard
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  ) : (
                    <>
                      <Link to="/register" className="sweety-btn-primary text-base">
                        Get Started
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <Link to="/login" className="sweety-btn-glass text-base">
                        Sign In
                      </Link>
                    </>
                  )}
                </div>

                <p className="text-xs text-berry-400">
                  Sample values shown in the preview illustration are for demonstration only.
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.08, ease: 'easeOut' }}
                className="min-w-0"
              >
                <GlassDropletHero />
              </motion.div>
            </div>
          </Container>
        </section>

        {/* FEATURES SECTION */}
        <section id="features" className="scroll-mt-24 py-12 sm:py-16 lg:py-20">
          <Container>
            <div className="mx-auto mb-10 max-w-2xl space-y-3 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ruby-600">
                Features
              </p>
              <h2 className="text-fluid-title font-light leading-tight tracking-tight text-berry-900">
                Everything you need for calm daily tracking.
              </h2>
              <p className="text-sm text-berry-500 sm:text-base">
                Thoughtfully structured tools that turn everyday readings into clear, readable
                patterns.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-[var(--grid-gap)] sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map(({ icon: Icon, title, description }) => (
                <article
                  key={title}
                  className="sweety-card flex h-full flex-col gap-4 p-6 transition-transform duration-200 hover:-translate-y-1 hover:shadow-glass-hover"
                >
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rosewash-100 to-rosewash-200 text-ruby-600 shadow-inner">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="space-y-2">
                    <h3 className="text-base font-semibold leading-snug text-berry-900">{title}</h3>
                    <p className="text-sm leading-relaxed text-berry-500">{description}</p>
                  </div>
                </article>
              ))}
            </div>
          </Container>
        </section>

        {/* HOW IT WORKS SECTION */}
        <section id="how-it-works" className="scroll-mt-24 py-12 sm:py-16 lg:py-20">
          <Container>
            <div className="mx-auto mb-10 max-w-2xl space-y-3 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ruby-600">
                How it works
              </p>
              <h2 className="text-fluid-title font-light leading-tight tracking-tight text-berry-900">
                Three simple steps to build a lasting rhythm.
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-[var(--grid-gap)] md:grid-cols-3">
              {STEPS.map(({ step, icon: Icon, title, description }) => (
                <article key={step} className="sweety-panel relative flex h-full flex-col gap-4 p-6 sm:p-7">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-sweety-ruby text-white shadow-btn-primary">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="numeric-light text-3xl text-rosewash-300">{step}</span>
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-lg font-semibold text-berry-900">{title}</h3>
                    <p className="text-sm leading-relaxed text-berry-500">{description}</p>
                  </div>
                </article>
              ))}
            </div>
          </Container>
        </section>

        {/* CLOSING CTA */}
        <section className="py-10 sm:py-14 lg:py-16">
          <Container>
            <div className="sweety-ruby-card relative overflow-hidden px-6 py-10 text-center sm:px-10 sm:py-12 lg:px-16">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-ruby-900/35 blur-3xl"
              />

              <div className="relative mx-auto max-w-2xl space-y-5">
                <h2 className="text-fluid-title font-light leading-tight text-white">
                  Start tracking with clarity today.
                </h2>
                <p className="text-sm leading-relaxed text-rosewash-100/90 sm:text-base">
                  Create your private Sweety account to record daily readings and customize the
                  tracking ranges that fit you best.
                </p>
                <div className="flex flex-col items-stretch justify-center gap-3 pt-1 sm:flex-row sm:items-center">
                  {!isLoading && isAuthenticated ? (
                    <Link to="/dashboard" className="sweety-btn-white text-base">
                      Open Dashboard
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  ) : (
                    <>
                      <Link to="/register" className="sweety-btn-white text-base">
                        Get Started
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <Link
                        to="/login"
                        className="sweety-btn border border-white/35 bg-white/10 text-base text-white backdrop-blur-sm hover:bg-white/20"
                      >
                        Sign In
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </div>
          </Container>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="mt-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-4">
        <Container>
          <div className="sweety-glass rounded-panel px-5 py-6 sm:px-7">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sweety-ruby text-white shadow-sm">
                  <Droplet className="h-4 w-4 fill-current" aria-hidden="true" />
                </span>
                <div>
                  <span className="block text-base font-bold text-berry-900">Sweety</span>
                  <span className="block text-xs text-berry-500">Personal blood glucose tracking</span>
                </div>
              </div>

              <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-berry-700">
                <a href="#home" className="inline-flex min-h-touch items-center hover:text-ruby-600">
                  Home
                </a>
                <a href="#features" className="inline-flex min-h-touch items-center hover:text-ruby-600">
                  Features
                </a>
                <a href="#how-it-works" className="inline-flex min-h-touch items-center hover:text-ruby-600">
                  How it works
                </a>
                <Link to="/login" className="inline-flex min-h-touch items-center hover:text-ruby-600">
                  Login
                </Link>
                <Link to="/register" className="inline-flex min-h-touch items-center hover:text-ruby-600">
                  Get Started
                </Link>
              </nav>
            </div>

            <div className="mt-5 border-t border-berry-200/50 pt-4 text-xs leading-relaxed text-berry-500">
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
