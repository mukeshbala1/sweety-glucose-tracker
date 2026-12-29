import { Pencil, Plus, Trash2 } from 'lucide-react';
import { READING_SLOTS, getReadingStatus } from '../../lib/glucose';

export function DailyReadingCards({ readingsBySlot, targets, onAdd, onEdit, onDelete }) {
  return (
    <div className="grid grid-cols-1 border-y border-berry-200/55 sm:grid-cols-2 lg:grid-cols-4">
      {READING_SLOTS.map((slot, index) => {
        const Icon = slot.icon;
        const reading = readingsBySlot[slot.key] || null;
        const status = reading ? getReadingStatus(reading, targets) : null;

        const dotClass =
          status?.tone === 'target'
            ? 'bg-status-target'
            : status?.tone === 'high'
              ? 'bg-ruby-500'
              : 'bg-status-caution';

        const statusTextClass =
          status?.tone === 'target'
            ? 'text-status-target'
            : status?.tone === 'high'
              ? 'text-ruby-600'
              : 'text-status-caution';

        const borderClasses = [
          index > 0 ? 'border-t border-berry-200/50 sm:border-t-0' : '',
          index >= 2 ? 'sm:border-t sm:border-berry-200/50 lg:border-t-0' : '',
          index % 2 === 1 ? 'sm:border-l sm:border-berry-200/50' : '',
          index > 0 ? 'lg:border-l lg:border-berry-200/50' : '',
        ]
          .filter(Boolean)
          .join(' ');

        return (
          <article
            key={slot.key}
            className={`group flex h-full flex-col justify-between gap-3 px-4 py-4 transition-colors hover:bg-white/35 lg:px-5 lg:py-4 ${borderClasses}`}
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-berry-500">
                  <Icon className="h-3.5 w-3.5 text-ruby-600" aria-hidden="true" />
                  <span>{slot.shortLabel}</span>
                </span>

                {status ? (
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${statusTextClass}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} aria-hidden="true" />
                    {status.label}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-berry-400">
                    <span
                      className="h-1.5 w-1.5 rounded-full border border-berry-400/70"
                      aria-hidden="true"
                    />
                    Pending
                  </span>
                )}
              </div>

              <div>
                <h3 className="sr-only">{slot.label}</h3>
                {reading ? (
                  <p className="flex items-baseline gap-1.5 text-berry-900">
                    <span className="font-editorial text-[2.45rem] font-normal leading-none tracking-[-0.02em] tabular-nums">
                      {reading.valueMgDl}
                    </span>
                    <span className="text-xs font-medium text-berry-500">mg/dL</span>
                  </p>
                ) : (
                  <p className="font-editorial text-[1.75rem] italic leading-tight text-berry-400">
                    Not recorded
                  </p>
                )}
                {reading?.notes ? (
                  <p className="mt-1 line-clamp-1 text-xs text-berry-500">{reading.notes}</p>
                ) : null}
              </div>
            </div>

            <div className="pt-0.5">
              {reading ? (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onEdit(reading)}
                    className="inline-flex min-h-touch items-center gap-1.5 text-xs font-semibold text-berry-700 underline-offset-4 transition-colors hover:text-ruby-600 hover:underline"
                    aria-label={`Edit ${slot.label} reading`}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  <span className="h-3.5 w-px bg-berry-200/70" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => onDelete(reading)}
                    className="inline-flex min-h-touch items-center gap-1.5 text-xs font-medium text-berry-400 transition-colors hover:text-ruby-600"
                    aria-label={`Delete ${slot.label} reading`}
                    title={`Delete ${slot.label}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onAdd(slot.key)}
                  className="inline-flex min-h-touch items-center justify-center gap-1.5 rounded-full bg-sweety-ruby px-5 text-xs font-semibold text-white shadow-[0_10px_20px_-12px_rgba(140,15,42,0.58)] transition-all duration-150 hover:brightness-105 active:translate-y-px"
                  aria-label={`Add ${slot.label} reading`}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add reading
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
