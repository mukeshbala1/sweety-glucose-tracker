import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BrandMark } from '../common/BrandMark';
import { ThemeToggle } from '../common/ThemeToggle';
import { Container } from '../layout/Container';

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Features', href: '#features' },
  { label: 'How it works', href: '#how-it-works' },
];

export function LandingNavbar() {
  const { isAuthenticated, isLoading } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-40 w-full pt-[max(0.75rem,env(safe-area-inset-top))]">
      <Container>
        <nav
          aria-label="Primary navigation"
          className="relative rounded-2xl border border-white/95 bg-white/85 px-3.5 py-2 shadow-[0_14px_34px_-22px_rgba(51,16,26,0.18)] backdrop-blur-xl sm:rounded-full sm:px-4"
        >
          <div className="flex items-center justify-between gap-3">
            {/* Brand Logo */}
            <a
              href="#home"
              className="inline-flex min-h-touch min-w-touch items-center gap-2.5 rounded-full pr-2 text-berry-900"
              onClick={closeMenu}
            >
              <BrandMark size="md" />
              <span className="text-[19px] font-bold tracking-[-0.025em]">Sweety</span>
            </a>

            {/* Desktop navigation links */}
            <div className="hidden items-center gap-1 md:flex">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-full px-4 text-sm font-medium text-berry-700 transition-colors hover:bg-rosewash-100/75 hover:text-ruby-600"
                >
                  {link.label}
                </a>
              ))}
            </div>

            {/* Desktop auth actions (single source of Sign in + Get started on page) */}
            <div className="hidden items-center gap-2 md:flex">
              <ThemeToggle />
              {!isLoading && isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="inline-flex min-h-touch items-center justify-center rounded-full bg-sweety-ruby px-5 text-sm font-semibold text-white shadow-[0_10px_22px_-12px_rgba(140,15,42,0.6),inset_0_1px_0_rgba(255,255,255,0.22)] transition-all duration-150 hover:brightness-105 active:translate-y-px"
                >
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-full px-4 text-sm font-semibold text-berry-700 transition-colors hover:bg-rosewash-100/75 hover:text-ruby-600"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex min-h-touch items-center justify-center rounded-full bg-sweety-ruby px-5 text-sm font-semibold text-white shadow-[0_10px_22px_-12px_rgba(140,15,42,0.6),inset_0_1px_0_rgba(255,255,255,0.22)] transition-all duration-150 hover:brightness-105 active:translate-y-px"
                  >
                    Get started
                  </Link>
                </>
              )}
            </div>

            {/* Mobile controls */}
            <div className="flex items-center gap-1.5 md:hidden">
              <ThemeToggle />
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-controls="mobile-nav-menu"
                aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                className="inline-flex h-touch w-touch min-h-touch min-w-touch items-center justify-center rounded-xl border border-berry-200/70 bg-white text-berry-900 shadow-sm transition-colors hover:bg-rosewash-50"
              >
                {menuOpen ? (
                  <X className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Menu className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Mobile dropdown menu */}
          {menuOpen ? (
            <div
              id="mobile-nav-menu"
              className="mt-3 space-y-1.5 border-t border-berry-200/50 pt-3 md:hidden"
            >
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={closeMenu}
                  className="flex min-h-touch w-full items-center rounded-xl px-4 text-sm font-medium text-berry-700 transition-colors hover:bg-rosewash-50 hover:text-ruby-600"
                >
                  {link.label}
                </a>
              ))}

              <div className="flex flex-col gap-2 pt-2">
                {!isLoading && isAuthenticated ? (
                  <Link
                    to="/dashboard"
                    onClick={closeMenu}
                    className="inline-flex min-h-touch w-full items-center justify-center rounded-xl bg-sweety-ruby px-5 text-sm font-semibold text-white shadow-sm"
                  >
                    Dashboard
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={closeMenu}
                      className="inline-flex min-h-touch w-full items-center justify-center rounded-xl border border-berry-200/80 bg-white px-5 text-sm font-semibold text-berry-800 hover:bg-rosewash-50"
                    >
                      Sign in
                    </Link>
                    <Link
                      to="/register"
                      onClick={closeMenu}
                      className="inline-flex min-h-touch w-full items-center justify-center rounded-xl bg-sweety-ruby px-5 text-sm font-semibold text-white shadow-sm"
                    >
                      Get started
                    </Link>
                  </>
                )}
              </div>
            </div>
          ) : null}
        </nav>
      </Container>
    </header>
  );
}
