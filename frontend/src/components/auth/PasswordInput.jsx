import { forwardRef, useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';

export const PasswordInput = forwardRef(function PasswordInput(
  {
    id,
    name,
    label,
    value,
    onChange,
    autoComplete,
    placeholder,
    error,
    hint,
    required = true,
    showStrength = false,
  },
  ref,
) {
  const [visible, setVisible] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);

  const handleKeyState = (event) => {
    if (typeof event.getModifierState === 'function') {
      setCapsLockOn(event.getModifierState('CapsLock'));
    }
  };

  const describedBy = [
    error ? `${id}-error` : null,
    hint ? `${id}-hint` : null,
    capsLockOn ? `${id}-capslock` : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-semibold text-berry-900">
        {label}
      </label>

      <div className="relative flex items-center">
        <Lock
          className="pointer-events-none absolute left-3.5 h-4 w-4 text-berry-400"
          aria-hidden="true"
        />

        <input
          ref={ref}
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          onKeyUp={handleKeyState}
          onKeyDown={handleKeyState}
          onBlur={() => setCapsLockOn(false)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy || undefined}
          className={`min-h-touch w-full rounded-2xl border bg-white pl-10 pr-12 text-base text-berry-900 placeholder:text-berry-400 transition-all duration-150 focus:border-ruby-500/80 focus:outline-none focus:ring-4 focus:ring-ruby-500/15 ${
            error ? 'border-ruby-600' : 'border-berry-200/80 hover:border-berry-300'
          }`}
        />

        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          className="absolute right-1 inline-flex h-touch w-touch min-h-touch min-w-touch items-center justify-center rounded-xl text-berry-500 transition-colors hover:bg-rosewash-100/80 hover:text-ruby-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ruby-600"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {capsLockOn ? (
        <p id={`${id}-capslock`} className="text-xs font-medium text-status-caution">
          Caps Lock is on.
        </p>
      ) : null}

      {showStrength && value ? (
        <PasswordStrengthBar password={value} />
      ) : hint && !error ? (
        <p id={`${id}-hint`} className="text-xs text-berry-500">
          {hint}
        </p>
      ) : null}

      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-ruby-600">
          {error}
        </p>
      ) : null}
    </div>
  );
});

function PasswordStrengthBar({ password }) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 10 && /[A-Z]/.test(password) && /[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) && password.length >= 8) score += 1;

  const clamped = Math.max(1, Math.min(3, score));
  const label = clamped === 1 ? 'Weak' : clamped === 2 ? 'Good' : 'Strong';
  const color =
    clamped === 1 ? 'bg-ruby-500' : clamped === 2 ? 'bg-status-caution' : 'bg-status-target';
  const textColor =
    clamped === 1 ? 'text-ruby-600' : clamped === 2 ? 'text-status-caution' : 'text-status-target';

  return (
    <div className="flex items-center gap-2 pt-0.5" aria-live="polite">
      <div className="grid flex-1 grid-cols-3 gap-1.5" aria-hidden="true">
        {[1, 2, 3].map((step) => (
          <span
            key={step}
            className={`h-1 rounded-full transition-colors duration-200 ${
              step <= clamped ? color : 'bg-berry-200/60'
            }`}
          />
        ))}
      </div>
      <span className={`text-[11px] font-semibold ${textColor}`}>{label}</span>
    </div>
  );
}
