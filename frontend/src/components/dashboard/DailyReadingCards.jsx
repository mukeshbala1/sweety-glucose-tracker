import { Pencil, Plus, Trash2 } from 'lucide-react';
import { READING_SLOTS, getReadingStatus } from '../../lib/glucose';

export function DailyReadingCards({ readingsBySlot, targets, onAdd, onEdit, onDelete }) {
  return (
    <div className="grid grid-cols-1 gap-[var(--grid-gap)] sm:grid-cols-2 lg:grid-cols-4">
      {READING_SLOTS.map((slot) => {
        const Icon = slot.icon;
        const reading = readingsBySlot[slot.key] || null;
        const status = reading ? getReadingStatus(reading, targets) : null;

        const badgeClass =
          status?.tone === 'target'
            ? 'bg-status-targetBg text-status-target'
            : status?.tone === 'high'
              ? 'bg-status-highBg text-ruby-700'
              : 'bg-status-cautionBg text-status-caution';

        return (
          <article
            key={slot.key}
            className={`sweety-card flex h-full flex-col justify-between gap-4 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-glass-hover ${
              reading ? 'border-white/95' : 'border-dashed border-berry-200/80'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <span
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${slot.accentClass}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>

                {status ? (
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${badgeClass}`}
                  >
                    {status.label}
                  </span>
                ) : (
                  <span className="rounded-full bg-status-pendingBg px-2.5 py-1 text-[11px] font-semibold text-berry-400">
                    Pending
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-berry-700">{slot.label}</h3>
                {reading ? (
                  <p className="numeric-light mt-1 text-3xl leading-none text-berry-900">
                    {reading.valueMgDl}{' '}
                    <span className="text-sm font-normal text-berry-500">mg/dL</span>
                  </p>
                ) : (
                  <p className="mt-1.5 text-sm font-medium text-berry-400">Not recorded</p>
                )}
                {reading?.notes ? (
                  <p className="mt-2 line-clamp-2 text-xs text-berry-500">{reading.notes}</p>
                ) : null}
              </div>
            </div>

            <div className="pt-1">
              {reading ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(reading)}
                    className="sweety-btn-glass flex-1 px-3 text-xs sm:text-sm"
                    aria-label={`Edit ${slot.label} reading`}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(reading)}
                    className="inline-flex h-touch w-touch min-h-touch min-w-touch shrink-0 items-center justify-center rounded-full border border-white/95 bg-white/80 text-ruby-600 shadow-sm transition-colors hover:bg-status-highBg"
                    aria-label={`Delete ${slot.label} reading`}
                    title={`Delete ${slot.label}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onAdd(slot.key)}
                  className="sweety-btn-primary w-full px-3 text-sm"
                  aria-label={`Add ${slot.label} reading`}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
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
