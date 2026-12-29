import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  BarChart3,
  LayoutDashboard,
  ListChecks,
  Loader2,
  LogOut,
  Menu,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSelectedDate } from '../../context/SelectedDateContext';
import { getInitials } from '../../lib/glucose';
import { prefetchRoute } from '../../lib/prefetch';
import { BrandMark } from '../common/BrandMark';
import { ThemeToggle } from '../common/ThemeToggle';
import { Container } from './Container';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/readings', label: 'Readings', icon: ListChecks },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const { today, selectedDate, setSelectedDate } = useSelectedDate();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const logoutBusyRef = useRef(false);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLogout = async () => {
    if (logoutBusyRef.current) return;
    logoutBusyRef.current = true;
    setSigningOut(true);
    setLogoutError('');
    setMenuOpen(false);
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      setLogoutError("Couldn't sign you out right now. Please check your connection and try again.");
    } finally {
      logoutBusyRef.current = false;
      setSigningOut(false);
    }
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex min-h-touch items-center gap-2 rounded-full px-3.5 text-sm font-semibold transition-all duration-150 ${
      isActive
        ? 'bg-sweety-ruby text-white shadow-btn-primary'
        : 'text-berry-700 hover:bg-white/80 hover:text-ruby-600'
    }`;

  const mobileLinkClass = ({ isActive }) =>
    `flex min-h-touch w-full items-center gap-2.5 rounded-2xl px-4 text-sm font-semibold transition-colors ${
      isActive ? 'bg-sweety-ruby text-white shadow-sm' : 'text-berry-700 hover:bg-white/80'
    }`;

  return (
    <div className="flex min-h-[100dvh] w-full flex-col">
      <a href="#dashboard-main" className="skip-link">
        Skip to content
      </a>

      <header className="sticky top-0 z-40 w-full bg-gradient-to-b from-rosewash-50/90 via-rosewash-50/55 to-transparent pb-1 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <Container>
          <nav
            aria-label="Workspace navigation"
            className="rounded-2xl border border-white/95 bg-white/85 px-3 py-2 shadow-[0_14px_34px_-22px_rgba(51,16,26,0.18)] backdrop-blur-xl sm:px-4 lg:rounded-full"
          >
            <div className="flex items-center justify-between gap-2 sm:gap-3">
              {/* Brand */}
              <NavLink
                to="/dashboard"
                className="inline-flex min-h-touch shrink-0 items-center gap-2.5 rounded-full pr-1"
                onClick={() => setMenuOpen(false)}
              >
                <BrandMark size="md" />
                <span className="text-lg font-bold tracking-tight text-berry-900 sm:text-xl">
                  Sweety
                </span>
              </NavLink>

              {/* Desktop Navigation Tabs */}
              <div className="hidden items-center gap-1 lg:flex">
                {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onMouseEnter={() => prefetchRoute(to)}
                    onFocus={() => prefetchRoute(to)}
                    className={navLinkClass}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </div>

              {/* Right Utilities */}
              <div className="flex items-center gap-2">
                {/* Functional Date Selector (compact on mobile, inline on sm+) */}
                <label className="hidden min-h-touch items-center rounded-full border border-white/95 bg-white/85 px-3.5 shadow-sm sm:inline-flex">
                  <span className="sr-only">Selected date</span>
                  <input
                    type="date"
                    value={selectedDate}
                    max={today}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    aria-label="Selected date"
                    className="min-h-touch bg-transparent text-xs font-semibold text-berry-900 focus:outline-none sm:text-sm"
                  />
                </label>

                {/* Theme Toggle */}
                <ThemeToggle />

                {/* User Initials Chip */}
                <NavLink
                  to="/settings"
                  title={user?.name || 'Account settings'}
                  aria-label={`Account settings for ${user?.name || 'user'}`}
                  className="hidden h-touch w-touch min-h-touch min-w-touch items-center justify-center rounded-full border border-white/95 bg-rosewash-100 text-xs font-bold text-ruby-700 shadow-sm transition-colors hover:bg-white sm:inline-flex"
                >
                  {getInitials(user?.name)}
                </NavLink>

                {/* Desktop Logout */}
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={signingOut}
                  aria-label={signingOut ? 'Signing out' : 'Sign out'}
                  title="Sign out"
                  className="hidden min-h-touch items-center gap-1.5 rounded-full border border-berry-200/70 bg-white px-3.5 text-sm font-semibold text-berry-700 shadow-sm transition-colors hover:bg-rosewash-50 hover:text-ruby-600 disabled:cursor-not-allowed disabled:opacity-65 lg:inline-flex"
                >
                  {signingOut ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span className="hidden xl:inline">{signingOut ? 'Signing out…' : 'Logout'}</span>
                </button>

                {/* Mobile/Tablet Hamburger */}
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-controls="workspace-mobile-nav"
                  aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                  className="inline-flex h-touch w-touch min-h-touch min-w-touch items-center justify-center rounded-full border border-white/95 bg-white/80 text-berry-900 shadow-sm transition-colors hover:bg-white lg:hidden"
                >
                  {menuOpen ? (
                    <X className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Menu className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* Mobile/Tablet Dropdown Navigation */}
            {menuOpen ? (
              <div
                id="workspace-mobile-nav"
                className="mt-3 space-y-2 border-t border-berry-200/50 pt-3 lg:hidden"
              >
                {/* Date picker for narrow phones */}
                <label className="flex min-h-touch w-full items-center gap-2.5 rounded-2xl border border-white/95 bg-white/85 px-4 sm:hidden">
                  <span className="text-xs font-semibold text-berry-500">Date</span>
                  <input
                    type="date"
                    value={selectedDate}
                    max={today}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    aria-label="Selected date"
                    className="ml-auto min-h-touch bg-transparent text-sm font-semibold text-berry-900 focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      onClick={() => setMenuOpen(false)}
                      className={mobileLinkClass}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{label}</span>
                    </NavLink>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-berry-200/50 pt-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rosewash-100 text-xs font-bold text-ruby-700">
                      {getInitials(user?.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-berry-900">{user?.name}</p>
                      <p className="truncate text-xs text-berry-500">{user?.email}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={signingOut}
                    className="sweety-btn-glass shrink-0 px-4 text-sm"
                  >
                    {signingOut ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                    )}
                    {signingOut ? 'Signing out…' : 'Logout'}
                  </button>
                </div>
              </div>
            ) : null}
          </nav>
        </Container>
      </header>

      <main
        id="dashboard-main"
        className="w-full flex-1 py-3.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:py-4 lg:py-4"
      >
        <Container>
          {logoutError ? (
            <div
              role="alert"
              className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-ruby-300 bg-status-highBg px-4 py-2.5 text-sm font-medium text-ruby-800"
            >
              <span className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-ruby-600" aria-hidden="true" />
                {logoutError}
              </span>
              <button
                type="button"
                onClick={() => setLogoutError('')}
                aria-label="Dismiss error"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ruby-700 hover:bg-white/60"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}
          <motion.div
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            {children}
          </motion.div>
        </Container>
      </main>
    </div>
  );
}
