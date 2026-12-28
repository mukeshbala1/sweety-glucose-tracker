import { forwardRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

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
  },
  ref,
) {
  const [visible, setVisible] = useState(false);
  const describedBy = [error ? `${id}-error` : null, hint ? `${id}-hint` : null]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-berry-900">
        {label}
      </label>

      <div className="relative flex items-center">
        <input
          ref={ref}
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy || undefined}
          className={`min-h-touch w-full rounded-2xl border bg-white/90 px-4 pr-12 text-base text-berry-900 placeholder:text-berry-400 transition-all duration-150 focus:border-ruby-500/80 focus:bg-white focus:outline-none focus:ring-4 focus:ring-ruby-500/15 ${
            error ? 'border-ruby-600' : 'border-berry-200/70 hover:border-berry-300/80'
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
            <EyeOff className="h-4.5 w-4.5" aria-hidden="true" />
          ) : (
            <Eye className="h-4.5 w-4.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {hint && !error ? (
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
