import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';
import { PasswordInput } from '../components/auth/PasswordInput';
import { useAuth } from '../context/AuthContext';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72;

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
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setServerError('');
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
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      heading="Create your account"
      subheading="Start your daily glucose tracking journey."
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
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
          <label htmlFor="register-name" className="block text-sm font-semibold text-berry-900">
            Full name
          </label>
          <input
            id="register-name"
            name="name"
            type="text"
            autoComplete="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Maya Patel"
            required
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'register-name-error' : undefined}
            className={`min-h-touch w-full rounded-2xl border bg-white/90 px-4 text-base text-berry-900 placeholder:text-berry-400 transition-all duration-150 focus:border-ruby-500/80 focus:bg-white focus:outline-none focus:ring-4 focus:ring-ruby-500/15 ${
              errors.name ? 'border-ruby-600' : 'border-berry-200/70 hover:border-berry-300/80'
            }`}
          />
          {errors.name ? (
            <p id="register-name-error" role="alert" className="text-xs font-medium text-ruby-600">
              {errors.name}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-email" className="block text-sm font-semibold text-berry-900">
            Email address
          </label>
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
            className={`min-h-touch w-full rounded-2xl border bg-white/90 px-4 text-base text-berry-900 placeholder:text-berry-400 transition-all duration-150 focus:border-ruby-500/80 focus:bg-white focus:outline-none focus:ring-4 focus:ring-ruby-500/15 ${
              errors.email ? 'border-ruby-600' : 'border-berry-200/70 hover:border-berry-300/80'
            }`}
          />
          {errors.email ? (
            <p id="register-email-error" role="alert" className="text-xs font-medium text-ruby-600">
              {errors.email}
            </p>
          ) : null}
        </div>

        <PasswordInput
          id="register-password"
          name="password"
          label="Password"
          value={form.password}
          onChange={handleChange}
          autoComplete="new-password"
          placeholder="At least 8 characters"
          hint="Use 8 or more characters."
          error={errors.password}
        />

        <PasswordInput
          id="register-confirm-password"
          name="confirmPassword"
          label="Confirm password"
          value={form.confirmPassword}
          onChange={handleChange}
          autoComplete="new-password"
          placeholder="Re-enter your password"
          error={errors.confirmPassword}
        />

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-touch w-full items-center justify-center gap-2 rounded-full bg-sweety-ruby px-6 text-sm font-semibold text-white shadow-[0_10px_22px_-12px_rgba(140,15,42,0.55)] transition-all duration-150 hover:brightness-105 active:translate-y-px active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Creating account&hellip;
            </>
          ) : (
            <>
              Create account
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>
    </AuthLayout>
  );
}
