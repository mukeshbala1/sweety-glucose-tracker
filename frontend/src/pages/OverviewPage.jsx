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
      {/* Crisp, compact header row (single date reference — keeps all 4 reading cards visible above the fold) */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[clamp(1.6rem,1.3rem+0.9vw,2.1rem)] font-bold leading-tight tracking-[-0.03em] text-berry-900">
            Glucose overview
          </h1>
          <p className="text-xs font-medium text-berry-500 sm:text-[13px]">
            {formatDisplayDate(selectedDate)}
            {isFresh && stats.count > 0 ? (
              <>
                {' '}
                &middot;{' '}
                <span className="font-semibold text-berry-700">
                  {stats.count} of 4 logged
                </span>
              </>
            ) : null}
          </p>
        </div>

        <button
          type="button"
          onClick={() => openAddModal(nextMissingSlot?.key || 'morning_fasting')}
          disabled={isLoading || Boolean(state.error)}
          className="inline-flex min-h-touch w-full items-center justify-center gap-2 rounded-xl bg-sweety-ruby px-5 text-sm font-semibold text-white shadow-[0_12px_24px_-12px_rgba(140,15,42,0.58),inset_0_1px_0_rgba(255,255,255,0.22)] transition-all duration-150 hover:brightness-105 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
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

      {/* Two Primary Bento Panels */}
      <div className="mb-3 grid grid-cols-1 gap-3.5 lg:grid-cols-[0.9fr_1.1fr]">
        {/* LEFT PANEL — DAILY TRACKING */}
        <section className="flex flex-col items-center justify-between gap-1.5 rounded-[24px] border border-white/95 bg-white/90 p-4 shadow-[0_14px_34px_-22px_rgba(51,16,26,0.16)] backdrop-blur-xl lg:px-5 lg:py-4">
          <div className="flex w-full items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[15px] font-bold tracking-[-0.015em] text-berry-900">
                Daily tracking
              </h2>
              <p className="text-xs text-berry-500">Tap any ring segment or the glass to interact.</p>
            </div>
            {isFresh ? (
              nextMissingSlot ? (
                <button
                  type="button"
                  onClick={() => openAddModal(nextMissingSlot.key)}
                  className="shrink-0 rounded-full border border-ruby-200/80 bg-rosewash-100/90 px-3 py-1 text-[11px] font-semibold text-ruby-700 transition-colors hover:bg-ruby-600 hover:text-white"
                >
                  Next: {nextMissingSlot.shortLabel}
                </button>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-status-targetBg px-3 py-1 text-[11px] font-semibold text-status-target">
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

        {/* RIGHT PANEL — DAILY SUMMARY */}
        <section className="flex flex-col justify-between gap-3 rounded-[24px] border border-white/95 bg-white/90 p-4 shadow-[0_14px_34px_-22px_rgba(51,16,26,0.16)] backdrop-blur-xl lg:px-5 lg:py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-bold tracking-[-0.015em] text-berry-900">
                Daily summary
              </h2>
              <p className="text-xs text-berry-500">
                {isLoading ? 'Loading latest values…' : 'Key metrics for the selected date.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {isFresh && dailyReport?.stats?.count > 0 ? (
                <span className="inline-flex items-center rounded-full bg-status-targetBg px-2.5 py-1 text-[11px] font-semibold text-status-target">
                  {dailyReport.inTargetCount} in target
                </span>
              ) : null}
              <Link
                to="/reports"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-berry-200/75 bg-white px-3.5 text-xs font-semibold text-berry-800 shadow-sm transition-colors hover:border-ruby-200 hover:bg-rosewash-50 hover:text-ruby-700"
              >
                View reports
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Upgraded 2x2 KPI Grid */}
          {isLoading ? (
            <div className="grid grid-cols-2 gap-2.5" role="status" aria-label="Loading daily summary">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="rounded-2xl border border-berry-200/50 bg-rosewash-50/40 p-3">
                  <SkeletonBlock className="h-3 w-16" />
                  <SkeletonBlock className="mt-2 h-7 w-20" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="relative overflow-hidden rounded-2xl border border-ruby-200/60 bg-gradient-to-br from-rosewash-50 via-white to-rosewash-100/50 px-3.5 py-3 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-ruby-600/85">
                    Average
                  </p>
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-ruby-600/10 text-ruby-600">
                    <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-1.5 flex items-baseline gap-1 font-semibold tabular-nums tracking-[-0.03em] text-ruby-600">
                  <span className="text-[clamp(1.55rem,1.25rem+0.8vw,2rem)] leading-none">
                    <AnimatedNumber value={stats.average} decimals={1} />
                  </span>
                  <span className="text-xs font-medium text-berry-500">
                    {stats.average !== null ? 'mg/dL' : 'No data'}
                  </span>
                </p>
              </div>

              <div className="rounded-2xl border border-berry-200/55 bg-rosewash-50/35 px-3.5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-berry-400">
                    Highest
                  </p>
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-white text-ruby-600 shadow-sm">
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-1.5 flex items-baseline gap-1 font-semibold tabular-nums tracking-[-0.03em] text-berry-900">
                  <span className="text-[clamp(1.55rem,1.25rem+0.8vw,2rem)] leading-none">
                    <AnimatedNumber value={stats.highest} />
                  </span>
                  <span className="text-xs font-medium text-berry-500">
                    {stats.highest !== null ? 'mg/dL' : 'No data'}
                  </span>
                </p>
              </div>

              <div className="rounded-2xl border border-berry-200/55 bg-rosewash-50/35 px-3.5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-berry-400">
                    Lowest
                  </p>
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-white text-status-target shadow-sm">
                    <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-1.5 flex items-baseline gap-1 font-semibold tabular-nums tracking-[-0.03em] text-berry-900">
                  <span className="text-[clamp(1.55rem,1.25rem+0.8vw,2rem)] leading-none">
                    <AnimatedNumber value={stats.lowest} />
                  </span>
                  <span className="text-xs font-medium text-berry-500">
                    {stats.lowest !== null ? 'mg/dL' : 'No data'}
                  </span>
                </p>
              </div>

              <div className="rounded-2xl border border-berry-200/55 bg-rosewash-50/35 px-3.5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-berry-400">
                    Count
                  </p>
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-white text-berry-600 shadow-sm">
                    <Hash className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-1.5 flex items-baseline gap-1 font-semibold tabular-nums tracking-[-0.03em] text-berry-900">
                  <span className="text-[clamp(1.55rem,1.25rem+0.8vw,2rem)] leading-none">
                    <AnimatedNumber value={stats.count} />
                  </span>
                  <span className="text-xs font-medium text-berry-500">
                    {stats.count === 1 ? 'reading' : 'readings'}
                  </span>
                </p>
              </div>
            </div>
          )}

          {/* Labeled Dynamic Trend Chart with Soft Target Band */}
          <div className="rounded-2xl border border-berry-200/55 bg-rosewash-50/30 px-3.5 pb-2 pt-2.5">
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
              <SkeletonBlock className="h-[104px] w-full" />
            ) : sparklineData.length >= 2 ? (
              <div className="h-[104px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sparklineData} margin={{ top: 8, right: 12, left: 12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="sweetySparkFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#C8102E" stopOpacity={0.22} />
                        <stop offset="100%" stopColor="#C8102E" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      vertical={false}
                      stroke="rgba(125,74,86,0.1)"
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
                      strokeWidth={2.5}
                      fill="url(#sweetySparkFill)"
                      dot={{ r: 4, fill: '#FFFFFF', stroke: '#C8102E', strokeWidth: 2.25 }}
                      activeDot={{ r: 5.5, fill: '#C8102E', stroke: '#FFFFFF', strokeWidth: 2 }}
                      isAnimationActive={!prefersReducedMotion}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="py-8 text-center text-xs text-berry-400">
                {state.error
                  ? 'Trend unavailable right now.'
                  : 'Log at least two readings to see your trend chart.'}
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Four Daily Reading Cards */}
      <section aria-label="Daily reading slots">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold tracking-[-0.015em] text-berry-900">
            Today&rsquo;s reading slots
          </h2>
          <span className="text-xs font-medium text-berry-500">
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
