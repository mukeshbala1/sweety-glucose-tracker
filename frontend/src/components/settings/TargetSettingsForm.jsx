import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2, SlidersHorizontal } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { SurfaceCard } from '../layout/SurfaceCard';

function parseWholeNumber(raw) {
  if (!/^\d+$/.test(String(raw).trim())) return null;
  const parsed = Number.parseInt(String(raw).trim(), 10);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function TargetSettingsForm() {
  const { user, updateTargets } = useAuth();
  const [values, setValues] = useState({
    targetFastingMin: String(user?.targets?.fastingMin ?? 80),
    targetFastingMax: String(user?.targets?.fastingMax ?? 130),
    targetPostmealMin: String(user?.targets?.postmealMin ?? 80),
    targetPostmealMax: String(user?.targets?.postmealMax ?? 180),
  });
  const [errors, setErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState('');
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user?.targets) return;
    setValues({
      targetFastingMin: String(user.targets.fastingMin),
      targetFastingMax: String(user.targets.fastingMax),
      targetPostmealMin: String(user.targets.postmealMin),
      targetPostmealMax: String(user.targets.postmealMax),
    });
  }, [user]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: '' } : prev));
    if (statusMessage) setStatusMessage('');
    if (serverError) setServerError('');
  };

  const validate = () => {
    const next = {};
    const fMin = parseWholeNumber(values.targetFastingMin);
    const fMax = parseWholeNumber(values.targetFastingMax);
    const pMin = parseWholeNumber(values.targetPostmealMin);
    const pMax = parseWholeNumber(values.targetPostmealMax);

    if (fMin === null || fMin < 40 || fMin > 200) {
      next.targetFastingMin = 'Enter a whole number between 40 and 200.';
    }
    if (fMax === null || fMax < 60 || fMax > 400) {
      next.targetFastingMax = 'Enter a whole number between 60 and 400.';
    }
    if (fMin !== null && fMax !== null && fMin >= fMax) {
      next.targetFastingMax = 'Maximum must be greater than minimum.';
    }

    if (pMin === null || pMin < 40 || pMin > 200) {
      next.targetPostmealMin = 'Enter a whole number between 40 and 200.';
    }
    if (pMax === null || pMax < 60 || pMax > 400) {
      next.targetPostmealMax = 'Enter a whole number between 60 and 400.';
    }
    if (pMin !== null && pMax !== null && pMin >= pMax) {
      next.targetPostmealMax = 'Maximum must be greater than minimum.';
    }

    return { errors: next, parsed: { fMin, fMax, pMin, pMax } };
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const { errors: validationErrors, parsed } = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSaving(true);
    setStatusMessage('');
    setServerError('');
    try {
      await updateTargets({
        targetFastingMin: parsed.fMin,
        targetFastingMax: parsed.fMax,
        targetPostmealMin: parsed.pMin,
        targetPostmealMax: parsed.pMax,
      });
      setStatusMessage('Personal tracking targets saved.');
    } catch (error) {
      if (error?.fields) {
        setErrors((prev) => ({ ...prev, ...error.fields }));
      }
      setServerError(error?.message || 'Could not update target ranges. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setValues({
      targetFastingMin: '80',
      targetFastingMax: '130',
      targetPostmealMin: '80',
      targetPostmealMax: '180',
    });
    setErrors({});
    setStatusMessage('');
    setServerError('');
  };

  const renderField = (id, name, label, value, error) => (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold uppercase tracking-[0.06em] text-berry-500">
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={id}
          name={name}
          type="number"
          inputMode="numeric"
          step="1"
          value={value}
          onChange={handleChange}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`numeric-light min-h-touch w-full rounded-2xl border bg-white/85 px-4 pr-16 text-lg text-berry-900 shadow-sm transition-all focus:border-ruby-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-ruby-500/25 ${
            error ? 'border-ruby-600' : 'border-white/95'
          }`}
        />
        <span className="pointer-events-none absolute right-4 text-xs font-medium text-berry-400">
          mg/dL
        </span>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-ruby-600">
          {error}
        </p>
      ) : null}
    </div>
  );

  return (
    <SurfaceCard variant="panel" className="p-5 sm:p-6 lg:p-7">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rosewash-100 text-ruby-600">
            <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-berry-900">Personal Target Ranges</h2>
            <p className="text-sm text-berry-500">
              Defaults start at 80&ndash;130 fasting and 80&ndash;180 after meals.
            </p>
          </div>
        </div>
      </div>

      <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-white/90 bg-white/55 px-4 py-3 text-xs leading-relaxed text-berry-500">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-ruby-600" aria-hidden="true" />
        <p>
          These target ranges are <strong className="font-semibold text-berry-700">personal tracking settings</strong>, not personalized medical recommendations. Consult your healthcare provider for individualized guidance.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {serverError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-ruby-300 bg-status-highBg px-4 py-3 text-sm font-medium text-ruby-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-ruby-600" aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        ) : null}

        {statusMessage ? (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-status-targetBg px-4 py-3 text-sm font-medium text-status-target"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{statusMessage}</span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <fieldset className="space-y-3 rounded-2xl border border-white/90 bg-white/50 p-4">
            <legend className="px-1 text-sm font-semibold text-berry-900">
              Morning (fasting)
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {renderField(
                'fasting-min',
                'targetFastingMin',
                'Minimum',
                values.targetFastingMin,
                errors.targetFastingMin,
              )}
              {renderField(
                'fasting-max',
                'targetFastingMax',
                'Maximum',
                values.targetFastingMax,
                errors.targetFastingMax,
              )}
            </div>
          </fieldset>

          <fieldset className="space-y-3 rounded-2xl border border-white/90 bg-white/50 p-4">
            <legend className="px-1 text-sm font-semibold text-berry-900">
              After meals
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {renderField(
                'postmeal-min',
                'targetPostmealMin',
                'Minimum',
                values.targetPostmealMin,
                errors.targetPostmealMin,
              )}
              {renderField(
                'postmeal-max',
                'targetPostmealMax',
                'Maximum',
                values.targetPostmealMax,
                errors.targetPostmealMax,
              )}
            </div>
          </fieldset>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={saving} className="sweety-btn-primary text-sm">
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Saving&hellip;
              </>
            ) : (
              'Save target settings'
            )}
          </button>

          <button
            type="button"
            onClick={handleResetDefaults}
            className="sweety-btn-glass text-sm"
          >
            Reset to defaults
          </button>
        </div>
      </form>
    </SurfaceCard>
  );
}
