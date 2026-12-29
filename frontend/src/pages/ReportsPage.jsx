import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, RefreshCw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSelectedDate } from '../context/SelectedDateContext';
import { reportsApi } from '../lib/api';
import { SLOT_MAP, formatDisplayDate, formatShortDate } from '../lib/glucose';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { SurfaceCard } from '../components/layout/SurfaceCard';
import { AnimatedNumber } from '../components/dashboard/AnimatedNumber';
import { SkeletonBlock } from '../components/dashboard/DashboardSkeleton';

const PERIOD_TABS = [
  { key: 'daily', label: 'Daily' },
  { key: 'mtd', label: 'Month-to-date' },
  { key: 'previous_month', label: 'Previous month' },
];

export function ReportsPage() {
  const { selectedDate, dataVersion } = useSelectedDate();
  const prefersReducedMotion = useReducedMotion();
  const [period, setPeriod] = useState('mtd');
  const [retryTick, setRetryTick] = useState(0);

  const activeKey = `${period}|${selectedDate}|${dataVersion}`;
  const requestIdRef = useRef(0);

  const [state, setState] = useState({
    loadedKey: null,
    report: null,
    loading: true,
    error: '',
  });

  const loadReport = useCallback(
    async (signal, reqKey, reqId) => {
      setState((prev) => ({
        loadedKey: prev.loadedKey === reqKey ? prev.loadedKey : null,
        report: prev.loadedKey === reqKey ? prev.report : null,
        loading: true,
        error: '',
      }));

      try {
        const res = await reportsApi.summary({ period, date: selectedDate }, signal);
        if (signal.aborted || reqId !== requestIdRef.current) return;
        setState({
          loadedKey: reqKey,
          report: res.report || null,
          loading: false,
          error: '',
        });
      } catch (err) {
        if (err?.name === 'AbortError' || signal.aborted || reqId !== requestIdRef.current) return;
        setState({
          loadedKey: null,
          report: null,
          loading: false,
          error: err?.message || 'Unable to load report data right now.',
        });
      }
    },
    [period, selectedDate],
  );

  useEffect(() => {
    const controller = new AbortController();
    const reqId = requestIdRef.current + 1;
    requestIdRef.current = reqId;
    loadReport(controller.signal, activeKey, reqId);
    return () => controller.abort();
  }, [loadReport, activeKey, retryTick]);

  const isFresh = state.loadedKey === activeKey && !state.error;
  const isLoading = state.loading || (!isFresh && !state.error);
  const report = isFresh ? state.report : null;
  const stats = report?.stats || { highest: null, lowest: null, average: null, count: 0 };
  const isEmpty = isFresh && stats.count === 0;

  const lineChartData =
    period === 'daily'
      ? (report?.readings || []).map((r) => ({
          label: SLOT_MAP[r.slot]?.shortLabel || r.slot,
          value: r.valueMgDl,
        }))
      : (report?.dailyAverages || []).map((d) => ({
          label: formatShortDate(d.date),
          value: d.average,
        }));

  const barChartData = (report?.dailyAverages || []).map((d) => ({
    label: formatShortDate(d.date),
    average: d.average,
    count: d.count,
  }));

  const tooltipStyle = {
    backgroundColor: 'rgba(255,255,255,0.97)',
    border: '1px solid rgba(250,221,226,0.95)',
    borderRadius: '14px',
    boxShadow: '0 10px 24px -10px rgba(140,15,42,0.2)',
    fontSize: '12px',
  };

  return (
    <DashboardLayout>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-ruby-600">
            <span className="h-px w-5 bg-ruby-500/60" aria-hidden="true" />
            <span>
              {report
                ? `${formatDisplayDate(report.periodStart)}${
                    report.periodStart !== report.periodEnd
                      ? ` – ${formatDisplayDate(report.periodEnd)}`
                      : ''
                  }`
                : formatDisplayDate(selectedDate)}
            </span>
          </div>
          <h1 className="font-editorial text-[clamp(2.25rem,1.75rem+1.5vw,3rem)] font-normal leading-[1] tracking-[-0.015em] text-berry-900">
            Glucose{' '}
            <span className="sweety-hero-accent italic pr-1">reports.</span>
          </h1>
        </div>

        {/* Minimalist Hairline Period Tabs */}
        <div
          role="tablist"
          aria-label="Report period"
          className="inline-flex flex-wrap items-center gap-5 border-b border-berry-200/55"
        >
          {PERIOD_TABS.map((tab) => {
            const active = period === tab.key;
            return (
              <button
                key={tab.key}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setPeriod(tab.key)}
                className={`relative min-h-touch pb-1 text-xs font-semibold transition-colors sm:text-sm ${
                  active ? 'text-berry-900' : 'text-berry-400 hover:text-berry-700'
                }`}
              >
                {tab.label}
                {active ? (
                  <motion.span
                    layoutId="report-period-underline"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 460, damping: 36 }
                    }
                    className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-sweety-ruby"
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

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

      {/* Open Hairline-Ruled Editorial Stat Strip (zero 5-card box soup!) */}
      {isLoading ? (
        <div
          className="mb-6 grid grid-cols-2 border-y border-berry-200/55 py-5 lg:grid-cols-5"
          role="status"
          aria-label="Loading report summary"
        >
          {[0, 1, 2, 3, 4].map((idx) => (
            <div key={idx} className="px-4 py-2">
              <SkeletonBlock className="h-3 w-16" />
              <SkeletonBlock className="mt-2 h-8 w-20" />
            </div>
          ))}
        </div>
      ) : (
        <div className="mb-7 grid grid-cols-2 border-y border-berry-200/55 lg:grid-cols-5">
          <div className="py-5 pr-4 lg:pr-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-ruby-600">
              Average
            </p>
            <p className="mt-2 flex items-baseline gap-1.5">
              <span className="sweety-hero-accent font-editorial text-[2.85rem] leading-none tabular-nums">
                <AnimatedNumber value={stats.average} decimals={1} />
              </span>
              <span className="text-xs font-medium text-berry-500">mg/dL</span>
            </p>
          </div>

          <div className="border-l border-berry-200/50 py-5 pl-4 pr-4 lg:px-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-berry-400">
              Highest
            </p>
            <p className="mt-2 flex items-baseline gap-1.5 text-berry-900">
              <span className="font-editorial text-[2.85rem] leading-none tabular-nums">
                <AnimatedNumber value={stats.highest} />
              </span>
              <span className="text-xs font-medium text-berry-500">mg/dL</span>
            </p>
          </div>

          <div className="border-t border-berry-200/50 py-5 pr-4 lg:border-l lg:border-t-0 lg:px-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-berry-400">
              Lowest
            </p>
            <p className="mt-2 flex items-baseline gap-1.5 text-berry-900">
              <span className="font-editorial text-[2.85rem] leading-none tabular-nums">
                <AnimatedNumber value={stats.lowest} />
              </span>
              <span className="text-xs font-medium text-berry-500">mg/dL</span>
            </p>
          </div>

          <div className="border-l border-t border-berry-200/50 py-5 pl-4 pr-4 lg:border-t-0 lg:px-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-berry-400">
              Count
            </p>
            <p className="mt-2 flex items-baseline gap-1.5 text-berry-900">
              <span className="font-editorial text-[2.85rem] leading-none tabular-nums">
                <AnimatedNumber value={stats.count} />
              </span>
              <span className="text-xs font-medium text-berry-500">readings</span>
            </p>
          </div>

          <div className="col-span-2 border-t border-berry-200/50 py-5 lg:col-span-1 lg:border-l lg:border-t-0 lg:pl-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-status-target">
              In target
            </p>
            <p className="mt-2 flex items-baseline gap-1.5 text-berry-900">
              <span className="font-editorial text-[2.85rem] leading-none text-status-target tabular-nums">
                <AnimatedNumber value={report?.inTargetCount ?? 0} />
              </span>
              <span className="text-xs font-medium text-berry-500">of {stats.count} logged</span>
            </p>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <SkeletonBlock className="h-[260px] w-full" />
          <SkeletonBlock className="h-[260px] w-full" />
        </div>
      ) : state.error ? (
        <div className="py-12 text-center text-sm text-berry-500">
          Report data is temporarily unavailable. Use Retry above to reload.
        </div>
      ) : isEmpty ? (
        <div className="py-16 text-center">
          <h2 className="font-editorial text-2xl text-berry-900">No readings for this period</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-berry-500">
            Try switching to another period or selecting an earlier date to explore your logged
            readings and trends.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Open Side-by-Side Interactive Charts */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-0">
            <section className="lg:pr-8">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-berry-500">
                {period === 'daily' ? 'Readings through the day' : 'Glucose trend'}
              </h2>
              <p className="mb-4 mt-0.5 text-xs text-berry-400">
                {period === 'daily'
                  ? 'Recorded slot values in mg/dL.'
                  : 'Daily average glucose in mg/dL.'}
              </p>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={lineChartData} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(125,74,86,0.12)" />
                    <XAxis dataKey="label" tick={{ fill: '#7D4A56', fontSize: 11 }} />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#7D4A56', fontSize: 11 }}
                      domain={[
                        (dataMin) => Math.max(0, Math.floor((dataMin - 15) / 10) * 10),
                        (dataMax) => Math.ceil((dataMax + 15) / 10) * 10,
                      ]}
                    />
                    <Tooltip
                      cursor={{ stroke: 'rgba(200,16,46,0.28)', strokeWidth: 1, strokeDasharray: '3 3' }}
                      contentStyle={tooltipStyle}
                      formatter={(val) => [`${val} mg/dL`, 'Glucose']}
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#C8102E"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#C8102E', stroke: '#FFFFFF', strokeWidth: 2 }}
                      activeDot={{ r: 6, fill: '#8C0F2A', stroke: '#FFFFFF', strokeWidth: 2 }}
                      isAnimationActive={!prefersReducedMotion}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="border-t border-berry-200/55 pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-berry-500">
                Daily average bar chart
              </h2>
              <p className="mb-4 mt-0.5 text-xs text-berry-400">
                Hover or tap any bar to see the daily average and reading count.
              </p>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barChartData} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(125,74,86,0.12)" />
                    <XAxis dataKey="label" tick={{ fill: '#7D4A56', fontSize: 11 }} />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#7D4A56', fontSize: 11 }}
                      domain={[0, (dataMax) => Math.ceil((dataMax + 20) / 10) * 10]}
                    />
                    <Tooltip
                      cursor={false}
                      contentStyle={tooltipStyle}
                      formatter={(val, _name, item) => [
                        `${val} mg/dL (${item?.payload?.count || 0} logged)`,
                        'Daily avg',
                      ]}
                    />
                    <Bar
                      dataKey="average"
                      fill="#C8102E"
                      activeBar={{ fill: '#E12D4B' }}
                      radius={[8, 8, 2, 2]}
                      maxBarSize={32}
                      isAnimationActive={!prefersReducedMotion}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Open Average by Time Slot Row */}
          <section className="border-t border-berry-200/55 pt-6">
            <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-berry-500">
              Average by time of day
            </h2>
            <div className="grid grid-cols-2 border-b border-berry-200/55 lg:grid-cols-4">
              {(report?.bySlot || []).map((slotRow, idx) => {
                const meta = SLOT_MAP[slotRow.slot];
                const Icon = meta?.icon;
                return (
                  <div
                    key={slotRow.slot}
                    className={`py-4 pr-4 ${
                      idx > 0 ? 'lg:border-l lg:border-berry-200/50 lg:pl-6' : ''
                    } ${idx % 2 === 1 ? 'border-l border-berry-200/50 pl-4' : ''} ${
                      idx >= 2 ? 'border-t border-berry-200/50 lg:border-t-0' : ''
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-berry-500">
                      {Icon ? <Icon className="h-3.5 w-3.5 text-ruby-600" aria-hidden="true" /> : null}
                      <span className="text-[11px] font-bold uppercase tracking-[0.1em]">
                        {meta?.shortLabel || slotRow.slot}
                      </span>
                    </div>
                    <p className="mt-2 flex items-baseline gap-1 text-berry-900">
                      <span className="font-editorial text-[2.2rem] leading-none tabular-nums">
                        {slotRow.average !== null ? `${slotRow.average.toFixed(1)}` : '—'}
                      </span>
                      {slotRow.average !== null ? (
                        <span className="text-xs font-medium text-berry-500">mg/dL</span>
                      ) : null}
                    </p>
                    <p className="mt-1 text-xs text-berry-400">
                      {slotRow.count} {slotRow.count === 1 ? 'reading' : 'readings'}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Daily Report Individual Readings List */}
          {period === 'daily' ? (
            <section className="pt-2">
              <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-berry-500">
                Individual readings for {formatDisplayDate(selectedDate)}
              </h2>
              <ul className="divide-y divide-berry-200/50 border-y border-berry-200/55">
                {(report?.readings || []).map((reading) => {
                  const meta = SLOT_MAP[reading.slot];
                  const Icon = meta?.icon;
                  return (
                    <li
                      key={reading.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                    >
                      <div className="flex items-center gap-3">
                        {Icon ? <Icon className="h-4 w-4 text-ruby-600" aria-hidden="true" /> : null}
                        <div>
                          <p className="text-sm font-semibold text-berry-900">{meta?.label}</p>
                          {reading.notes ? (
                            <p className="text-xs text-berry-500">{reading.notes}</p>
                          ) : null}
                        </div>
                      </div>
                      <p className="flex items-baseline gap-1 text-berry-900">
                        <span className="font-editorial text-2xl leading-none tabular-nums">
                          {reading.valueMgDl}
                        </span>
                        <span className="text-xs font-medium text-berry-500">mg/dL</span>
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </DashboardLayout>
  );
}
