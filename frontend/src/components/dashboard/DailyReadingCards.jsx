import { Pencil, Plus, Trash2 } from 'lucide-react';
import { READING_SLOTS, getReadingStatus } from '../../lib/glucose';

export function DailyReadingCards({ readingsBySlot, targets, onAdd, onEdit, onDelete }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-3.5">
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
            className={`flex h-full flex-col justify-between gap-2.5 rounded-[20px] p-3.5 transition-all duration-200 hover:-translate-y-0.5 ${
              reading
                ? 'border border-white/95 bg-white/92 shadow-[0_12px_28px_-18px_rgba(51,16,26,0.16)] backdrop-blur-xl hover:shadow-[0_16px_34px_-18px_rgba(140,15,42,0.2)]'
                : 'border border-dashed border-ruby-200/80 bg-white/65 shadow-[0_8px_22px_-18px_rgba(51,16,26,0.1)] backdrop-blur-lg hover:bg-white/85'
            }`}
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <span
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${slot.accentClass}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>

                {status ? (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass}`}
                  >
                    {status.label}
                  </span>
                ) : (
                  <span className="rounded-full bg-rosewash-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-berry-500">
                    Pending
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-[0.06em] text-berry-400">
                  {slot.label}
                </h3>
                {reading ? (
                  <p className="mt-1 flex items-baseline gap-1 font-semibold tabular-nums tracking-[-0.025em] text-berry-900">
                    <span className="text-2xl leading-none sm:text-[1.7rem]">
                      {reading.valueMgDl}
                    </span>
                    <span className="text-xs font-medium text-berry-500">mg/dL</span>
                  </p>
                ) : (
                  <p className="mt-1.5 text-sm font-medium text-berry-400">Not recorded</p>
                )}
                {reading?.notes ? (
                  <p className="mt-1 line-clamp-1 text-xs text-berry-500">{reading.notes}</p>
                ) : null}
              </div>
            </div>

            <div>
              {reading ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(reading)}
                    className="inline-flex min-h-touch flex-1 items-center justify-center gap-1.5 rounded-xl border border-berry-200/75 bg-white px-3 text-xs font-semibold text-berry-800 shadow-[0_1px_2px_rgba(51,16,26,0.04)] transition-colors hover:border-ruby-200 hover:bg-rosewash-50 hover:text-ruby-700 sm:text-[13px]"
                    aria-label={`Edit ${slot.label} reading`}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(reading)}
                    className="inline-flex h-touch w-touch min-h-touch min-w-touch shrink-0 items-center justify-center rounded-xl border border-berry-200/75 bg-white text-ruby-600 shadow-[0_1px_2px_rgba(51,16,26,0.04)] transition-colors hover:border-ruby-200 hover:bg-status-highBg"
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
                  className="inline-flex min-h-touch w-full items-center justify-center gap-1.5 rounded-xl bg-sweety-ruby px-3 text-[13px] font-semibold text-white shadow-[0_10px_20px_-12px_rgba(140,15,42,0.58),inset_0_1px_0_rgba(255,255,255,0.2)] transition-all duration-150 hover:brightness-105 active:translate-y-px"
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
