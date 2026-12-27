import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Droplet, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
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
          className="sweety-glass relative rounded-[1.5rem] px-3.5 py-2.5 sm:rounded-full sm:px-5"
        >
          <div className="flex items-center justify-between gap-3">
            {/* Brand Logo */}
            <a
              href="#home"
              className="inline-flex min-h-touch items-center gap-2.5 rounded-full pr-2 text-berry-900"
              onClick={closeMenu}
            >
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sweety-ruby text-white shadow-btn-primary">
                <Droplet className="h-5 w-5 fill-current" aria-hidden="true" />
              </span>
              <span className="text-xl font-bold tracking-tight">Sweety</span>
            </a>

            {/* Desktop navigation links */}
            <div className="hidden items-center gap-1 md:flex">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="inline-flex min-h-touch items-center rounded-full px-4 text-sm font-medium text-berry-700 transition-colors hover:bg-white/75 hover:text-ruby-600"
                >
                  {link.label}
                </a>
              ))}
            </div>

            {/* Desktop auth CTAs */}
            <div className="hidden items-center gap-2 md:flex">
              {!isLoading && isAuthenticated ? (
                <Link to="/dashboard" className="sweety-btn-primary text-sm">
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" className="sweety-btn-glass text-sm">
                    Login
                  </Link>
                  <Link to="/register" className="sweety-btn-primary text-sm">
                    Get Started
                  </Link>
                </>
              )}
            </div>

            {/* Mobile hamburger button */}
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-menu"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-touch w-touch min-h-touch min-w-touch items-center justify-center rounded-full border border-white/95 bg-white/80 text-berry-900 shadow-sm transition-colors hover:bg-white md:hidden"
            >
              {menuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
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
                  className="flex min-h-touch w-full items-center rounded-2xl px-4 text-sm font-medium text-berry-700 transition-colors hover:bg-white/80 hover:text-ruby-600"
                >
                  {link.label}
                </a>
              ))}

              <div className="flex flex-col gap-2 pt-2">
                {!isLoading && isAuthenticated ? (
                  <Link
                    to="/dashboard"
                    onClick={closeMenu}
                    className="sweety-btn-primary w-full text-sm"
                  >
                    Dashboard
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={closeMenu}
                      className="sweety-btn-glass w-full text-sm"
                    >
                      Login
                    </Link>
                    <Link
                      to="/register"
                      onClick={closeMenu}
                      className="sweety-btn-primary w-full text-sm"
                    >
                      Get Started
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
