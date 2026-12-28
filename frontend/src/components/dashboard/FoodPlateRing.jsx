import { READING_SLOTS } from '../../lib/glucose';

const RADIUS = 152;
const CENTER = 180;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = 16;
const SEGMENT_LENGTH = (CIRCUMFERENCE - GAP * 4) / 4;

export function FoodPlateRing({ readingsBySlot, onSelectSlot }) {
  const recordedCount = READING_SLOTS.filter((slot) => Boolean(readingsBySlot[slot.key])).length;

  return (
    <div className="flex flex-col items-center justify-center gap-5">
      <div className="relative flex aspect-square w-full max-w-[330px] items-center justify-center sm:max-w-[360px]">
        {/* Ambient soft rose glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 rounded-full blur-2xl"
          style={{
            background:
              'radial-gradient(circle, rgba(200, 16, 46, 0.14) 0%, rgba(250, 221, 226, 0.42) 55%, transparent 78%)',
          }}
        />

        {/* Four-segment circular progress indicator */}
        <svg
          viewBox="0 0 360 360"
          className="absolute inset-0 h-full w-full -rotate-90"
          role="img"
          aria-label={`${recordedCount} of 4 daily readings recorded`}
        >
          {READING_SLOTS.map((slot, index) => {
            const isRecorded = Boolean(readingsBySlot[slot.key]);
            const dashOffset = -(index * (SEGMENT_LENGTH + GAP) + GAP / 2);

            return (
              <circle
                key={slot.key}
                cx={CENTER}
                cy={CENTER}
                r={RADIUS}
                fill="none"
                stroke={isRecorded ? '#C8102E' : '#F3CFD6'}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={`${SEGMENT_LENGTH} ${CIRCUMFERENCE - SEGMENT_LENGTH}`}
                strokeDashoffset={dashOffset}
                className="cursor-pointer transition-all duration-500 ease-out hover:opacity-85"
                onClick={() => onSelectSlot?.(slot.key)}
              >
                <title>
                  {slot.label}: {isRecorded ? `${readingsBySlot[slot.key].valueMgDl} mg/dL` : 'Not recorded'}
                </title>
              </circle>
            );
          })}
        </svg>

        {/* Slowly moving transparent glass orbit ring (back) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 360 360"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        >
          <g className="orbit-sway">
            <path
              d="M 40 180 A 140 42 0 0 1 320 180"
              fill="none"
              stroke="rgba(255, 255, 255, 0.72)"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </g>
        </svg>

        {/* Floating photorealistic food plate */}
        <div className="plate-float relative z-10 aspect-square w-[68%] overflow-hidden rounded-full border-4 border-white/95 bg-rosewash-50 shadow-[0_20px_42px_-12px_rgba(140,15,42,0.28)]">
          <img
            src="/images/food-plate.jpg"
            alt="Minimalist white plate with a flaky croissant, strawberries, raspberries, blueberries, and mint leaves"
            className="h-full w-full scale-[1.18] object-cover object-center"
          />
        </div>

        {/* Slowly moving transparent glass orbit ring (front highlight) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 360 360"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id="plateGlassOrbit" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.85)" />
              <stop offset="50%" stopColor="rgba(200,16,46,0.3)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.92)" />
            </linearGradient>
          </defs>
          <g className="orbit-sway">
            <path
              d="M 320 180 A 140 42 0 0 1 40 180"
              fill="none"
              stroke="url(#plateGlassOrbit)"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </div>

      {/* Dynamic reading progress pill */}
      <div className="text-center">
        <p className="text-lg font-semibold text-berry-900">
          {recordedCount} of 4 readings recorded
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          {READING_SLOTS.map((slot) => {
            const done = Boolean(readingsBySlot[slot.key]);
            return (
              <span
                key={slot.key}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                  done
                    ? 'bg-ruby-600/10 text-ruby-700'
                    : 'bg-white/65 text-berry-400'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${done ? 'bg-ruby-600' : 'bg-status-pending'}`}
                  aria-hidden="true"
                />
                {slot.shortLabel}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
