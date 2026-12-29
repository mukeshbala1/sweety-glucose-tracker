import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Clock, Loader2, LockKeyhole, Mail } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';
import { PasswordInput } from '../components/auth/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { prefetchRoute } from '../lib/prefetch';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SLOW_SERVER_DELAY_MS = 2500;

export function LoginPage() {
  const { login, sessionNotice, clearSessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from?.startsWith?.('/') ? location.state.from : '/dashboard';

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [slowRequest, setSlowRequest] = useState(false);
  const inFlightRef = useRef(false);
  const slowTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (slowTimerRef.current) window.clearTimeout(slowTimerRef.current);
    };
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: '' } : prev));
    if (serverError) setServerError('');
    if (sessionNotice) clearSessionNotice();
  };

  const validate = () => {
    const next = {};
    const email = form.email.trim().toLowerCase();
    if (!email || !EMAIL_PATTERN.test(email)) {
      next.email = 'Enter a valid email address.';
    }
    if (!form.password) {
      next.password = 'Password is required.';
    }
    return next;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (inFlightRef.current) return;

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    inFlightRef.current = true;
    setSubmitting(true);
    setSlowRequest(false);
    setServerError('');

    if (slowTimerRef.current) window.clearTimeout(slowTimerRef.current);
    slowTimerRef.current = window.setTimeout(() => {
      setSlowRequest(true);
    }, SLOW_SERVER_DELAY_MS);

    try {
      await login({
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      setServerError(error?.message || 'Unable to sign in right now. Please try again.');
    } finally {
      if (slowTimerRef.current) {
        window.clearTimeout(slowTimerRef.current);
        slowTimerRef.current = null;
      }
      inFlightRef.current = false;
      setSlowRequest(false);
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Welcome back"
      heading="Welcome"
      headingAccent="back."
      subheading="Sign in to continue tracking your daily glucose balance."
      footer={
        <>
          New to Sweety?{' '}
          <Link
            to="/register"
            className="inline-flex min-h-touch items-center font-semibold text-ruby-600 underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form
        onSubmit={handleSubmit}
        onFocus={() => prefetchRoute('/dashboard')}
        noValidate
        className="space-y-4"
      >
        {slowRequest && submitting ? (
          <div
            role="status"
            aria-live="polite"
            className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-status-cautionBg px-4 py-3 text-xs font-medium text-status-caution"
          >
            <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              The server is taking longer than usual — it may be waking up after inactivity. Thanks
              for waiting.
            </span>
          </div>
        ) : null}

        {sessionNotice ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-2xl border border-ruby-200 bg-rosewash-100/90 px-4 py-3 text-sm text-berry-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-ruby-600" aria-hidden="true" />
            <span>{sessionNotice}</span>
          </div>
        ) : null}

        {serverError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-ruby-300 bg-status-highBg px-4 py-3 text-sm font-medium text-ruby-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-ruby-600" aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        ) : null}

        <div className="space-y-1.5">
          <label
            htmlFor="login-email"
            className="block text-[11px] font-bold uppercase tracking-[0.14em] text-berry-500"
          >
            Email address
          </label>
          <div className="group relative flex items-center">
            <Mail
              className="pointer-events-none absolute left-0 h-4 w-4 text-berry-400 transition-colors group-focus-within:text-ruby-600"
              aria-hidden="true"
            />
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              required
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
              className={`min-h-touch w-full rounded-none border-0 border-b bg-transparent pl-7 pr-2 text-[15px] font-medium text-berry-900 placeholder:font-normal placeholder:text-berry-400/80 transition-colors duration-150 focus:outline-none ${
                errors.email
                  ? 'border-ruby-600'
                  : 'border-berry-200/90 hover:border-berry-300 focus:border-ruby-600'
              }`}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] origin-left scale-x-0 bg-sweety-ruby transition-transform duration-200 ease-out group-focus-within:scale-x-100"
            />
          </div>
          {errors.email ? (
            <p id="login-email-error" role="alert" className="text-xs font-medium text-ruby-600">
              {errors.email}
            </p>
          ) : null}
        </div>

        <PasswordInput
          id="login-password"
          name="password"
          label="Password"
          value={form.password}
          onChange={handleChange}
          autoComplete="current-password"
          placeholder="Enter your password"
          variant="editorial"
          error={errors.password}
        />

        <button
          type="submit"
          disabled={submitting}
          className="group mt-3 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-sweety-ruby px-7 text-[15px] font-semibold text-white shadow-[0_14px_28px_-12px_rgba(140,15,42,0.58),inset_0_1px_0_rgba(255,255,255,0.22)] transition-all duration-150 hover:brightness-105 active:translate-y-px active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Signing in&hellip;
            </>
          ) : (
            <>
              Sign in
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </>
          )}
        </button>

        <p className="flex items-center justify-center gap-1.5 pt-1 text-center text-xs text-berry-400">
          <LockKeyhole className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Private to your account &middot; Secure cookie session</span>
        </p>
      </form>
    </AuthLayout>
  );
}
