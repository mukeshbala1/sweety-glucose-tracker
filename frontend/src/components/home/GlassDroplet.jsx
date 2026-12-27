import { Sunrise, TrendingUp, Utensils } from 'lucide-react';

export function GlassDropletHero() {
  return (
    <div className="relative mx-auto flex w-full max-w-[490px] flex-col items-center justify-center py-4 sm:py-8 lg:max-w-[540px]">
      {/* Soft ambient rose halo behind droplet */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 rounded-full opacity-75 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(214, 31, 60, 0.24) 0%, rgba(250, 221, 226, 0.45) 50%, rgba(255, 247, 247, 0) 76%)',
        }}
      />

      {/* Glossy stage disc */}
      <div className="relative flex aspect-square w-full max-w-[300px] items-center justify-center rounded-full border border-white/95 bg-gradient-to-b from-white/75 via-rosewash-50/55 to-rosewash-200/45 shadow-glass backdrop-blur-xl sm:max-w-[350px] lg:max-w-[380px]">
        {/* Inner delicate ring */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 rounded-full border border-white/80"
        />

        {/* Back half of elegant tilted orbit ring */}
        <svg
          aria-hidden="true"
          viewBox="0 0 360 360"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id="orbitBackGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.2)" />
              <stop offset="50%" stopColor="rgba(200,16,46,0.24)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.55)" />
            </linearGradient>
          </defs>
          <g transform="rotate(-18 180 180)">
            <path
              d="M 28 180 A 152 46 0 0 1 332 180"
              fill="none"
              stroke="url(#orbitBackGrad)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>
        </svg>

        {/* Main 3D ruby glass blood droplet */}
        <div className="droplet-float relative z-10 w-[62%] max-w-[232px]">
          <svg
            viewBox="0 0 220 270"
            className="h-auto w-full drop-shadow-[0_26px_34px_rgba(140,15,42,0.34)]"
            role="img"
            aria-label="Decorative 3D ruby glass blood droplet illustration"
          >
            <defs>
              <clipPath id="sweetyDropClip">
                <path d="M110 14 C110 14 28 112 28 172 C28 219 64.7 254 110 254 C155.3 254 192 219 192 172 C192 112 110 14 110 14 Z" />
              </clipPath>

              {/* Outer translucent glass shell */}
              <radialGradient id="glassShell" cx="34%" cy="28%" r="74%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
                <stop offset="32%" stopColor="#FCD8DE" stopOpacity="0.62" />
                <stop offset="72%" stopColor="#E66A80" stopOpacity="0.48" />
                <stop offset="100%" stopColor="#8C0F2A" stopOpacity="0.68" />
              </radialGradient>

              {/* Translucent liquid fill gradients */}
              <linearGradient id="liquidDeep" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#D61F3C" stopOpacity="0.94" />
                <stop offset="52%" stopColor="#C8102E" stopOpacity="0.96" />
                <stop offset="100%" stopColor="#720B21" stopOpacity="0.98" />
              </linearGradient>

              <linearGradient id="liquidSurface" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FF7A91" stopOpacity="0.68" />
                <stop offset="60%" stopColor="#D61F3C" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#8C0F2A" stopOpacity="0.94" />
              </linearGradient>

              <linearGradient id="rimHighlight" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
                <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.72" />
              </linearGradient>

              <linearGradient id="specularStreak" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
              </linearGradient>
            </defs>

            {/* Glass backdrop */}
            <path
              d="M110 14 C110 14 28 112 28 172 C28 219 64.7 254 110 254 C155.3 254 192 219 192 172 C192 112 110 14 110 14 Z"
              fill="url(#glassShell)"
            />

            {/* Liquid layers + rising bubbles clipped inside droplet */}
            <g clipPath="url(#sweetyDropClip)">
              {/* Back lighter wave */}
              <g className="droplet-wave-b">
                <path
                  d="M-60 124 Q-30 112 0 124 T60 124 T120 124 T180 124 T240 124 T300 124 T360 124 L360 270 L-60 270 Z"
                  fill="url(#liquidSurface)"
                />
              </g>

              {/* Front richer ruby wave */}
              <g className="droplet-wave-a">
                <path
                  d="M-60 132 Q-30 146 0 132 T60 132 T120 132 T180 132 T240 132 T300 132 T360 132 L360 270 L-60 270 Z"
                  fill="url(#liquidDeep)"
                />
              </g>

              {/* Inner warm bottom glow */}
              <ellipse cx="110" cy="236" rx="56" ry="20" fill="#FF738B" opacity="0.28" />

              {/* Rising translucent bubbles */}
              <circle className="droplet-bubble-1" cx="84" cy="222" r="5.5" fill="rgba(255,247,247,0.55)" />
              <circle className="droplet-bubble-2" cx="132" cy="228" r="4" fill="rgba(255,247,247,0.5)" />
              <circle className="droplet-bubble-3" cx="112" cy="214" r="3" fill="rgba(255,247,247,0.6)" />

              {/* Left glossy crescent highlight */}
              <path
                d="M72 96 C52 130 46 168 58 202 C61 210 72 208 70 198 C61 167 66 134 83 104 C88 95 77 88 72 96 Z"
                fill="url(#specularStreak)"
              />

              {/* Small upper specular dot */}
              <ellipse cx="94" cy="70" rx="5" ry="9" transform="rotate(24 94 70)" fill="rgba(255,255,255,0.72)" />

              {/* Subtle right edge bounce light */}
              <path
                d="M168 148 C176 176 172 206 154 226"
                fill="none"
                stroke="rgba(255,235,240,0.48)"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </g>

            {/* Outer glass rim refraction */}
            <path
              d="M110 14 C110 14 28 112 28 172 C28 219 64.7 254 110 254 C155.3 254 192 219 192 172 C192 112 110 14 110 14 Z"
              fill="none"
              stroke="url(#rimHighlight)"
              strokeWidth="3"
            />
          </svg>
        </div>

        {/* Front half of tilted orbit ring with glowing pearl node */}
        <svg
          aria-hidden="true"
          viewBox="0 0 360 360"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id="orbitFrontGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.88)" />
              <stop offset="50%" stopColor="rgba(200,16,46,0.42)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.94)" />
            </linearGradient>
          </defs>
          <g transform="rotate(-18 180 180)">
            <path
              d="M 332 180 A 152 46 0 0 1 28 180"
              fill="none"
              stroke="url(#orbitFrontGrad)"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <circle cx="294" cy="212" r="6" fill="#C8102E" stroke="#FFFFFF" strokeWidth="2.5" />
          </g>
        </svg>

        {/* Soft shadow beneath droplet */}
        <div
          aria-hidden="true"
          className="droplet-shadow absolute bottom-8 h-4 w-28 rounded-full bg-ruby-800/40 blur-md"
        />
      </div>

      {/* Floating sample preview cards — cleanly positioned on sm+, stacked gracefully on 320px */}
      <div className="mt-5 grid w-full grid-cols-1 gap-3 sm:mt-0 sm:block">
        {/* Sample Card 1: Morning fasting */}
        <div className="sample-float-a sweety-card flex items-center gap-3 px-4 py-2.5 sm:absolute sm:left-0 sm:top-6 sm:z-30 sm:whitespace-nowrap">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rosewash-100 text-ruby-600">
            <Sunrise className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-berry-400">
              Sample &middot; Fasting
            </span>
            <p className="numeric-light text-lg leading-tight text-berry-900">
              105 <span className="text-xs font-normal text-berry-500">mg/dL</span>
            </p>
          </div>
        </div>

        {/* Sample Card 2: After lunch */}
        <div className="sample-float-b sweety-card flex items-center gap-3 px-4 py-2.5 sm:absolute sm:bottom-12 sm:right-0 sm:z-30 sm:whitespace-nowrap">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ruby-600 text-white shadow-sm">
            <Utensils className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-berry-400">
              Sample &middot; After lunch
            </span>
            <p className="numeric-light text-lg leading-tight text-berry-900">
              124 <span className="text-xs font-normal text-berry-500">mg/dL</span>
            </p>
          </div>
        </div>

        {/* Sample Card 3: Monthly average */}
        <div className="sample-float-c sweety-bubble flex items-center gap-2.5 px-4 py-2 sm:absolute sm:bottom-0 sm:left-6 sm:z-30">
          <TrendingUp className="h-4 w-4 shrink-0 text-ruby-600" aria-hidden="true" />
          <div className="flex items-baseline gap-1.5">
            <span className="numeric-light text-base font-medium text-berry-900">120.3</span>
            <span className="text-[11px] font-medium text-berry-500">sample avg</span>
          </div>
        </div>
      </div>
    </div>
  );
}
