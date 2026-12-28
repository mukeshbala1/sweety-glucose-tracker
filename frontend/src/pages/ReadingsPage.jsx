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
    const toneClass =
      status.tone === 'target'
        ? 'bg-status-targetBg text-status-target'
        : status.tone === 'high'
          ? 'bg-status-highBg text-ruby-700'
          : 'bg-status-cautionBg text-status-caution';
    return (
      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${toneClass}`}>
        {status.label}
      </span>
    );
  };

  return (
    <DashboardLayout>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ruby-600">
            History
          </p>
          <h1 className="text-[clamp(1.65rem,1.35rem+1vw,2.2rem)] font-medium leading-tight tracking-[-0.02em] text-berry-900">
            Reading history
          </h1>
        </div>

        <button
          type="button"
          onClick={() =>
            setModalState({ isOpen: true, mode: 'add', reading: null, slot: 'morning_fasting' })
          }
          className="sweety-btn-primary text-sm"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add reading
        </button>
      </div>

      {/* Filters */}
      <SurfaceCard variant="panel" className="mb-5 p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
          <div className="space-y-1.5">
            <label htmlFor="filter-from" className="block text-xs font-semibold text-berry-500">
              From date
            </label>
            <input
              id="filter-from"
              type="date"
              max={toDate || today}
              value={fromDate}
              onChange={(e) => handleFilterChange(setFromDate)(e.target.value)}
              className="min-h-touch w-full rounded-2xl border border-white/95 bg-white/85 px-3.5 text-sm font-medium text-berry-900 shadow-sm focus:border-ruby-500 focus:outline-none focus:ring-2 focus:ring-ruby-500/25"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="filter-to" className="block text-xs font-semibold text-berry-500">
              To date
            </label>
            <input
              id="filter-to"
              type="date"
              min={fromDate}
              max={today}
              value={toDate}
              onChange={(e) => handleFilterChange(setToDate)(e.target.value)}
              className="min-h-touch w-full rounded-2xl border border-white/95 bg-white/85 px-3.5 text-sm font-medium text-berry-900 shadow-sm focus:border-ruby-500 focus:outline-none focus:ring-2 focus:ring-ruby-500/25"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="filter-slot" className="block text-xs font-semibold text-berry-500">
              Time slot
            </label>
            <select
              id="filter-slot"
              value={slotFilter}
              onChange={(e) => handleFilterChange(setSlotFilter)(e.target.value)}
              className="min-h-touch w-full rounded-2xl border border-white/95 bg-white/85 px-3.5 text-sm font-medium text-berry-900 shadow-sm focus:border-ruby-500 focus:outline-none focus:ring-2 focus:ring-ruby-500/25"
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
            className="sweety-btn-glass text-sm"
          >
            <Filter className="h-4 w-4" aria-hidden="true" />
            Reset
          </button>
        </div>
      </SurfaceCard>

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

      <SurfaceCard variant="panel" className="overflow-hidden p-4 sm:p-6">
        {isLoading ? (
          <ReadingsListSkeleton rows={6} />
        ) : state.error ? (
          <div className="py-10 text-center text-sm text-berry-500">
            Could not display readings for this filter. Use Retry above to try again.
          </div>
        ) : pageItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <p className="text-base font-semibold text-berry-900">No readings found</p>
            <p className="max-w-sm text-sm text-berry-500">
              Try expanding your date range, clearing the slot filter, or adding a new reading.
            </p>
            <button
              type="button"
              onClick={() =>
                setModalState({ isOpen: true, mode: 'add', reading: null, slot: 'morning_fasting' })
              }
              className="sweety-btn-primary mt-1 text-sm"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add reading
            </button>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-berry-200/60 text-xs font-semibold uppercase tracking-[0.06em] text-berry-400">
                    <th className="py-3 pr-4">Date</th>
                    <th className="py-3 pr-4">Slot</th>
                    <th className="py-3 pr-4">Value</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Notes</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-berry-200/40">
                  {pageItems.map((reading) => {
                    const slotMeta = SLOT_MAP[reading.slot];
                    const Icon = slotMeta?.icon;
                    return (
                      <tr key={reading.id} className="transition-colors hover:bg-white/60">
                        <td className="whitespace-nowrap py-3 pr-4 font-medium text-berry-900">
                          {formatDisplayDate(reading.readingDate)}
                        </td>
                        <td className="whitespace-nowrap py-3 pr-4 text-berry-700">
                          <span className="inline-flex items-center gap-2">
                            {Icon ? (
                              <Icon className="h-4 w-4 text-ruby-600" aria-hidden="true" />
                            ) : null}
                            {slotMeta?.label || reading.slot}
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-3 pr-4">
                          <span className="numeric-light text-lg text-berry-900">
                            {reading.valueMgDl}
                          </span>{' '}
                          <span className="text-xs text-berry-400">mg/dL</span>
                        </td>
                        <td className="whitespace-nowrap py-3 pr-4">
                          {renderStatusBadge(reading)}
                        </td>
                        <td className="max-w-[260px] truncate py-3 pr-4 text-berry-500">
                          {reading.notes || '—'}
                        </td>
                        <td className="whitespace-nowrap py-3 text-right">
                          <div className="inline-flex items-center gap-2">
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
                              className="inline-flex h-touch w-touch min-h-touch min-w-touch items-center justify-center rounded-full border border-white/95 bg-white/85 text-berry-700 shadow-sm hover:text-ruby-600"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(reading)}
                              aria-label={`Delete reading on ${reading.readingDate}`}
                              className="inline-flex h-touch w-touch min-h-touch min-w-touch items-center justify-center rounded-full border border-white/95 bg-white/85 text-ruby-600 shadow-sm hover:bg-status-highBg"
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

            {/* Mobile Card List */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {pageItems.map((reading) => {
                const slotMeta = SLOT_MAP[reading.slot];
                const Icon = slotMeta?.icon;
                return (
                  <article
                    key={reading.id}
                    className="rounded-2xl border border-white/95 bg-white/70 p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-berry-500">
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

                    <p className="numeric-light mt-2 text-2xl text-berry-900">
                      {reading.valueMgDl}{' '}
                      <span className="text-xs font-normal text-berry-500">mg/dL</span>
                    </p>
                    {reading.notes ? (
                      <p className="mt-1.5 text-xs text-berry-500">{reading.notes}</p>
                    ) : null}

                    <div className="mt-3 flex items-center gap-2">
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
                        className="sweety-btn-glass flex-1 px-3 text-xs"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(reading)}
                        className="inline-flex h-touch w-touch min-h-touch min-w-touch items-center justify-center rounded-full border border-white/95 bg-white/85 text-ruby-600 shadow-sm hover:bg-status-highBg"
                        aria-label="Delete reading"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Server-backed Pagination */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-berry-200/50 pt-4 text-sm">
              <p className="text-xs text-berry-500">
                Showing {(page - 1) * PAGE_SIZE + 1}&ndash;
                {(page - 1) * PAGE_SIZE + pageItems.length} of {total} readings
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="sweety-btn-glass px-3 text-xs"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Prev
                </button>
                <span className="px-2 text-xs font-semibold text-berry-700">
                  {page} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="sweety-btn-glass px-3 text-xs"
                  aria-label="Next page"
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        )}
      </SurfaceCard>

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
