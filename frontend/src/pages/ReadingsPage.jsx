import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Filter,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSelectedDate } from '../context/SelectedDateContext';
import { readingsApi } from '../lib/api';
import {
  READING_SLOTS,
  SLOT_MAP,
  formatDisplayDate,
  getReadingStatus,
  shiftDateString,
} from '../lib/glucose';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { SurfaceCard } from '../components/layout/SurfaceCard';
import { ReadingModal } from '../components/dashboard/ReadingModal';
import { ConfirmDeleteDialog } from '../components/dashboard/ConfirmDeleteDialog';
import { ReadingsListSkeleton } from '../components/dashboard/DashboardSkeleton';

const PAGE_SIZE = 12;

export function ReadingsPage() {
  const { user } = useAuth();
  const { today, selectedDate, dataVersion, notifyDataChanged } = useSelectedDate();

  const [fromDate, setFromDate] = useState(() => shiftDateString(today, -30));
  const [toDate, setToDate] = useState(today);
  const [slotFilter, setSlotFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [retryTick, setRetryTick] = useState(0);

  const activeKey = `${fromDate}|${toDate}|${slotFilter}|${page}|${dataVersion}`;
  const requestIdRef = useRef(0);

  const [state, setState] = useState({
    loadedKey: null,
    readings: [],
    pagination: { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1, hasMore: false },
    loading: true,
    error: '',
  });

  const [modalState, setModalState] = useState({
    isOpen: false,
    mode: 'add',
    reading: null,
    slot: 'morning_fasting',
  });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchReadings = useCallback(
    async (signal, reqKey, reqId) => {
      if (!fromDate || !toDate || fromDate > toDate) {
        setState({
          loadedKey: null,
          readings: [],
          pagination: { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1, hasMore: false },
          loading: false,
          error: 'Start date must be earlier than or equal to end date.',
        });
        return;
      }

      setState((prev) => ({
        loadedKey: prev.loadedKey === reqKey ? prev.loadedKey : null,
        readings: prev.loadedKey === reqKey ? prev.readings : [],
        pagination:
          prev.loadedKey === reqKey
            ? prev.pagination
            : { page, limit: PAGE_SIZE, total: 0, totalPages: 1, hasMore: false },
        loading: true,
        error: '',
      }));

      try {
        const res = await readingsApi.listRange(
          {
            from: fromDate,
            to: toDate,
            slot: slotFilter,
            page,
            limit: PAGE_SIZE,
          },
          signal,
        );

        if (signal.aborted || reqId !== requestIdRef.current) return;

        const nextPagination = res.pagination || {
          page: 1,
          limit: PAGE_SIZE,
          total: res.readings?.length || 0,
          totalPages: 1,
          hasMore: false,
        };

        // Guard against landing on an empty page > 1 after external/concurrent deletions
        if ((res.readings?.length || 0) === 0 && page > 1 && nextPagination.total > 0) {
          setPage(Math.max(1, nextPagination.totalPages));
          return;
        }

        setState({
          loadedKey: reqKey,
          readings: res.readings || [],
          pagination: nextPagination,
          loading: false,
          error: '',
        });
      } catch (err) {
        if (err?.name === 'AbortError' || signal.aborted || reqId !== requestIdRef.current) return;
        setState({
          loadedKey: null,
          readings: [],
          pagination: { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1, hasMore: false },
          loading: false,
          error: err?.message || 'Unable to load your reading history.',
        });
      }
    },
    [fromDate, toDate, slotFilter, page],
  );

  useEffect(() => {
    const controller = new AbortController();
    const reqId = requestIdRef.current + 1;
    requestIdRef.current = reqId;
    fetchReadings(controller.signal, activeKey, reqId);
    return () => controller.abort();
  }, [fetchReadings, activeKey, retryTick]);

  // Close stale edit/delete modals whenever query parameters change
  useEffect(() => {
    setModalState((prev) => (prev.isOpen && prev.mode === 'edit' ? { ...prev, isOpen: false, reading: null } : prev));
    setDeleteTarget(null);
  }, [fromDate, toDate, slotFilter, page]);

  const handleFilterChange = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const isFresh = state.loadedKey === activeKey && !state.error;
  const isLoading = state.loading || (!isFresh && !state.error);
  const pageItems = isFresh ? state.readings : [];
  const { total, totalPages } = state.pagination;

  const handleSave = async (payload) => {
    if (modalState.mode === 'edit' && modalState.reading) {
      await readingsApi.update(modalState.reading.id, payload);
    } else {
      await readingsApi.create(payload);
    }
    notifyDataChanged();
  };

  const handleDelete = async (reading) => {
    await readingsApi.remove(reading.id);
    // If deleting the final remaining item on a page > 1, step back cleanly
    if (pageItems.length === 1 && page > 1) {
      setPage((prev) => Math.max(1, prev - 1));
    }
    notifyDataChanged();
  };

  const renderStatusBadge = (reading) => {
    const status = getReadingStatus(reading, user?.targets);
    if (!status) return null;
    const dotClass =
      status.tone === 'target'
        ? 'bg-status-target'
        : status.tone === 'high'
          ? 'bg-ruby-500'
          : 'bg-status-caution';
    const toneClass =
      status.tone === 'target'
        ? 'text-status-target'
        : status.tone === 'high'
          ? 'text-ruby-600'
          : 'text-status-caution';
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${toneClass}`}>
        <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} aria-hidden="true" />
        {status.label}
      </span>
    );
  };

  return (
    <DashboardLayout>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-ruby-600">
            <span className="h-px w-5 bg-ruby-500/60" aria-hidden="true" />
            <span>Personal history</span>
          </div>
          <h1 className="font-editorial text-[clamp(2.25rem,1.75rem+1.5vw,3rem)] font-normal leading-[1] tracking-[-0.015em] text-berry-900">
            Reading{' '}
            <span className="sweety-hero-accent italic pr-1">history.</span>
          </h1>
        </div>

        <button
          type="button"
          onClick={() =>
            setModalState({ isOpen: true, mode: 'add', reading: null, slot: 'morning_fasting' })
          }
          className="inline-flex min-h-touch items-center justify-center gap-2 rounded-full bg-sweety-ruby px-6 text-sm font-semibold text-white shadow-[0_12px_24px_-12px_rgba(140,15,42,0.58),inset_0_1px_0_rgba(255,255,255,0.22)] transition-all duration-150 hover:brightness-105 active:translate-y-px"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add reading
        </button>
      </div>

      {/* Open Hairline Filter Strip (Zero box wrapper!) */}
      <section aria-label="Filter readings" className="mb-6 border-y border-berry-200/55 py-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
          <div className="space-y-1">
            <label
              htmlFor="filter-from"
              className="block text-[10px] font-bold uppercase tracking-[0.16em] text-berry-500"
            >
              From date
            </label>
            <input
              id="filter-from"
              type="date"
              max={toDate || today}
              value={fromDate}
              onChange={(e) => handleFilterChange(setFromDate)(e.target.value)}
              className="min-h-touch w-full rounded-none border-0 border-b border-berry-200/90 bg-transparent px-0 text-sm font-semibold text-berry-900 transition-colors focus:border-ruby-600 focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="filter-to"
              className="block text-[10px] font-bold uppercase tracking-[0.16em] text-berry-500"
            >
              To date
            </label>
            <input
              id="filter-to"
              type="date"
              min={fromDate}
              max={today}
              value={toDate}
              onChange={(e) => handleFilterChange(setToDate)(e.target.value)}
              className="min-h-touch w-full rounded-none border-0 border-b border-berry-200/90 bg-transparent px-0 text-sm font-semibold text-berry-900 transition-colors focus:border-ruby-600 focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="filter-slot"
              className="block text-[10px] font-bold uppercase tracking-[0.16em] text-berry-500"
            >
              Time slot
            </label>
            <select
              id="filter-slot"
              value={slotFilter}
              onChange={(e) => handleFilterChange(setSlotFilter)(e.target.value)}
              className="min-h-touch w-full rounded-none border-0 border-b border-berry-200/90 bg-transparent px-0 text-sm font-semibold text-berry-900 transition-colors focus:border-ruby-600 focus:outline-none"
            >
              <option value="all">All slots</option>
              {READING_SLOTS.map((slot) => (
                <option key={slot.key} value={slot.key}>
                  {slot.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setFromDate(shiftDateString(today, -30));
              setToDate(today);
              setSlotFilter('all');
              setPage(1);
            }}
            className="inline-flex min-h-touch items-center gap-1.5 border-b border-berry-300/70 pb-1 text-xs font-semibold uppercase tracking-[0.12em] text-berry-600 transition-colors hover:border-ruby-600 hover:text-ruby-600"
          >
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </section>

      {state.error ? (
        <div
          role="alert"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ruby-300 bg-status-highBg px-4 py-3 text-sm font-medium text-ruby-800"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-ruby-600" aria-hidden="true" />
            <span>{state.error}</span>
          </div>
          <button
            type="button"
            onClick={() => setRetryTick((t) => t + 1)}
            className="sweety-btn-white px-4 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : null}

      <section aria-label="Readings ledger" className="overflow-hidden">
        {isLoading ? (
          <ReadingsListSkeleton rows={6} />
        ) : state.error ? (
          <div className="py-10 text-center text-sm text-berry-500">
            Could not display readings for this filter. Use Retry above to try again.
          </div>
        ) : pageItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
            <p className="font-editorial text-2xl text-berry-900">No readings found</p>
            <p className="max-w-sm text-sm text-berry-500">
              Try expanding your date range, clearing the slot filter, or adding a new reading.
            </p>
            <button
              type="button"
              onClick={() =>
                setModalState({ isOpen: true, mode: 'add', reading: null, slot: 'morning_fasting' })
              }
              className="mt-1 inline-flex min-h-touch items-center gap-2 rounded-full bg-sweety-ruby px-6 text-sm font-semibold text-white shadow-btn-primary"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add reading
            </button>
          </div>
        ) : (
          <>
            {/* Open Editorial Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-berry-200/55 text-[10px] font-bold uppercase tracking-[0.16em] text-berry-400">
                    <th className="py-3.5 pr-4">Date</th>
                    <th className="py-3.5 pr-4">Slot</th>
                    <th className="py-3.5 pr-4">Value</th>
                    <th className="py-3.5 pr-4">Status</th>
                    <th className="py-3.5 pr-4">Notes</th>
                    <th className="py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-berry-200/40">
                  {pageItems.map((reading) => {
                    const slotMeta = SLOT_MAP[reading.slot];
                    const Icon = slotMeta?.icon;
                    return (
                      <tr key={reading.id} className="transition-colors hover:bg-white/35">
                        <td className="whitespace-nowrap py-4 pr-4 text-sm font-medium text-berry-900">
                          {formatDisplayDate(reading.readingDate)}
                        </td>
                        <td className="whitespace-nowrap py-4 pr-4 text-berry-700">
                          <span className="inline-flex items-center gap-2">
                            {Icon ? (
                              <Icon className="h-4 w-4 text-ruby-600" aria-hidden="true" />
                            ) : null}
                            {slotMeta?.label || reading.slot}
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-4 pr-4">
                          <span className="font-editorial text-2xl leading-none text-berry-900 tabular-nums">
                            {reading.valueMgDl}
                          </span>{' '}
                          <span className="text-[11px] font-medium text-berry-400">mg/dL</span>
                        </td>
                        <td className="whitespace-nowrap py-4 pr-4">
                          {renderStatusBadge(reading)}
                        </td>
                        <td className="max-w-[260px] truncate py-4 pr-4 text-berry-500">
                          {reading.notes || '—'}
                        </td>
                        <td className="whitespace-nowrap py-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setModalState({
                                  isOpen: true,
                                  mode: 'edit',
                                  reading,
                                  slot: reading.slot,
                                })
                              }
                              aria-label={`Edit reading on ${reading.readingDate}`}
                              className="inline-flex h-touch w-touch min-h-touch min-w-touch items-center justify-center rounded-full text-berry-500 transition-colors hover:bg-white/60 hover:text-ruby-600"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(reading)}
                              aria-label={`Delete reading on ${reading.readingDate}`}
                              className="inline-flex h-touch w-touch min-h-touch min-w-touch items-center justify-center rounded-full text-berry-400 transition-colors hover:bg-status-highBg hover:text-ruby-600"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Hairline Reading List */}
            <div className="divide-y divide-berry-200/50 md:hidden">
              {pageItems.map((reading) => {
                const slotMeta = SLOT_MAP[reading.slot];
                const Icon = slotMeta?.icon;
                return (
                  <article key={reading.id} className="py-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-berry-400">
                          {formatDisplayDate(reading.readingDate)}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-berry-900">
                          {Icon ? (
                            <Icon className="h-4 w-4 text-ruby-600" aria-hidden="true" />
                          ) : null}
                          {slotMeta?.label || reading.slot}
                        </p>
                      </div>
                      {renderStatusBadge(reading)}
                    </div>

                    <div className="mt-2 flex items-end justify-between gap-3">
                      <div>
                        <p className="flex items-baseline gap-1 text-berry-900">
                          <span className="font-editorial text-3xl leading-none tabular-nums">
                            {reading.valueMgDl}
                          </span>
                          <span className="text-xs text-berry-500">mg/dL</span>
                        </p>
                        {reading.notes ? (
                          <p className="mt-1 text-xs text-berry-500">{reading.notes}</p>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setModalState({
                              isOpen: true,
                              mode: 'edit',
                              reading,
                              slot: reading.slot,
                            })
                          }
                          className="inline-flex h-touch w-touch min-h-touch min-w-touch items-center justify-center rounded-full text-berry-600 hover:bg-white/60 hover:text-ruby-600"
                          aria-label="Edit reading"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(reading)}
                          className="inline-flex h-touch w-touch min-h-touch min-w-touch items-center justify-center rounded-full text-berry-400 hover:bg-status-highBg hover:text-ruby-600"
                          aria-label="Delete reading"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Minimalist Hairline Pagination */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-berry-200/55 pt-4 text-sm">
              <p className="text-xs font-medium text-berry-500">
                Showing {(page - 1) * PAGE_SIZE + 1}&ndash;
                {(page - 1) * PAGE_SIZE + pageItems.length} of {total} readings
              </p>

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="inline-flex min-h-touch items-center gap-1 text-xs font-semibold text-berry-700 transition-colors hover:text-ruby-600 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Prev
                </button>
                <span className="text-xs font-semibold text-berry-500 tabular-nums">
                  {page} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="inline-flex min-h-touch items-center gap-1 text-xs font-semibold text-berry-700 transition-colors hover:text-ruby-600 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Next page"
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      <ReadingModal
        isOpen={modalState.isOpen}
        mode={modalState.mode}
        initialReading={modalState.reading}
        defaultDate={selectedDate}
        today={today}
        defaultSlot={modalState.slot}
        onClose={() => setModalState((prev) => ({ ...prev, isOpen: false }))}
        onSave={handleSave}
      />

      <ConfirmDeleteDialog
        reading={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </DashboardLayout>
  );
}
