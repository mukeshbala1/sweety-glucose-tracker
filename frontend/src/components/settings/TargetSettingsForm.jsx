import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  Coffee,
  Info,
  Loader2,
  Moon,
  Sunrise,
  Utensils,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DualRangeSlider } from './DualRangeSlider';

const DEFAULTS = {
  targetFastingMin: '80',
  targetFastingMax: '130',
  targetPostmealMin: '80',
  targetPostmealMax: '180',
};

function parseWholeNumber(raw) {
  if (!/^\d+$/.test(String(raw).trim())) return null;
  const parsed = Number.parseInt(String(raw).trim(), 10);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function TargetSettingsForm() {
  const { user, updateTargets } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const successTimerRef = useRef(null);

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
  const [savedPulse, setSavedPulse] = useState(false);

  useEffect(() => {
    if (!user?.targets) return;
    setValues({
      targetFastingMin: String(user.targets.fastingMin),
      targetFastingMax: String(user.targets.fastingMax),
      targetPostmealMin: String(user.targets.postmealMin),
      targetPostmealMax: String(user.targets.postmealMax),
    });
  }, [user]);

  useEffect(() => {
    return () => {
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
    };
  }, []);

  const clearFeedback = () => {
    if (statusMessage) setStatusMessage('');
    if (serverError) setServerError('');
    if (savedPulse) setSavedPulse(false);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      if (name === 'targetFastingMin' || name === 'targetFastingMax') {
        delete next.targetFastingMax;
      }
      if (name === 'targetPostmealMin' || name === 'targetPostmealMax') {
        delete next.targetPostmealMax;
      }
      return next;
    });
    clearFeedback();
  };

  const setFieldValue = (name, nextNumber) => {
    setValues((prev) => ({ ...prev, [name]: String(nextNumber) }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      if (name === 'targetFastingMin') delete next.targetFastingMax;
      if (name === 'targetPostmealMin') delete next.targetPostmealMax;
      return next;
    });
    clearFeedback();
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
    setSavedPulse(false);
    try {
      await updateTargets({
        targetFastingMin: parsed.fMin,
        targetFastingMax: parsed.fMax,
        targetPostmealMin: parsed.pMin,
        targetPostmealMax: parsed.pMax,
      });
      setStatusMessage('Personal tracking targets saved.');
      setSavedPulse(true);
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
      successTimerRef.current = setTimeout(() => setSavedPulse(false), 2600);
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
    setValues(DEFAULTS);
    setErrors({});
    clearFeedback();
  };

  const fMinNum = parseWholeNumber(values.targetFastingMin);
  const fMaxNum = parseWholeNumber(values.targetFastingMax);
  const pMinNum = parseWholeNumber(values.targetPostmealMin);
  const pMaxNum = parseWholeNumber(values.targetPostmealMax);

  const renderNumberField = (id, name, label, value, error, minBound, maxBound) => (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-[13px] font-medium text-berry-700">
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={id}
          name={name}
          type="number"
          inputMode="numeric"
          step="1"
          min={minBound}
          max={maxBound}
          value={value}
          onChange={handleChange}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`min-h-touch w-full rounded-xl border bg-white px-3.5 pr-16 text-base font-medium tabular-nums text-berry-900 shadow-sm transition-all focus:border-ruby-500/80 focus:outline-none focus:ring-4 focus:ring-ruby-500/15 ${
            error ? 'border-ruby-600' : 'border-berry-200/80 hover:border-berry-300'
          }`}
        />
        <span className="pointer-events-none absolute right-3.5 text-xs font-medium text-berry-400">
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
    <section aria-labelledby="target-ranges-heading" className="space-y-4">
      <div className="space-y-0.5">
        <h2
          id="target-ranges-heading"
          className="text-xl font-semibold tracking-[-0.02em] text-berry-900 sm:text-[1.35rem]"
        >
          Personal target ranges
        </h2>
        <p className="text-sm text-berry-500">
          Set your preferred ranges for daily glucose tracking.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <AnimatePresence>
          {serverError ? (
            <motion.div
              key="settings-error"
              role="alert"
              initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
              className="flex items-start gap-2.5 rounded-2xl border border-ruby-300 bg-status-highBg px-4 py-3 text-sm font-medium text-ruby-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-ruby-600" aria-hidden="true" />
              <span>{serverError}</span>
            </motion.div>
          ) : null}

          {statusMessage ? (
            <motion.div
              key="settings-success"
              role="status"
              initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
              className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-status-targetBg px-4 py-3 text-sm font-medium text-status-target"
            >
              <motion.span
                initial={prefersReducedMotion ? false : { scale: 0.6 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-status-target text-white"
              >
                <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
              </motion.span>
              <span>{statusMessage}</span>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Two Separate Target Range Cards */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Card 1: Morning (fasting) */}
          <motion.fieldset
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="sweety-card flex flex-col justify-between gap-4 border-white/95 bg-white/85 p-5 shadow-[0_14px_34px_-22px_rgba(140,15,42,0.16)] sm:p-6"
          >
            <div className="flex items-start gap-3.5">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white bg-rosewash-100/90 text-ruby-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_8px_18px_-10px_rgba(200,16,46,0.28)]">
                <Sunrise className="h-6 w-6" aria-hidden="true" />
              </span>
              <div className="min-w-0 space-y-1.5">
                <legend className="text-base font-semibold leading-tight text-berry-900 sm:text-lg">
                  Morning (fasting)
                </legend>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-rosewash-100/80 px-2.5 py-0.5 text-xs font-medium text-berry-700">
                    <Sunrise className="h-3 w-3 text-ruby-600" aria-hidden="true" />
                    Fasting
                  </span>
                </div>
              </div>
            </div>

            <DualRangeSlider
              label="Morning fasting range slider"
              minValue={fMinNum ?? 80}
              maxValue={fMaxNum ?? 130}
              minLabel="Fasting minimum slider"
              maxLabel="Fasting maximum slider"
              onMinChange={(v) => setFieldValue('targetFastingMin', v)}
              onMaxChange={(v) => setFieldValue('targetFastingMax', v)}
            />

            <div className="grid grid-cols-2 gap-3">
              {renderNumberField(
                'fasting-min',
                'targetFastingMin',
                'Minimum',
                values.targetFastingMin,
                errors.targetFastingMin,
                40,
                200,
              )}
              {renderNumberField(
                'fasting-max',
                'targetFastingMax',
                'Maximum',
                values.targetFastingMax,
                errors.targetFastingMax,
                60,
                400,
              )}
            </div>
          </motion.fieldset>

          {/* Card 2: After meals */}
          <motion.fieldset
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="sweety-card flex flex-col justify-between gap-4 border-white/95 bg-white/85 p-5 shadow-[0_14px_34px_-22px_rgba(140,15,42,0.16)] sm:p-6"
          >
            <div className="flex items-start gap-3.5">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white bg-rosewash-100/90 text-ruby-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_8px_18px_-10px_rgba(200,16,46,0.28)]">
                <Utensils className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 space-y-1.5">
                <legend className="text-base font-semibold leading-tight text-berry-900 sm:text-lg">
                  After meals
                </legend>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-rosewash-100/80 px-2.5 py-0.5 text-xs font-medium text-berry-700">
                    <Coffee className="h-3 w-3 text-ruby-600" aria-hidden="true" />
                    Breakfast
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-rosewash-100/80 px-2.5 py-0.5 text-xs font-medium text-berry-700">
                    <Utensils className="h-3 w-3 text-ruby-600" aria-hidden="true" />
                    Lunch
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-rosewash-100/80 px-2.5 py-0.5 text-xs font-medium text-berry-700">
                    <Moon className="h-3 w-3 text-ruby-600" aria-hidden="true" />
                    Dinner
                  </span>
                </div>
              </div>
            </div>

            <DualRangeSlider
              label="After meals range slider"
              minValue={pMinNum ?? 80}
              maxValue={pMaxNum ?? 180}
              minLabel="After-meal minimum slider"
              maxLabel="After-meal maximum slider"
              onMinChange={(v) => setFieldValue('targetPostmealMin', v)}
              onMaxChange={(v) => setFieldValue('targetPostmealMax', v)}
            />

            <div className="grid grid-cols-2 gap-3">
              {renderNumberField(
                'postmeal-min',
                'targetPostmealMin',
                'Minimum',
                values.targetPostmealMin,
                errors.targetPostmealMin,
                40,
                200,
              )}
              {renderNumberField(
                'postmeal-max',
                'targetPostmealMax',
                'Maximum',
                values.targetPostmealMax,
                errors.targetPostmealMax,
                60,
                400,
              )}
            </div>
          </motion.fieldset>
        </div>

        {/* Compact Bottom Action Bar */}
        <div className="sweety-glass flex flex-col gap-3 rounded-2xl border-white/95 bg-white/85 px-4 py-3.5 shadow-[0_12px_30px_-20px_rgba(140,15,42,0.18)] sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-start gap-2.5 text-xs leading-relaxed text-berry-600 sm:items-center sm:text-[13px]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-ruby-600 sm:mt-0" aria-hidden="true" />
            <span>Personal tracking preferences, not medical advice.</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex min-h-touch flex-1 items-center justify-center rounded-xl border border-ruby-200 bg-white px-4 text-sm font-semibold text-berry-900 shadow-sm transition-all duration-150 hover:border-ruby-300 hover:bg-rosewash-50 active:translate-y-px sm:flex-initial"
            >
              Restore defaults
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-touch flex-1 items-center justify-center gap-2 rounded-xl bg-sweety-ruby px-5 text-sm font-semibold text-white shadow-[0_10px_22px_-12px_rgba(140,15,42,0.6)] transition-all duration-150 hover:brightness-105 active:translate-y-px active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65 sm:flex-initial"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Saving&hellip;
                </>
              ) : savedPulse ? (
                <>
                  <Check className="h-4 w-4" strokeWidth={2.75} aria-hidden="true" />
                  Saved
                </>
              ) : (
                'Save settings'
              )}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
