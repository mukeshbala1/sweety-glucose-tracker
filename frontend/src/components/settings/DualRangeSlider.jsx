import { useMemo } from 'react';

const DEFAULT_SCALE_MIN = 60;
const DEFAULT_SCALE_MAX = 220;
const MIN_GAP = 5;

function clamp(val, lo, hi) {
  return Math.min(hi, Math.max(lo, val));
}

export function DualRangeSlider({
  label,
  minValue,
  maxValue,
  onMinChange,
  onMaxChange,
  absMin = 40,
  absMax = 400,
  minLabel,
  maxLabel,
}) {
  const { scaleMin, scaleMax } = useMemo(() => {
    const safeLo = Number.isFinite(minValue) ? minValue : DEFAULT_SCALE_MIN;
    const safeHi = Number.isFinite(maxValue) ? maxValue : DEFAULT_SCALE_MAX;
    const computedMin = Math.min(DEFAULT_SCALE_MIN, Math.max(absMin, Math.floor(safeLo / 10) * 10));
    const computedMax = Math.max(DEFAULT_SCALE_MAX, Math.min(absMax, Math.ceil(safeHi / 10) * 10));
    return { scaleMin: computedMin, scaleMax: computedMax };
  }, [minValue, maxValue, absMin, absMax]);

  const span = Math.max(1, scaleMax - scaleMin);
  const clampedMin = clamp(Number.isFinite(minValue) ? minValue : DEFAULT_SCALE_MIN, scaleMin, scaleMax);
  const clampedMax = clamp(Number.isFinite(maxValue) ? maxValue : DEFAULT_SCALE_MAX, scaleMin, scaleMax);

  const minPercent = ((clampedMin - scaleMin) / span) * 100;
  const maxPercent = ((clampedMax - scaleMin) / span) * 100;
  const fillLeft = Math.min(minPercent, maxPercent);
  const fillWidth = Math.max(0, maxPercent - minPercent);

  // Prevent floating pills from colliding when handles are dragged close together
  const bubblesClose = maxPercent - minPercent < 22;
  const minBubbleStyle = bubblesClose
    ? { left: `${clamp(minPercent, 10, 72)}%`, transform: 'translateX(-65%)' }
    : { left: `${clamp(minPercent, 9, 91)}%`, transform: 'translateX(-50%)' };
  const maxBubbleStyle = bubblesClose
    ? { left: `${clamp(maxPercent, 28, 90)}%`, transform: 'translateX(-35%)' }
    : { left: `${clamp(maxPercent, 9, 91)}%`, transform: 'translateX(-50%)' };

  const handleMinSlide = (event) => {
    const next = Number.parseInt(event.target.value, 10);
    const maxAllowed = Math.min(200, (Number.isFinite(maxValue) ? maxValue : scaleMax) - MIN_GAP);
    onMinChange(Math.min(next, Math.max(absMin, maxAllowed)));
  };

  const handleMaxSlide = (event) => {
    const next = Number.parseInt(event.target.value, 10);
    const minAllowed = Math.max(60, (Number.isFinite(minValue) ? minValue : scaleMin) + MIN_GAP);
    onMaxChange(Math.max(next, Math.min(absMax, minAllowed)));
  };

  return (
    <div className="space-y-1.5 pt-8 pb-1" role="group" aria-label={label}>
      <div className="relative flex h-11 items-center">
        {/* Floating numerical pill indicators */}
        <span
          style={minBubbleStyle}
          className="pointer-events-none absolute -top-7 whitespace-nowrap rounded-full border border-rosewash-200/80 bg-rosewash-50 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-berry-900 shadow-[0_4px_12px_-6px_rgba(140,15,42,0.25)] transition-[left] duration-75"
        >
          {Number.isFinite(minValue) ? minValue : '—'} mg/dL
        </span>
        <span
          style={maxBubbleStyle}
          className="pointer-events-none absolute -top-7 whitespace-nowrap rounded-full border border-rosewash-200/80 bg-rosewash-50 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-berry-900 shadow-[0_4px_12px_-6px_rgba(140,15,42,0.25)] transition-[left] duration-75"
        >
          {Number.isFinite(maxValue) ? maxValue : '—'} mg/dL
        </span>

        {/* Track */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 h-2 rounded-full bg-rosewash-100"
        />
        {/* Active range segment */}
        <div
          aria-hidden="true"
          style={{ left: `${fillLeft}%`, width: `${fillWidth}%` }}
          className="pointer-events-none absolute h-2 rounded-full bg-sweety-ruby shadow-[0_2px_8px_-2px_rgba(200,16,46,0.45)] transition-[left,width] duration-75"
        />

        {/* Accessible dual native range inputs */}
        <input
          type="range"
          min={scaleMin}
          max={scaleMax}
          step={1}
          value={clampedMin}
          onChange={handleMinSlide}
          aria-label={minLabel}
          className="sweety-range-input absolute inset-x-0 z-20 m-0 h-11 w-full"
        />
        <input
          type="range"
          min={scaleMin}
          max={scaleMax}
          step={1}
          value={clampedMax}
          onChange={handleMaxSlide}
          aria-label={maxLabel}
          className="sweety-range-input absolute inset-x-0 z-30 m-0 h-11 w-full"
        />
      </div>

      <div className="flex items-center justify-between text-[11px] font-medium tabular-nums text-berry-400">
        <span>{scaleMin} mg/dL</span>
        <span>{scaleMax} mg/dL</span>
      </div>
    </div>
  );
}
