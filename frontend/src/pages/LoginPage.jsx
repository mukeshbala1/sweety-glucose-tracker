import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader2, LockKeyhole, Mail } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';
import { PasswordInput } from '../components/auth/PasswordInput';
import { useAuth } from '../context/AuthContext';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function LoginPage() {
  const { login, sessionNotice, clearSessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from?.startsWith?.('/') ? location.state.from : '/dashboard';

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setServerError('');
    try {
      await login({
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      setServerError(error?.message || 'Unable to sign in right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      heading="Welcome back"
      subheading="Sign in to continue tracking your glucose."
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
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
          <label htmlFor="login-email" className="block text-[13px] font-semibold text-berry-900">
            Email address
          </label>
          <div className="relative flex items-center">
            <Mail
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-berry-400"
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
              className={`min-h-touch w-full rounded-2xl border bg-white pl-10 pr-4 text-base text-berry-900 placeholder:text-berry-400 transition-all duration-150 focus:border-ruby-500/80 focus:outline-none focus:ring-4 focus:ring-ruby-500/15 ${
                errors.email ? 'border-ruby-600' : 'border-berry-200/80 hover:border-berry-300'
              }`}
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
          error={errors.password}
        />

        <button
          type="submit"
          disabled={submitting}
          className="mt-1 inline-flex min-h-touch w-full items-center justify-center gap-2 rounded-full bg-sweety-ruby px-6 text-sm font-semibold text-white shadow-[0_12px_24px_-12px_rgba(140,15,42,0.55)] transition-all duration-150 hover:brightness-105 active:translate-y-px active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Signing in&hellip;
            </>
          ) : (
            <>
              Sign in
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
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
