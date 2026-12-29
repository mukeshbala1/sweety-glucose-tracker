import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { AlertCircle, ArrowRight, Plus, RefreshCw } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useSelectedDate } from '../context/SelectedDateContext';
import { readingsApi, reportsApi } from '../lib/api';
import { SLOT_MAP, formatDisplayDate } from '../lib/glucose';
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
      {/* Compact Header Row for crisp 1366x920 above-the-fold composition */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ruby-600">
            {formatDisplayDate(selectedDate)}
          </p>
          <h1 className="text-[clamp(1.65rem,1.35rem+1vw,2.2rem)] font-bold leading-tight tracking-[-0.03em] text-berry-900">
            Glucose overview
          </h1>
        </div>

        <button
          type="button"
          onClick={() => openAddModal()}
          disabled={isLoading || Boolean(state.error)}
          className="sweety-btn-primary text-sm"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add reading
        </button>
      </div>

      {state.error ? (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ruby-300 bg-status-highBg px-4 py-3 text-sm font-medium text-ruby-800"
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

      {/* Two Large Primary Panels */}
      <div className="mb-3 grid grid-cols-1 gap-3.5 lg:grid-cols-[0.95fr_1.05fr]">
        {/* LEFT PANEL — DAILY TRACKING */}
        <SurfaceCard
          variant="panel"
          className="flex flex-col items-center justify-between gap-2 p-4 lg:p-4"
        >
          <div className="w-full text-left">
            <h2 className="text-base font-semibold text-berry-900">Daily tracking</h2>
            <p className="text-xs text-berry-500">
              Your four daily slots around today&rsquo;s balance ring.
            </p>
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
        </SurfaceCard>

        {/* RIGHT PANEL — DAILY SUMMARY */}
        <SurfaceCard variant="panel" className="flex flex-col justify-between gap-2.5 p-4 lg:p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-berry-900">Daily summary</h2>
              <p className="text-xs text-berry-500">
                {isLoading ? 'Loading latest values…' : formatDisplayDate(selectedDate)}
              </p>
            </div>
            {isFresh && dailyReport?.stats?.count > 0 ? (
              <span className="rounded-full bg-status-targetBg px-3 py-1 text-xs font-semibold text-status-target">
                {dailyReport.inTargetCount} in target
              </span>
            ) : null}
          </div>

          {/* 2x2 Statistics Grid */}
          {isLoading ? (
            <div className="grid grid-cols-2 gap-2.5" role="status" aria-label="Loading daily summary">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="rounded-card border border-white/85 bg-white/60 p-3">
                  <SkeletonBlock className="h-3 w-16" />
                  <SkeletonBlock className="mt-1.5 h-7 w-20" />
                  <SkeletonBlock className="mt-1 h-3 w-12" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-card border border-white/95 bg-white/65 px-3.5 py-2.5 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-berry-400">
                  Average
                </p>
                <p className="numeric-light mt-0.5 text-[clamp(1.6rem,1.25rem+0.9vw,2.2rem)] leading-none text-ruby-600">
                  <AnimatedNumber value={stats.average} decimals={1} />
                </p>
                <p className="mt-1 text-[11px] text-berry-500">
                  {stats.average !== null ? 'mg/dL' : 'No data yet'}
                </p>
              </div>

              <div className="rounded-card border border-white/95 bg-white/65 px-3.5 py-2.5 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-berry-400">
                  Highest
                </p>
                <p className="numeric-light mt-0.5 text-[clamp(1.6rem,1.25rem+0.9vw,2.2rem)] leading-none text-berry-900">
                  <AnimatedNumber value={stats.highest} />
                </p>
                <p className="mt-1 text-[11px] text-berry-500">
                  {stats.highest !== null ? 'mg/dL' : 'No data yet'}
                </p>
              </div>

              <div className="rounded-card border border-white/95 bg-white/65 px-3.5 py-2.5 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-berry-400">
                  Lowest
                </p>
                <p className="numeric-light mt-0.5 text-[clamp(1.6rem,1.25rem+0.9vw,2.2rem)] leading-none text-berry-900">
                  <AnimatedNumber value={stats.lowest} />
                </p>
                <p className="mt-1 text-[11px] text-berry-500">
                  {stats.lowest !== null ? 'mg/dL' : 'No data yet'}
                </p>
              </div>

              <div className="rounded-card border border-white/95 bg-white/65 px-3.5 py-2.5 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-berry-400">
                  Count
                </p>
                <p className="numeric-light mt-0.5 text-[clamp(1.6rem,1.25rem+0.9vw,2.2rem)] leading-none text-berry-900">
                  <AnimatedNumber value={stats.count} />
                </p>
                <p className="mt-1 text-[11px] text-berry-500">
                  {stats.count === 1 ? 'reading' : 'readings'}
                </p>
              </div>
            </div>
          )}

          {/* Compact Dynamic Sparkline */}
          <div className="rounded-card border border-white/90 bg-white/55 px-3.5 py-2">
            <p className="mb-1 text-xs font-semibold text-berry-500">{sparklineCaption}</p>
            {isLoading ? (
              <SkeletonBlock className="h-[68px] w-full" />
            ) : sparklineData.length >= 2 ? (
              <div className="h-[68px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sparklineData} margin={{ top: 8, right: 8, left: 8, bottom: 2 }}>
                    <defs>
                      <linearGradient id="sweetySparkFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#C8102E" stopOpacity={0.28} />
                        <stop offset="100%" stopColor="#C8102E" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="label" hide />
                    <YAxis hide domain={['dataMin - 10', 'dataMax + 10']} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(255,255,255,0.96)',
                        border: '1px solid rgba(250,221,226,0.95)',
                        borderRadius: '14px',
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
                      dot={{ r: 3.5, fill: '#C8102E', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                      activeDot={{ r: 5, fill: '#8C0F2A', stroke: '#FFFFFF', strokeWidth: 2 }}
                      isAnimationActive={!prefersReducedMotion}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="py-5 text-center text-xs text-berry-400">
                {state.error
                  ? 'Trend unavailable right now.'
                  : 'Log at least two readings to see your trend sparkline.'}
              </p>
            )}
          </div>

          <Link to="/reports" className="sweety-btn-primary w-full text-sm">
            View reports
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </SurfaceCard>
      </div>

      {/* Four Daily Reading Cards */}
      <section aria-label="Daily reading slots">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-berry-900">Today&rsquo;s reading slots</h2>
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
