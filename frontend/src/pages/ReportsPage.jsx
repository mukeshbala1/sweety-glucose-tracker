import { useCallback, useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { AlertCircle } from 'lucide-react';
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

const PERIOD_TABS = [
  { key: 'daily', label: 'Daily' },
  { key: 'mtd', label: 'Month-to-date' },
  { key: 'previous_month', label: 'Previous month' },
];

export function ReportsPage() {
  const { selectedDate, dataVersion } = useSelectedDate();
  const prefersReducedMotion = useReducedMotion();
  const [period, setPeriod] = useState('mtd');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReport = useCallback(
    async (signal) => {
      setLoading(true);
      setError('');
      try {
        const res = await reportsApi.summary({ period, date: selectedDate }, signal);
        setReport(res.report || null);
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setError(err?.message || 'Unable to load report data right now.');
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [period, selectedDate],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadReport(controller.signal);
    return () => controller.abort();
  }, [loadReport, dataVersion]);

  const stats = report?.stats || { highest: null, lowest: null, average: null, count: 0 };
  const isEmpty = !loading && stats.count === 0;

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
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ruby-600">
            {report
              ? `${formatDisplayDate(report.periodStart)}${
                  report.periodStart !== report.periodEnd
                    ? ` – ${formatDisplayDate(report.periodEnd)}`
                    : ''
                }`
              : formatDisplayDate(selectedDate)}
          </p>
          <h1 className="text-fluid-title font-light leading-tight tracking-tight text-berry-900">
            Glucose reports
          </h1>
        </div>

        {/* Period Switcher */}
        <div
          role="tablist"
          aria-label="Report period"
          className="sweety-glass inline-flex flex-wrap items-center gap-1 rounded-full p-1"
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
                className={`min-h-touch rounded-full px-4 text-xs font-semibold transition-all sm:text-sm ${
                  active
                    ? 'bg-sweety-ruby text-white shadow-btn-primary'
                    : 'text-berry-700 hover:bg-white/75'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-2xl border border-ruby-300 bg-status-highBg px-4 py-3 text-sm font-medium text-ruby-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-ruby-600" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Summary KPI Row */}
      <div className="mb-6 grid grid-cols-2 gap-[var(--grid-gap)] lg:grid-cols-5">
        <SurfaceCard className="p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-berry-400">
            Average
          </p>
          <p className="numeric-light mt-1.5 text-fluid-stat leading-none text-ruby-600">
            <AnimatedNumber value={stats.average} decimals={1} />
          </p>
          <p className="mt-1 text-xs text-berry-500">mg/dL</p>
        </SurfaceCard>

        <SurfaceCard className="p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-berry-400">
            Highest
          </p>
          <p className="numeric-light mt-1.5 text-fluid-stat leading-none text-berry-900">
            <AnimatedNumber value={stats.highest} />
          </p>
          <p className="mt-1 text-xs text-berry-500">mg/dL</p>
        </SurfaceCard>

        <SurfaceCard className="p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-berry-400">
            Lowest
          </p>
          <p className="numeric-light mt-1.5 text-fluid-stat leading-none text-berry-900">
            <AnimatedNumber value={stats.lowest} />
          </p>
          <p className="mt-1 text-xs text-berry-500">mg/dL</p>
        </SurfaceCard>

        <SurfaceCard className="p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-berry-400">Count</p>
          <p className="numeric-light mt-1.5 text-fluid-stat leading-none text-berry-900">
            <AnimatedNumber value={stats.count} />
          </p>
          <p className="mt-1 text-xs text-berry-500">readings</p>
        </SurfaceCard>

        <SurfaceCard variant="report" className="col-span-2 p-5 lg:col-span-1">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-rosewash-100/80">
            In target
          </p>
          <p className="numeric-light mt-1.5 text-fluid-stat leading-none text-white">
            <AnimatedNumber value={report?.inTargetCount ?? 0} />
          </p>
          <p className="mt-1 text-xs text-rosewash-100/80">
            of {stats.count} logged
          </p>
        </SurfaceCard>
      </div>

      {loading ? (
        <SurfaceCard variant="panel" className="py-16 text-center text-sm text-berry-500">
          Loading report analytics&hellip;
        </SurfaceCard>
      ) : isEmpty ? (
        <SurfaceCard variant="panel" className="py-16 text-center">
          <h2 className="text-lg font-semibold text-berry-900">No readings for this period</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-berry-500">
            Try switching to another period or selecting an earlier date to explore your logged
            readings and trends.
          </p>
        </SurfaceCard>
      ) : (
        <div className="space-y-6">
          {/* Interactive Recharts Grid */}
          <div className="grid grid-cols-1 gap-[var(--grid-gap)] lg:grid-cols-2">
            {/* Line Chart */}
            <SurfaceCard variant="panel" className="p-5 sm:p-6">
              <h2 className="text-base font-semibold text-berry-900">
                {period === 'daily' ? 'Readings through the day' : 'Glucose trend'}
              </h2>
              <p className="mb-4 text-xs text-berry-500">
                {period === 'daily'
                  ? 'Recorded slot values in mg/dL.'
                  : 'Daily average glucose in mg/dL.'}
              </p>
              <div className="h-[260px] w-full">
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
                      contentStyle={tooltipStyle}
                      formatter={(val) => [`${val} mg/dL`, 'Glucose']}
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#C8102E"
                      strokeWidth={3}
                      dot={{ r: 4, fill: '#C8102E', stroke: '#FFFFFF', strokeWidth: 2 }}
                      activeDot={{ r: 6, fill: '#8C0F2A', stroke: '#FFFFFF', strokeWidth: 2 }}
                      isAnimationActive={!prefersReducedMotion}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </SurfaceCard>

            {/* Daily Average Bar Chart */}
            <SurfaceCard variant="panel" className="p-5 sm:p-6">
              <h2 className="text-base font-semibold text-berry-900">Daily average bar chart</h2>
              <p className="mb-4 text-xs text-berry-500">
                Hover or tap any bar to see the daily average and reading count.
              </p>
              <div className="h-[260px] w-full">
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
                      contentStyle={tooltipStyle}
                      formatter={(val, _name, item) => [
                        `${val} mg/dL (${item?.payload?.count || 0} logged)`,
                        'Daily avg',
                      ]}
                    />
                    <Bar
                      dataKey="average"
                      fill="#C8102E"
                      radius={[8, 8, 2, 2]}
                      maxBarSize={36}
                      isAnimationActive={!prefersReducedMotion}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </SurfaceCard>
          </div>

          {/* Average by Time Slot */}
          <SurfaceCard variant="panel" className="p-5 sm:p-6">
            <h2 className="mb-4 text-base font-semibold text-berry-900">Average by time of day</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(report?.bySlot || []).map((slotRow) => {
                const meta = SLOT_MAP[slotRow.slot];
                const Icon = meta?.icon;
                return (
                  <div
                    key={slotRow.slot}
                    className="rounded-2xl border border-white/95 bg-white/65 p-4"
                  >
                    <div className="flex items-center gap-2 text-berry-700">
                      {Icon ? <Icon className="h-4 w-4 text-ruby-600" aria-hidden="true" /> : null}
                      <span className="text-xs font-semibold">{meta?.label || slotRow.slot}</span>
                    </div>
                    <p className="numeric-light mt-2 text-2xl text-berry-900">
                      {slotRow.average !== null ? `${slotRow.average.toFixed(1)}` : '—'}{' '}
                      {slotRow.average !== null ? (
                        <span className="text-xs font-normal text-berry-500">mg/dL</span>
                      ) : null}
                    </p>
                    <p className="mt-1 text-xs text-berry-400">
                      {slotRow.count} {slotRow.count === 1 ? 'reading' : 'readings'}
                    </p>
                  </div>
                );
              })}
            </div>
          </SurfaceCard>

          {/* Daily Report Individual Readings List */}
          {period === 'daily' ? (
            <SurfaceCard variant="panel" className="p-5 sm:p-6">
              <h2 className="mb-4 text-base font-semibold text-berry-900">
                Individual readings for {formatDisplayDate(selectedDate)}
              </h2>
              <ul className="divide-y divide-berry-200/50">
                {(report?.readings || []).map((reading) => {
                  const meta = SLOT_MAP[reading.slot];
                  const Icon = meta?.icon;
                  return (
                    <li
                      key={reading.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-rosewash-100 text-ruby-600">
                          {Icon ? <Icon className="h-4 w-4" aria-hidden="true" /> : null}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-berry-900">{meta?.label}</p>
                          {reading.notes ? (
                            <p className="text-xs text-berry-500">{reading.notes}</p>
                          ) : null}
                        </div>
                      </div>
                      <p className="numeric-light text-2xl text-berry-900">
                        {reading.valueMgDl}{' '}
                        <span className="text-xs font-normal text-berry-500">mg/dL</span>
                      </p>
                    </li>
                  );
                })}
              </ul>
            </SurfaceCard>
          ) : null}
        </div>
      )}
    </DashboardLayout>
  );
}
