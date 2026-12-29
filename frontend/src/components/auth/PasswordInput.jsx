import { forwardRef, useState } from 'react';
import { ArrowBigUp, Eye, EyeOff, Lock } from 'lucide-react';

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
    variant = 'default',
  },
  ref,
) {
  const isEditorial = variant === 'editorial';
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
      <label
        htmlFor={id}
        className={
          isEditorial
            ? 'block text-[11px] font-bold uppercase tracking-[0.14em] text-berry-500'
            : 'block text-[13px] font-semibold text-berry-900'
        }
      >
        {label}
      </label>

      <div className={isEditorial ? 'group relative flex items-center' : 'relative flex items-center'}>
        <Lock
          className={`pointer-events-none absolute h-4 w-4 transition-colors ${
            isEditorial
              ? 'left-0 text-berry-400 group-focus-within:text-ruby-600'
              : 'left-3.5 text-berry-400'
          }`}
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
          className={
            isEditorial
              ? `min-h-touch w-full rounded-none border-0 border-b bg-transparent pl-7 text-[15px] font-medium text-berry-900 placeholder:font-normal placeholder:text-berry-400/80 transition-colors duration-150 focus:outline-none ${
                  capsLockOn ? 'pr-[7rem]' : 'pr-11'
                } ${
                  error
                    ? 'border-ruby-600'
                    : 'border-berry-200/90 hover:border-berry-300 focus:border-ruby-600'
                }`
              : `min-h-touch w-full rounded-xl border bg-white pl-10 text-[15px] text-berry-900 placeholder:text-berry-400 shadow-[0_1px_2px_rgba(51,16,26,0.04)] transition-all duration-150 focus:border-ruby-500 focus:outline-none focus:ring-4 focus:ring-ruby-500/15 ${
                  capsLockOn ? 'pr-[7.25rem]' : 'pr-12'
                } ${
                  error ? 'border-ruby-600' : 'border-berry-200/80 hover:border-berry-300'
                }`
          }
        />

        {isEditorial ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] origin-left scale-x-0 bg-sweety-ruby transition-transform duration-200 ease-out group-focus-within:scale-x-100"
          />
        ) : null}

        <div className={`absolute flex items-center gap-0.5 ${isEditorial ? 'right-0' : 'right-1'}`}>
          {capsLockOn ? (
            <span
              id={`${id}-capslock`}
              role="status"
              aria-live="polite"
              title="Caps Lock is on"
              className="pointer-events-none inline-flex h-6 shrink-0 items-center gap-0.5 rounded-md border border-amber-200/90 bg-status-cautionBg px-1.5 text-[10px] font-bold uppercase tracking-wide text-status-caution"
            >
              <ArrowBigUp className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Caps
            </span>
          ) : null}

          <button
            type="button"
            onClick={() => setVisible((prev) => !prev)}
            aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            aria-pressed={visible}
            className="inline-flex h-touch w-touch min-h-touch min-w-touch shrink-0 items-center justify-center rounded-xl text-berry-500 transition-colors hover:bg-rosewash-100/80 hover:text-ruby-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ruby-600"
          >
            {visible ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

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
