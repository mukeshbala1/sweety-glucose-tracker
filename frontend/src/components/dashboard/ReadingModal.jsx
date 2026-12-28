import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Loader2, X } from 'lucide-react';
import {
  GLUCOSE_MAX,
  GLUCOSE_MIN,
  NOTES_MAX_LENGTH,
  READING_SLOTS,
  getTodayDateString,
  validateReadingForm,
} from '../../lib/glucose';

export function ReadingModal({
  isOpen,
  mode = 'add',
  initialReading = null,
  defaultDate,
  today: todayOverride,
  defaultSlot = 'morning_fasting',
  occupiedSlots = [],
  onClose,
  onSave,
}) {
  const today = todayOverride || getTodayDateString();
  const isEditing = mode === 'edit' && Boolean(initialReading);

  const [form, setForm] = useState({
    readingDate: defaultDate || today,
    slot: defaultSlot,
    valueMgDl: '',
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    setServerError('');
    setSubmitting(false);

    if (isEditing) {
      setForm({
        readingDate: initialReading.readingDate,
        slot: initialReading.slot,
        valueMgDl: String(initialReading.valueMgDl),
        notes: initialReading.notes || '',
      });
    } else {
      const firstFreeSlot =
        READING_SLOTS.find((s) => s.key === defaultSlot && !occupiedSlots.includes(s.key))?.key ||
        READING_SLOTS.find((s) => !occupiedSlots.includes(s.key))?.key ||
        defaultSlot;
      setForm({
        readingDate: defaultDate || today,
        slot: firstFreeSlot,
        valueMgDl: '',
        notes: '',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, mode, initialReading?.id, defaultDate, defaultSlot]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, submitting]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: '' } : prev));
    if (serverError) setServerError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const validationErrors = validateReadingForm(form, { today });
    if (
      !isEditing &&
      occupiedSlots.includes(form.slot) &&
      form.readingDate === (defaultDate || today)
    ) {
      validationErrors.slot = 'This time slot already has a reading for the selected date.';
    }
    if (!isEditing && occupiedSlots.length >= 4 && form.readingDate === (defaultDate || today)) {
      validationErrors.slot = 'All 4 daily readings are already logged for this date.';
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setServerError('');
    try {
      await onSave({
        readingDate: form.readingDate,
        slot: form.slot,
        valueMgDl: Number.parseInt(form.valueMgDl.trim(), 10),
        notes: form.notes.trim(),
      });
      onClose();
    } catch (error) {
      // Preserve entered values on failed requests!
      if (error?.fields) {
        setErrors((prev) => ({ ...prev, ...error.fields }));
      }
      setServerError(error?.message || 'Could not save reading. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reading-modal-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => (!submitting ? onClose() : null)}
            className="absolute inset-0 bg-berry-900/35 backdrop-blur-sm"
          />

          {/* Modal panel */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="sweety-panel relative z-10 w-full max-w-md bg-white/95 p-5 shadow-2xl sm:p-6"
          >
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 id="reading-modal-title" className="text-xl font-semibold text-berry-900">
                  {isEditing ? 'Edit reading' : 'Add reading'}
                </h2>
                <p className="text-xs text-berry-500">
                  Enter a whole number between {GLUCOSE_MIN} and {GLUCOSE_MAX} mg/dL.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                aria-label="Close modal"
                className="inline-flex h-touch w-touch min-h-touch min-w-touch items-center justify-center rounded-full border border-berry-200/60 bg-white text-berry-700 hover:bg-rosewash-50"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="reading-date" className="block text-sm font-semibold text-berry-900">
                    Date
                  </label>
                  <input
                    id="reading-date"
                    name="readingDate"
                    type="date"
                    max={today}
                    value={form.readingDate}
                    onChange={handleChange}
                    required
                    aria-invalid={Boolean(errors.readingDate)}
                    aria-describedby={errors.readingDate ? 'reading-date-error' : undefined}
                    className={`min-h-touch w-full rounded-2xl border bg-white px-3.5 text-sm font-medium text-berry-900 shadow-sm focus:border-ruby-500 focus:outline-none focus:ring-2 focus:ring-ruby-500/25 ${
                      errors.readingDate ? 'border-ruby-600' : 'border-berry-200/80'
                    }`}
                  />
                  {errors.readingDate ? (
                    <p id="reading-date-error" role="alert" className="text-xs font-medium text-ruby-600">
                      {errors.readingDate}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reading-slot" className="block text-sm font-semibold text-berry-900">
                    Time slot
                  </label>
                  <select
                    id="reading-slot"
                    name="slot"
                    value={form.slot}
                    onChange={handleChange}
                    aria-invalid={Boolean(errors.slot)}
                    aria-describedby={errors.slot ? 'reading-slot-error' : undefined}
                    className={`min-h-touch w-full rounded-2xl border bg-white px-3.5 text-sm font-medium text-berry-900 shadow-sm focus:border-ruby-500 focus:outline-none focus:ring-2 focus:ring-ruby-500/25 ${
                      errors.slot ? 'border-ruby-600' : 'border-berry-200/80'
                    }`}
                  >
                    {READING_SLOTS.map((slot) => (
                      <option key={slot.key} value={slot.key}>
                        {slot.label}
                      </option>
                    ))}
                  </select>
                  {errors.slot ? (
                    <p id="reading-slot-error" role="alert" className="text-xs font-medium text-ruby-600">
                      {errors.slot}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reading-value" className="block text-sm font-semibold text-berry-900">
                  Glucose value (mg/dL)
                </label>
                <input
                  id="reading-value"
                  name="valueMgDl"
                  type="text"
                  inputMode="numeric"
                  placeholder="e.g. 115"
                  value={form.valueMgDl}
                  onChange={handleChange}
                  required
                  autoFocus
                  aria-invalid={Boolean(errors.valueMgDl)}
                  aria-describedby={errors.valueMgDl ? 'reading-value-error' : undefined}
                  className={`numeric-light min-h-touch w-full rounded-2xl border bg-white px-4 text-xl text-berry-900 shadow-sm focus:border-ruby-500 focus:outline-none focus:ring-2 focus:ring-ruby-500/25 ${
                    errors.valueMgDl ? 'border-ruby-600' : 'border-berry-200/80'
                  }`}
                />
                {errors.valueMgDl ? (
                  <p id="reading-value-error" role="alert" className="text-xs font-medium text-ruby-600">
                    {errors.valueMgDl}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="reading-notes" className="block text-sm font-semibold text-berry-900">
                    Notes <span className="font-normal text-berry-400">(optional)</span>
                  </label>
                  <span className="text-[11px] text-berry-400">
                    {form.notes.length}/{NOTES_MAX_LENGTH}
                  </span>
                </div>
                <textarea
                  id="reading-notes"
                  name="notes"
                  rows={2}
                  maxLength={NOTES_MAX_LENGTH + 20}
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="Meal details or context..."
                  aria-invalid={Boolean(errors.notes)}
                  aria-describedby={errors.notes ? 'reading-notes-error' : undefined}
                  className={`w-full resize-none rounded-2xl border bg-white px-4 py-2.5 text-sm text-berry-900 shadow-sm focus:border-ruby-500 focus:outline-none focus:ring-2 focus:ring-ruby-500/25 ${
                    errors.notes ? 'border-ruby-600' : 'border-berry-200/80'
                  }`}
                />
                {errors.notes ? (
                  <p id="reading-notes-error" role="alert" className="text-xs font-medium text-ruby-600">
                    {errors.notes}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="sweety-btn-glass text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="sweety-btn-primary text-sm"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Saving&hellip;
                    </>
                  ) : isEditing ? (
                    'Save changes'
                  ) : (
                    'Save reading'
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
