import { READING_SLOTS } from '../../lib/glucose';

const RADIUS = 152;
const CENTER = 180;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = 16;
const SEGMENT_LENGTH = (CIRCUMFERENCE - GAP * 4) / 4;

export function FoodPlateRing({ readingsBySlot, onSelectSlot, disabled = false }) {
  const recordedCount = READING_SLOTS.filter((slot) => Boolean(readingsBySlot[slot.key])).length;

  return (
    <div className="flex flex-col items-center justify-center gap-2.5">
      <div className="relative flex aspect-square w-full max-w-[260px] items-center justify-center sm:max-w-[276px] lg:max-w-[260px] xl:max-w-[272px]">
        {/* Ambient soft rose glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 rounded-full blur-2xl"
          style={{
            background:
              'radial-gradient(circle, rgba(200, 16, 46, 0.16) 0%, rgba(250, 221, 226, 0.46) 56%, transparent 80%)',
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
                strokeWidth="13"
                strokeLinecap="round"
                strokeDasharray={`${SEGMENT_LENGTH} ${CIRCUMFERENCE - SEGMENT_LENGTH}`}
                strokeDashoffset={dashOffset}
                className={`transition-all duration-500 ease-out ${
                  disabled ? 'cursor-default opacity-65' : 'cursor-pointer hover:opacity-85'
                }`}
                onClick={() => (!disabled ? onSelectSlot?.(slot.key) : null)}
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
              d="M 32 180 A 148 44 0 0 1 328 180"
              fill="none"
              stroke="rgba(255, 255, 255, 0.78)"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </g>
        </svg>

        {/* Prominent floating photorealistic food plate */}
        <div className="plate-float relative z-10 aspect-square w-[79%] overflow-hidden rounded-full border-4 border-white/95 bg-rosewash-50 shadow-[0_22px_44px_-12px_rgba(140,15,42,0.3)]">
          <img
            src="/images/food-plate.jpg"
            alt="Minimalist white plate with a flaky croissant, strawberries, raspberries, blueberries, and mint leaves"
            className="h-full w-full scale-[1.22] object-cover object-center"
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
              <stop offset="0%" stopColor="rgba(255,255,255,0.88)" />
              <stop offset="50%" stopColor="rgba(200,16,46,0.34)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.95)" />
            </linearGradient>
          </defs>
          <g className="orbit-sway">
            <path
              d="M 328 180 A 148 44 0 0 1 32 180"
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
        <p className="text-[15px] font-semibold text-berry-900 sm:text-base">
          {recordedCount} of 4 readings recorded
        </p>
        <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
          {READING_SLOTS.map((slot) => {
            const done = Boolean(readingsBySlot[slot.key]);
            return (
              <span
                key={slot.key}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors ${
                  done ? 'bg-ruby-600/10 text-ruby-700' : 'bg-white/65 text-berry-400'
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
