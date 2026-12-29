import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { AlertCircle, Activity, ArrowDownRight, ArrowRight, ArrowUpRight, CheckCircle2, Hash, Plus, RefreshCw } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useSelectedDate } from '../context/SelectedDateContext';
import { readingsApi, reportsApi } from '../lib/api';
import { READING_SLOTS, SLOT_MAP, formatDisplayDate } from '../lib/glucose';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { SurfaceCard } from '../components/layout/SurfaceCard';
import { FoodPlateRing } from '../components/dashboard/FoodPlateRing';
import { AnimatedNumber } from '../components/dashboard/AnimatedNumber';
import { DailyReadingCards } from '../components/dashboard/DailyReadingCards';
import { ReadingModal } from '../components/dashboard/ReadingModal';
import { ConfirmDeleteDialog } from '../components/dashboard/ConfirmDeleteDialog';
import { OverviewCardsSkeleton, SkeletonBlock } from '../components/dashboard/DashboardSkeleton';

export function OverviewPage() {
  const { user } = useAuth();
  const { today, selectedDate, dataVersion, notifyDataChanged } = useSelectedDate();
  const prefersReducedMotion = useReducedMotion();

  const activeKey = `${selectedDate}|${dataVersion}`;
  const requestIdRef = useRef(0);

  const [state, setState] = useState({
    loadedKey: null,
    readings: [],
    dailyReport: null,
    mtdReport: null,
    loading: true,
    error: '',
  });
  const [retryTick, setRetryTick] = useState(0);

  const [modalState, setModalState] = useState({
    isOpen: false,
    mode: 'add',
    reading: null,
    slot: 'morning_fasting',
  });
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Close any open modal if the user switches dates underneath it (prevent editing stale rows)
  useEffect(() => {
    setModalState((prev) => (prev.isOpen ? { ...prev, isOpen: false, reading: null } : prev));
    setDeleteTarget(null);
  }, [selectedDate]);

  const loadData = useCallback(
    async (signal, reqKey, reqId) => {
      setState((prev) => ({
        loadedKey: prev.loadedKey === reqKey ? prev.loadedKey : null,
        readings: prev.loadedKey === reqKey ? prev.readings : [],
        dailyReport: prev.loadedKey === reqKey ? prev.dailyReport : null,
        mtdReport: prev.loadedKey === reqKey ? prev.mtdReport : null,
        loading: true,
        error: '',
      }));

      try {
        // Daily summary already includes the ordered readings for selectedDate,
        // avoiding a redundant GET /api/readings?date=... round-trip.
        const [dailyRes, mtdRes] = await Promise.all([
          reportsApi.summary({ period: 'daily', date: selectedDate }, signal),
          reportsApi.summary({ period: 'mtd', date: selectedDate }, signal),
        ]);

        if (signal.aborted || reqId !== requestIdRef.current) return;

        setState({
          loadedKey: reqKey,
          readings: dailyRes.report?.readings || [],
          dailyReport: dailyRes.report || null,
          mtdReport: mtdRes.report || null,
          loading: false,
          error: '',
        });
      } catch (err) {
        if (err?.name === 'AbortError' || signal.aborted || reqId !== requestIdRef.current) return;
        // Clear stale data on error so previous-date figures never show under the new date
        setState({
          loadedKey: null,
          readings: [],
          dailyReport: null,
          mtdReport: null,
          loading: false,
          error: err?.message || 'Unable to load your glucose overview right now.',
        });
      }
    },
    [selectedDate],
  );

  useEffect(() => {
    const controller = new AbortController();
    const reqId = requestIdRef.current + 1;
    requestIdRef.current = reqId;
    loadData(controller.signal, activeKey, reqId);
    return () => controller.abort();
  }, [loadData, activeKey, retryTick]);

  const isFresh = state.loadedKey === activeKey && !state.error;
  const isLoading = state.loading || (!isFresh && !state.error);
  const readings = isFresh ? state.readings : [];
  const dailyReport = isFresh ? state.dailyReport : null;
  const mtdReport = isFresh ? state.mtdReport : null;

  const readingsBySlot = useMemo(() => {
    const map = {};
    readings.forEach((reading) => {
      map[reading.slot] = reading;
    });
    return map;
  }, [readings]);

  const occupiedSlots = useMemo(() => Object.keys(readingsBySlot), [readingsBySlot]);

  const sparklineData = useMemo(() => {
    if (dailyReport?.readings?.length >= 2) {
      return dailyReport.readings.map((r) => ({
        label: SLOT_MAP[r.slot]?.shortLabel || r.slot,
        value: r.valueMgDl,
      }));
    }
    if (mtdReport?.dailyAverages?.length) {
      return mtdReport.dailyAverages.slice(-10).map((d) => ({
        label: d.date.slice(5),
        value: d.average,
      }));
    }
    return [];
  }, [dailyReport, mtdReport]);

  const sparklineCaption =
    dailyReport?.readings?.length >= 2
      ? 'Today’s reading trend'
      : 'Recent daily averages (month-to-date)';

  const nextMissingSlot = useMemo(
    () => READING_SLOTS.find((slot) => !readingsBySlot[slot.key]) || null,
    [readingsBySlot],
  );

  const showDailyTargetBand =
    dailyReport?.readings?.length >= 2 &&
    Number.isFinite(user?.targets?.fastingMin) &&
    Number.isFinite(user?.targets?.postmealMax);

  const openAddModal = (slot = 'morning_fasting') => {
    setModalState({ isOpen: true, mode: 'add', reading: null, slot });
  };

  const openEditModal = (reading) => {
    if (!isFresh) return;
    setModalState({ isOpen: true, mode: 'edit', reading, slot: reading.slot });
  };

  const handleSaveReading = async (payload) => {
    if (modalState.mode === 'edit' && modalState.reading) {
      await readingsApi.update(modalState.reading.id, payload);
    } else {
      await readingsApi.create(payload);
    }
    notifyDataChanged();
  };

  const handleDeleteReading = async (reading) => {
    await readingsApi.remove(reading.id);
    notifyDataChanged();
  };

  const stats = dailyReport?.stats || {
    average: null,
    highest: null,
    lowest: null,
    count: 0,
  };

  return (
    <DashboardLayout>
      {/* Editorial header row — single date reference, fits all 4 reading cards above the fold */}
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <div className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-ruby-600">
            <span className="h-px w-5 bg-ruby-500/60" aria-hidden="true" />
            <span>
              {formatDisplayDate(selectedDate)}
              {isFresh && stats.count > 0 ? ` · ${stats.count} of 4 logged` : ''}
            </span>
          </div>
          <h1 className="font-editorial text-[clamp(2.15rem,1.7rem+1.3vw,2.75rem)] font-normal leading-[1] tracking-[-0.015em] text-berry-900">
            Glucose{' '}
            <span className="sweety-hero-accent italic pr-1">overview.</span>
          </h1>
        </div>

        <button
          type="button"
          onClick={() => openAddModal(nextMissingSlot?.key || 'morning_fasting')}
          disabled={isLoading || Boolean(state.error)}
          className="inline-flex min-h-touch w-full items-center justify-center gap-2 rounded-full bg-sweety-ruby px-6 text-sm font-semibold text-white shadow-[0_12px_24px_-12px_rgba(140,15,42,0.58),inset_0_1px_0_rgba(255,255,255,0.22)] transition-all duration-150 hover:brightness-105 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add reading
        </button>
      </div>

      {state.error ? (
        <div
          role="alert"
          className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ruby-300 bg-status-highBg px-4 py-3 text-sm font-medium text-ruby-800"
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

      {/* Open Editorial Two-Column Workspace (zero nested box soup) */}
      <div className="mb-4 grid grid-cols-1 gap-6 border-t border-berry-200/55 pt-4 lg:grid-cols-[0.86fr_1.14fr] lg:gap-0">
        {/* LEFT — OPEN DAILY TRACKING STAGE */}
        <section className="flex flex-col items-center justify-between gap-2 lg:pr-8">
          <div className="flex w-full items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-berry-500">
                Daily tracking
              </h2>
              <p className="mt-0.5 text-xs text-berry-400">
                Tap any ring segment or glass to interact.
              </p>
            </div>
            {isFresh ? (
              nextMissingSlot ? (
                <button
                  type="button"
                  onClick={() => openAddModal(nextMissingSlot.key)}
                  className="shrink-0 border-b border-ruby-500/50 pb-0.5 text-xs font-semibold text-ruby-600 transition-colors hover:border-ruby-600"
                >
                  Next: {nextMissingSlot.shortLabel} &rarr;
                </button>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-status-target">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  All logged
                </span>
              )
            ) : null}
          </div>

          <FoodPlateRing
            readingsBySlot={readingsBySlot}
            disabled={isLoading || Boolean(state.error)}
            onSelectSlot={(slotKey) => {
              if (readingsBySlot[slotKey]) {
                openEditModal(readingsBySlot[slotKey]);
              } else {
                openAddModal(slotKey);
              }
            }}
          />
        </section>

        {/* RIGHT — OPEN HAIRLINE-RULED DAILY SUMMARY */}
        <section className="flex flex-col justify-between gap-4 border-t border-berry-200/55 pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-berry-500">
                Daily summary
              </h2>
              <p className="mt-0.5 text-xs text-berry-400">
                {isLoading ? 'Loading latest values…' : 'Key metrics for the selected date.'}
              </p>
            </div>
            <div className="flex items-center gap-4">
              {isFresh && dailyReport?.stats?.count > 0 ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-status-target">
                  <span className="h-1.5 w-1.5 rounded-full bg-status-target" aria-hidden="true" />
                  {dailyReport.inTargetCount} in target
                </span>
              ) : null}
              <Link
                to="/reports"
                className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-berry-800 underline-offset-4 transition-colors hover:text-ruby-600 hover:underline"
              >
                View reports
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Open Hairline-Ruled 2x2 Editorial Metric Matrix */}
          {isLoading ? (
            <div className="grid grid-cols-2 border-y border-berry-200/50 py-3" role="status" aria-label="Loading daily summary">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="p-3">
                  <SkeletonBlock className="h-3 w-16" />
                  <SkeletonBlock className="mt-2 h-8 w-20" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 border-y border-berry-200/50 sm:grid-cols-4">
              <div className="py-3.5 pr-4">
                <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-ruby-600">
                  <Activity className="h-3 w-3" aria-hidden="true" />
                  Average
                </p>
                <p className="mt-1.5 flex items-baseline gap-1">
                  <span className="sweety-hero-accent font-editorial text-[2.35rem] leading-none tabular-nums">
                    <AnimatedNumber value={stats.average} decimals={1} />
                  </span>
                  <span className="text-[11px] font-medium text-berry-500">
                    {stats.average !== null ? 'mg/dL' : ''}
                  </span>
                </p>
              </div>

              <div className="border-l border-berry-200/50 py-3.5 pl-4 pr-3">
                <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-berry-400">
                  <ArrowUpRight className="h-3 w-3 text-ruby-500" aria-hidden="true" />
                  Highest
                </p>
                <p className="mt-1.5 flex items-baseline gap-1 text-berry-900">
                  <span className="font-editorial text-[2.35rem] leading-none tabular-nums">
                    <AnimatedNumber value={stats.highest} />
                  </span>
                  <span className="text-[11px] font-medium text-berry-500">
                    {stats.highest !== null ? 'mg/dL' : ''}
                  </span>
                </p>
              </div>

              <div className="border-t border-berry-200/50 py-3.5 pr-4 sm:border-l sm:border-t-0 sm:pl-4 sm:pr-3">
                <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-berry-400">
                  <ArrowDownRight className="h-3 w-3 text-status-target" aria-hidden="true" />
                  Lowest
                </p>
                <p className="mt-1.5 flex items-baseline gap-1 text-berry-900">
                  <span className="font-editorial text-[2.35rem] leading-none tabular-nums">
                    <AnimatedNumber value={stats.lowest} />
                  </span>
                  <span className="text-[11px] font-medium text-berry-500">
                    {stats.lowest !== null ? 'mg/dL' : ''}
                  </span>
                </p>
              </div>

              <div className="border-l border-t border-berry-200/50 py-3.5 pl-4 sm:border-t-0">
                <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-berry-400">
                  <Hash className="h-3 w-3" aria-hidden="true" />
                  Count
                </p>
                <p className="mt-1.5 flex items-baseline gap-1 text-berry-900">
                  <span className="font-editorial text-[2.35rem] leading-none tabular-nums">
                    <AnimatedNumber value={stats.count} />
                  </span>
                  <span className="text-[11px] font-medium text-berry-500">
                    {stats.count === 1 ? 'entry' : 'entries'}
                  </span>
                </p>
              </div>
            </div>
          )}

          {/* Open Borderless Trend Chart */}
          <div className="pt-1">
            <div className="mb-1 flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-berry-600">{sparklineCaption}</p>
              {showDailyTargetBand ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-status-target">
                  <span className="h-2 w-2 rounded-sm bg-status-target/20 ring-1 ring-status-target/40" aria-hidden="true" />
                  Target band
                </span>
              ) : null}
            </div>
            {isLoading ? (
              <SkeletonBlock className="h-[118px] w-full" />
            ) : sparklineData.length >= 2 ? (
              <div className="h-[118px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sparklineData} margin={{ top: 10, right: 12, left: 12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="sweetySparkFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#C8102E" stopOpacity={0.22} />
                        <stop offset="100%" stopColor="#C8102E" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      vertical={false}
                      stroke="rgba(125,74,86,0.12)"
                      strokeDasharray="3 3"
                    />
                    {showDailyTargetBand ? (
                      <ReferenceArea
                        y1={user.targets.fastingMin}
                        y2={user.targets.postmealMax}
                        fill="#10B981"
                        fillOpacity={0.08}
                        stroke="none"
                      />
                    ) : null}
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      interval={0}
                      padding={{ left: 24, right: 24 }}
                      tick={{ fill: '#7D4A56', fontSize: 10, fontWeight: 600 }}
                      dy={4}
                    />
                    <YAxis hide domain={['dataMin - 18', 'dataMax + 18']} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(255,255,255,0.97)',
                        border: '1px solid rgba(250,221,226,0.95)',
                        borderRadius: '12px',
                        boxShadow: '0 10px 24px -10px rgba(140,15,42,0.2)',
                        fontSize: '12px',
                      }}
                      formatter={(val) => [`${val} mg/dL`, 'Glucose']}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="#C8102E"
                      strokeWidth={2.25}
                      fill="url(#sweetySparkFill)"
                      dot={{ r: 4, fill: '#FFFFFF', stroke: '#C8102E', strokeWidth: 2 }}
                      activeDot={{ r: 5.5, fill: '#C8102E', stroke: '#FFFFFF', strokeWidth: 2 }}
                      isAnimationActive={!prefersReducedMotion}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="py-10 text-center text-xs italic text-berry-400">
                {state.error
                  ? 'Trend unavailable right now.'
                  : 'Log at least two readings to see your trend curve.'}
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Open Editorial Reading Slots Ledger */}
      <section aria-label="Daily reading slots">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-berry-500">
            Today&rsquo;s reading slots
          </h2>
          <span className="text-xs font-medium text-berry-400">
            Targets: {user?.targets?.fastingMin}&ndash;{user?.targets?.fastingMax} fasting &middot;{' '}
            {user?.targets?.postmealMin}&ndash;{user?.targets?.postmealMax} after meals
          </span>
        </div>

        {isLoading ? (
          <OverviewCardsSkeleton />
        ) : state.error ? (
          <SurfaceCard variant="panel" className="p-6 text-center text-sm text-berry-500">
            Reading slots are temporarily hidden while we cannot confirm data for{' '}
            {formatDisplayDate(selectedDate)}. Use Retry above to reload.
          </SurfaceCard>
        ) : (
          <DailyReadingCards
            readingsBySlot={readingsBySlot}
            targets={user?.targets}
            onAdd={openAddModal}
            onEdit={openEditModal}
            onDelete={(reading) => setDeleteTarget(reading)}
          />
        )}
      </section>

      <ReadingModal
        isOpen={modalState.isOpen}
        mode={modalState.mode}
        initialReading={modalState.reading}
        defaultDate={selectedDate}
        today={today}
        defaultSlot={modalState.slot}
        occupiedSlots={occupiedSlots}
        onClose={() => setModalState((prev) => ({ ...prev, isOpen: false }))}
        onSave={handleSaveReading}
      />

      <ConfirmDeleteDialog
        reading={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteReading}
      />
    </DashboardLayout>
  );
}
