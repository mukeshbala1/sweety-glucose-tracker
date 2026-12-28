import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { SLOT_MAP, formatDisplayDate } from '../../lib/glucose';

export function ConfirmDeleteDialog({ reading, onCancel, onConfirm }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setDeleting(false);
    setError('');
  }, [reading]);

  useEffect(() => {
    if (!reading) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !deleting) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reading, deleting, onCancel]);

  const handleConfirm = async () => {
    if (!reading || deleting) return;
    setDeleting(true);
    setError('');
    try {
      await onConfirm(reading);
      onCancel();
    } catch (err) {
      setError(err?.message || 'Unable to delete reading.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AnimatePresence>
      {reading ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => (!deleting ? onCancel() : null)}
            className="absolute inset-0 bg-berry-900/35 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            className="sweety-panel relative z-10 w-full max-w-sm bg-white/95 p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center gap-3">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-status-highBg text-ruby-600">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="confirm-delete-title" className="text-lg font-semibold text-berry-900">
                  Delete reading?
                </h2>
                <p className="text-xs text-berry-500">This action cannot be undone.</p>
              </div>
            </div>

            <p className="rounded-2xl border border-berry-200/60 bg-rosewash-50/70 px-4 py-3 text-sm text-berry-700">
              Remove <strong className="font-semibold text-berry-900">{SLOT_MAP[reading.slot]?.label}</strong>{' '}
              ({reading.valueMgDl} mg/dL) from{' '}
              <strong className="font-semibold text-berry-900">
                {formatDisplayDate(reading.readingDate)}
              </strong>
              ?
            </p>

            {error ? (
              <p role="alert" className="mt-3 text-xs font-medium text-ruby-600">
                {error}
              </p>
            ) : null}

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onCancel}
                disabled={deleting}
                className="sweety-btn-glass text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={deleting}
                className="sweety-btn-primary text-sm"
              >
                {deleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Deleting&hellip;
                  </>
                ) : (
                  'Delete'
                )}
              </button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
