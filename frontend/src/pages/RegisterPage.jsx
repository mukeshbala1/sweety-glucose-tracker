import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Check, Clock, Loader2, LockKeyhole, Mail, User } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';
import { PasswordInput } from '../components/auth/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { prefetchRoute } from '../lib/prefetch';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72;
const SLOW_SERVER_DELAY_MS = 2500;

function getUtf8ByteLength(value) {
  return new TextEncoder().encode(value).length;
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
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
  };

  const validate = () => {
    const next = {};
    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();

    if (!name) {
      next.name = 'Full name is required.';
    } else if (name.length > 100) {
      next.name = 'Full name must be 100 characters or fewer.';
    }

    if (!email || !EMAIL_PATTERN.test(email)) {
      next.email = 'Enter a valid email address.';
    }

    if (!form.password) {
      next.password = 'Password is required.';
    } else if (form.password.length < MIN_PASSWORD_LENGTH) {
      next.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    } else if (getUtf8ByteLength(form.password) > MAX_PASSWORD_BYTES) {
      next.password = 'Please choose a slightly shorter password.';
    }

    if (!form.confirmPassword) {
      next.confirmPassword = 'Please confirm your password.';
    } else if (form.confirmPassword !== form.password) {
      next.confirmPassword = 'Passwords do not match.';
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
      await register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      if (error?.fields) {
        setErrors((prev) => ({ ...prev, ...error.fields }));
      }
      setServerError(error?.message || 'Unable to create your account. Please try again.');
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

  const hasMinLen = form.password.length >= MIN_PASSWORD_LENGTH;
  const passwordsMatch =
    Boolean(form.confirmPassword) && form.confirmPassword === form.password;

  return (
    <AuthLayout
      eyebrow="Begin your journey"
      heading="Create your"
      headingAccent="account."
      subheading="Set up a calm, private space for your daily glucose tracking."
      media={{
        src: '/images/auth-register.jpg',
        alt: 'Glass jar of vanilla chia pudding layered with fresh berries, sourdough toast with ricotta and berries, and a delicate cup of golden tea on blush marble',
        kicker: 'Fresh start',
        title: 'Start simple.\nStay consistent.',
        text: 'Log daily readings, spot gentle trends, and keep your ranges personal.',
        meta: '4 Daily Slots  ·  Custom Ranges  ·  Private Space',
      }}
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            className="inline-flex min-h-touch items-center font-semibold text-ruby-600 underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form
        onSubmit={handleSubmit}
        onFocus={() => prefetchRoute('/dashboard')}
        noValidate
        className="space-y-5"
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

        {serverError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-ruby-300 bg-status-highBg px-4 py-3 text-sm font-medium text-ruby-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-ruby-600" aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        ) : null}

        {/* Full Name — Open Editorial Underline Field */}
        <div className="space-y-1.5">
          <label
            htmlFor="register-name"
            className="block text-[11px] font-bold uppercase tracking-[0.14em] text-berry-500"
          >
            Full name
          </label>
          <div className="group relative flex items-center">
            <User
              className="pointer-events-none absolute left-0 h-4 w-4 text-berry-400 transition-colors group-focus-within:text-ruby-600"
              aria-hidden="true"
            />
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Mukesh Bala"
              required
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'register-name-error' : undefined}
              className={`min-h-touch w-full rounded-none border-0 border-b bg-transparent pl-7 pr-2 text-[15px] font-medium text-berry-900 placeholder:font-normal placeholder:text-berry-400/80 transition-colors duration-150 focus:outline-none ${
                errors.name
                  ? 'border-ruby-600'
                  : 'border-berry-200/90 hover:border-berry-300 focus:border-ruby-600'
              }`}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] origin-left scale-x-0 bg-sweety-ruby transition-transform duration-200 ease-out group-focus-within:scale-x-100"
            />
          </div>
          {errors.name ? (
            <p id="register-name-error" role="alert" className="text-xs font-medium text-ruby-600">
              {errors.name}
            </p>
          ) : null}
        </div>

        {/* Email — Open Editorial Underline Field */}
        <div className="space-y-1.5">
          <label
            htmlFor="register-email"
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
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              required
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'register-email-error' : undefined}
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
            <p id="register-email-error" role="alert" className="text-xs font-medium text-ruby-600">
              {errors.email}
            </p>
          ) : null}
        </div>

        {/* Side-by-Side Password Pair (breaks the tall vertical box tower!) */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <PasswordInput
            id="register-password"
            name="password"
            label="Password"
            value={form.password}
            onChange={handleChange}
            autoComplete="new-password"
            placeholder="8+ characters"
            showStrength
            variant="editorial"
            error={errors.password}
          />

          <PasswordInput
            id="register-confirm-password"
            name="confirmPassword"
            label="Confirm password"
            value={form.confirmPassword}
            onChange={handleChange}
            autoComplete="new-password"
            placeholder="Repeat password"
            variant="editorial"
            error={errors.confirmPassword}
          />
        </div>

        {form.password || form.confirmPassword ? (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
            <span
              className={`inline-flex items-center gap-1 font-medium transition-colors ${
                hasMinLen ? 'text-status-target' : 'text-berry-400'
              }`}
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              8+ characters
            </span>
            <span
              className={`inline-flex items-center gap-1 font-medium transition-colors ${
                passwordsMatch ? 'text-status-target' : 'text-berry-400'
              }`}
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Passwords match
            </span>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="group mt-2 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-sweety-ruby px-7 text-[15px] font-semibold text-white shadow-[0_14px_28px_-12px_rgba(140,15,42,0.58),inset_0_1px_0_rgba(255,255,255,0.22)] transition-all duration-150 hover:brightness-105 active:translate-y-px active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Creating account&hellip;
            </>
          ) : (
            <>
              Create account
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
