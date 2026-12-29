import { Sunrise, TrendingUp, Utensils } from 'lucide-react';

export function FoodPlateShowcase() {
  return (
    <div className="relative mx-auto flex w-full max-w-[490px] flex-col items-center justify-center py-4 sm:py-8 lg:max-w-[540px]">
      {/* Soft ambient rose halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 rounded-full opacity-75 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(214, 31, 60, 0.2) 0%, rgba(250, 221, 226, 0.48) 52%, rgba(255, 247, 247, 0) 76%)',
        }}
      />

      {/* Frosted glass circular stage */}
      <div className="sweety-showcase-stage relative flex aspect-square w-full max-w-[300px] items-center justify-center rounded-full border border-white/95 bg-gradient-to-b from-white/80 via-rosewash-50/60 to-rosewash-200/45 shadow-glass backdrop-blur-xl sm:max-w-[360px] lg:max-w-[390px]">
        {/* Back arc of transparent glass orbit ring */}
        <svg
          aria-hidden="true"
          viewBox="0 0 360 360"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        >
          <g transform="rotate(-18 180 180)">
            <path
              d="M 24 180 A 156 48 0 0 1 336 180"
              fill="none"
              stroke="rgba(200,16,46,0.22)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>
        </svg>

        {/* Photorealistic floating food plate */}
        <div className="plate-float relative z-10 aspect-square w-[82%] overflow-hidden rounded-full border-4 border-white/90 bg-rosewash-50 shadow-[0_24px_48px_-14px_rgba(140,15,42,0.26)]">
          <img
            src="/images/food-plate.jpg"
            alt="White ceramic plate with a golden croissant, fresh strawberries, raspberries, blueberries, and mint leaves"
            className="h-full w-full scale-[1.16] object-cover object-center"
            loading="eager"
          />
        </div>

        {/* Front arc of transparent glass orbit ring */}
        <svg
          aria-hidden="true"
          viewBox="0 0 360 360"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id="showcaseOrbitFront" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.9)" />
              <stop offset="50%" stopColor="rgba(200,16,46,0.38)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.95)" />
            </linearGradient>
          </defs>
          <g transform="rotate(-18 180 180)">
            <path
              d="M 336 180 A 156 48 0 0 1 24 180"
              fill="none"
              stroke="url(#showcaseOrbitFront)"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <circle cx="298" cy="212" r="6" fill="#C8102E" stroke="#FFFFFF" strokeWidth="2.5" />
          </g>
        </svg>
      </div>

      {/* Clearly labeled floating sample preview cards */}
      <div className="mt-5 grid w-full grid-cols-1 gap-3 sm:mt-0 sm:block">
        <div className="sample-float-a flex items-center gap-3 rounded-2xl border border-white/95 bg-white/95 px-4 py-2.5 shadow-[0_14px_30px_-14px_rgba(51,16,26,0.18)] backdrop-blur-md sm:absolute sm:left-0 sm:top-6 sm:z-30 sm:whitespace-nowrap">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rosewash-100 text-ruby-600">
            <Sunrise className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-[0.08em] text-berry-400">
              Sample &middot; Fasting
            </span>
            <p className="numeric-light text-lg font-medium leading-tight text-berry-900">
              105 <span className="text-xs font-normal text-berry-500">mg/dL</span>
            </p>
          </div>
        </div>

        <div className="sample-float-b flex items-center gap-3 rounded-2xl border border-white/95 bg-white/95 px-4 py-2.5 shadow-[0_14px_30px_-14px_rgba(51,16,26,0.18)] backdrop-blur-md sm:absolute sm:bottom-12 sm:right-0 sm:z-30 sm:whitespace-nowrap">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ruby-600 text-white shadow-sm">
            <Utensils className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-[0.08em] text-berry-400">
              Sample &middot; After lunch
            </span>
            <p className="numeric-light text-lg font-medium leading-tight text-berry-900">
              124 <span className="text-xs font-normal text-berry-500">mg/dL</span>
            </p>
          </div>
        </div>

        <div className="sample-float-c flex items-center gap-2.5 rounded-full border border-white/95 bg-white/95 px-4 py-2 shadow-[0_14px_30px_-14px_rgba(51,16,26,0.18)] backdrop-blur-md sm:absolute sm:bottom-0 sm:left-6 sm:z-30">
          <TrendingUp className="h-4 w-4 shrink-0 text-ruby-600" aria-hidden="true" />
          <div className="flex items-baseline gap-1.5">
            <span className="numeric-light text-base font-semibold text-berry-900">120.3</span>
            <span className="text-[11px] font-medium text-berry-500">sample avg</span>
          </div>
        </div>
      </div>
    </div>
  );
}
