import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const DURATION_SEC = 5.4;

const POWDER_PARTICLES = [
  { id: 0, dx: -5, r: 2.1, delay: 1.55, dur: 0.72 },
  { id: 1, dx: 2, r: 1.7, delay: 1.66, dur: 0.68 },
  { id: 2, dx: -2, r: 2.4, delay: 1.74, dur: 0.75 },
  { id: 3, dx: 5, r: 1.5, delay: 1.82, dur: 0.66 },
  { id: 4, dx: -7, r: 1.8, delay: 1.92, dur: 0.74 },
  { id: 5, dx: 0, r: 2.2, delay: 2.02, dur: 0.7 },
  { id: 6, dx: 4, r: 1.6, delay: 2.12, dur: 0.68 },
  { id: 7, dx: -4, r: 2.0, delay: 2.22, dur: 0.73 },
  { id: 8, dx: 6, r: 1.4, delay: 2.34, dur: 0.67 },
  { id: 9, dx: -1, r: 2.3, delay: 2.46, dur: 0.72 },
  { id: 10, dx: 3, r: 1.8, delay: 2.58, dur: 0.69 },
  { id: 11, dx: -6, r: 1.5, delay: 2.7, dur: 0.74 },
  { id: 12, dx: 1, r: 2.0, delay: 2.82, dur: 0.7 },
  { id: 13, dx: -3, r: 1.6, delay: 2.95, dur: 0.66 },
  { id: 14, dx: 4, r: 2.1, delay: 3.08, dur: 0.72 },
  { id: 15, dx: -5, r: 1.4, delay: 3.22, dur: 0.68 },
  { id: 16, dx: 2, r: 1.9, delay: 3.36, dur: 0.71 },
  { id: 17, dx: -2, r: 1.5, delay: 3.5, dur: 0.67 },
];

const BUBBLES = [
  { id: 0, cx: 101, r: 2.2, delay: 1.9 },
  { id: 1, cx: 116, r: 2.8, delay: 2.2 },
  { id: 2, cx: 129, r: 1.9, delay: 2.5 },
  { id: 3, cx: 108, r: 1.6, delay: 2.85 },
  { id: 4, cx: 123, r: 2.3, delay: 3.15 },
  { id: 5, cx: 95, r: 1.7, delay: 3.5 },
  { id: 6, cx: 134, r: 2.0, delay: 3.8 },
];

const WATER_LEVEL_BY_COUNT = [160, 152, 144, 136, 129];

export function GlucosePourAnimation({ recordedCount = 0 }) {
  const prefersReducedMotion = useReducedMotion();
  const prevCountRef = useRef(recordedCount);
  const [replayKey, setReplayKey] = useState(0);

  // Replay the cut-and-pour animation whenever a new reading is logged
  useEffect(() => {
    if (recordedCount > prevCountRef.current) {
      setReplayKey((k) => k + 1);
    }
    prevCountRef.current = recordedCount;
  }, [recordedCount]);

  const waterY = WATER_LEVEL_BY_COUNT[Math.min(4, Math.max(0, recordedCount))];

  return (
    <button
      type="button"
      onClick={() => setReplayKey((k) => k + 1)}
      aria-label="Glucose packet pouring into a glass of water. Tap to replay animation."
      title="Tap to replay pour animation"
      className="sweety-pour-stage group relative z-10 flex aspect-square w-[80%] cursor-pointer items-center justify-center overflow-hidden rounded-full border-4 border-white/95 bg-gradient-to-b from-[#FFFFFF] via-[#FFF6F7] to-[#FCECEF] shadow-[0_22px_44px_-12px_rgba(140,15,42,0.26),inset_0_2px_10px_rgba(255,255,255,0.95)] transition-transform duration-200 hover:scale-[1.015] active:scale-[0.985] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ruby-600"
    >
      {/* Subtle inner glass sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full"
        style={{
          background:
            'radial-gradient(circle at 28% 18%, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0) 48%), radial-gradient(circle at 52% 88%, rgba(125,204,230,0.18) 0%, rgba(255,255,255,0) 54%)',
        }}
      />

      <svg
        key={replayKey}
        viewBox="0 0 240 240"
        className="relative h-full w-full scale-[1.04] select-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="swWaterGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#D8F3FB" stopOpacity="0.92" />
            <stop offset="45%" stopColor="#8FD4EA" stopOpacity="0.94" />
            <stop offset="100%" stopColor="#4FA9CC" stopOpacity="0.96" />
          </linearGradient>

          <linearGradient id="swWaterSurface" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
            <stop offset="50%" stopColor="#C4ECF8" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.8" />
          </linearGradient>

          <linearGradient id="swGlassBody" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
            <stop offset="22%" stopColor="#FFFFFF" stopOpacity="0.22" />
            <stop offset="78%" stopColor="#E4F4FA" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.65" />
          </linearGradient>

          <linearGradient id="swSachetRuby" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E12543" />
            <stop offset="55%" stopColor="#C8102E" />
            <stop offset="100%" stopColor="#8C0F2A" />
          </linearGradient>

          <linearGradient id="swSachetPearl" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#FFF5F6" />
            <stop offset="100%" stopColor="#F4DDE2" />
          </linearGradient>

          <linearGradient id="swStreamGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#D6EEF7" stopOpacity="0.96" />
            <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#9BD8EC" stopOpacity="0.4" />
          </linearGradient>

          <radialGradient id="swSplashGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="65%" stopColor="#D7F4FC" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#D7F4FC" stopOpacity="0" />
          </radialGradient>

          <clipPath id="swGlassInnerClip">
            <path d="M 76 113 L 84 189 Q 86 200 116 200 Q 146 200 148 189 L 156 113 Z" />
          </clipPath>
        </defs>

        {/* Grounded glass shadow */}
        <ellipse cx="116" cy="206" rx="43" ry="8" fill="rgba(140, 15, 42, 0.14)" />
        <ellipse cx="116" cy="205" rx="31" ry="4.5" fill="rgba(79, 169, 204, 0.24)" />

        {/* Back rim of glass */}
        <ellipse
          cx="116"
          cy="112"
          rx="41"
          ry="7"
          fill="rgba(255,255,255,0.45)"
          stroke="rgba(255,255,255,0.95)"
          strokeWidth="1.6"
        />

        {/* Water inside glass (clipped to tumbler shape) */}
        <g clipPath="url(#swGlassInnerClip)">
          {/* Dynamic water volume */}
          <motion.g
            animate={{ y: waterY - 129 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Base water body */}
            <path
              d="M 60 129 Q 88 123 116 129 T 172 129 L 172 212 L 60 212 Z"
              fill="url(#swWaterGrad)"
            />

            {/* Gentle moving rear wave */}
            <motion.path
              d="M 52 129 Q 84 134 116 129 T 180 129 L 180 212 L 52 212 Z"
              fill="rgba(255,255,255,0.22)"
              animate={
                prefersReducedMotion
                  ? undefined
                  : { x: [0, 14, 0, -10, 0] }
              }
              transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
            />

            {/* Shimmer cloud dissolving where powder lands */}
            <motion.ellipse
              cx="114"
              cy="142"
              rx="22"
              ry="14"
              fill="url(#swSplashGlow)"
              initial={{ opacity: prefersReducedMotion ? 0.6 : 0, scale: 0.6 }}
              animate={
                prefersReducedMotion
                  ? { opacity: 0.55, scale: 1 }
                  : {
                      opacity: [0, 0, 0.9, 0.65, 0.25, 0],
                      scale: [0.5, 0.5, 1.05, 1.25, 1.35, 0.9],
                    }
              }
              transition={{
                duration: DURATION_SEC,
                times: [0, 0.3, 0.42, 0.62, 0.82, 1],
                repeat: prefersReducedMotion ? 0 : Infinity,
                ease: 'easeOut',
              }}
            />

            {/* Water top ellipse highlight */}
            <ellipse cx="116" cy="129" rx="40" ry="5.5" fill="url(#swWaterSurface)" />

            {/* Expanding concentric ripples on surface */}
            {[0, 0.36, 0.72].map((offset) => (
              <motion.ellipse
                key={offset}
                cx="114"
                cy="129"
                rx="6"
                ry="1.8"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.6"
                initial={{ opacity: 0 }}
                animate={
                  prefersReducedMotion
                    ? { opacity: 0.45, scaleX: 2.2, scaleY: 1.4 }
                    : {
                        opacity: [0, 0, 0.85, 0, 0],
                        scaleX: [0.6, 0.6, 1.2, 4.4, 4.4],
                        scaleY: [0.6, 0.6, 1.1, 2.3, 2.3],
                      }
                }
                transition={{
                  duration: DURATION_SEC,
                  times: [0, 0.28 + offset * 0.14, 0.34 + offset * 0.14, 0.52 + offset * 0.14, 1],
                  repeat: prefersReducedMotion ? 0 : Infinity,
                  ease: 'easeOut',
                }}
              />
            ))}

            {/* Rising micro-bubbles */}
            {BUBBLES.map((b) => (
              <motion.circle
                key={b.id}
                cx={b.cx}
                cy={190}
                r={b.r}
                fill="#FFFFFF"
                fillOpacity="0.78"
                initial={{ opacity: prefersReducedMotion ? 0.55 : 0, cy: 168 }}
                animate={
                  prefersReducedMotion
                    ? { opacity: 0.55, cy: 152 + (b.id % 3) * 8 }
                    : {
                        opacity: [0, 0.85, 0.85, 0],
                        cy: [188, 166, 142, 130],
                      }
                }
                transition={{
                  duration: 1.6,
                  delay: prefersReducedMotion ? 0 : b.delay,
                  repeat: prefersReducedMotion ? 0 : Infinity,
                  repeatDelay: DURATION_SEC - 1.6,
                  ease: 'easeOut',
                }}
              />
            ))}
          </motion.g>
        </g>

        {/* Glass tumbler outer wall & specular highlights */}
        <path
          d="M 73 111 L 82 191 Q 84 204 116 204 Q 148 204 150 191 L 159 111 Z"
          fill="url(#swGlassBody)"
          stroke="rgba(255,255,255,0.95)"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        {/* Thick glass bottom rim refraction */}
        <path
          d="M 85 190 Q 116 201 147 190"
          fill="none"
          stroke="rgba(255,255,255,0.9)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Left glossy reflection streak */}
        <path
          d="M 82 120 L 89 185"
          stroke="rgba(255,255,255,0.88)"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M 90 124 L 94 166"
          stroke="rgba(255,255,255,0.52)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Right subtle rim highlight */}
        <path
          d="M 149 122 L 143 184"
          stroke="rgba(255,255,255,0.6)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Front lip rim */}
        <path
          d="M 73 111 Q 116 121 159 111"
          fill="none"
          stroke="rgba(255,255,255,0.98)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Delicate cascading powder stream connected directly to open sachet spout */}
        <motion.path
          d="M 118 68 Q 116 102 115 139"
          stroke="rgba(143, 212, 234, 0.55)"
          strokeWidth="8.5"
          strokeLinecap="round"
          fill="none"
          initial={{ opacity: prefersReducedMotion ? 0.65 : 0, pathLength: prefersReducedMotion ? 1 : 0 }}
          animate={
            prefersReducedMotion
              ? { opacity: 0.55, pathLength: 1 }
              : {
                  opacity: [0, 0, 0.72, 0.68, 0.2, 0],
                  pathLength: [0, 0, 1, 1, 1, 1],
                }
          }
          transition={{
            duration: DURATION_SEC,
            times: [0, 0.28, 0.35, 0.65, 0.76, 1],
            repeat: prefersReducedMotion ? 0 : Infinity,
            ease: 'easeInOut',
          }}
        />
        <motion.path
          d="M 118 68 Q 116 102 115 139"
          stroke="url(#swStreamGrad)"
          strokeWidth="4.6"
          strokeLinecap="round"
          fill="none"
          initial={{ opacity: prefersReducedMotion ? 0.92 : 0, pathLength: prefersReducedMotion ? 1 : 0 }}
          animate={
            prefersReducedMotion
              ? { opacity: 0.9, pathLength: 1 }
              : {
                  opacity: [0, 0, 0.98, 0.95, 0.32, 0],
                  pathLength: [0, 0, 1, 1, 1, 1],
                  strokeWidth: [2, 2, 5.2, 4.4, 1.8, 0],
                }
          }
          transition={{
            duration: DURATION_SEC,
            times: [0, 0.28, 0.35, 0.65, 0.76, 1],
            repeat: prefersReducedMotion ? 0 : Infinity,
            ease: 'easeInOut',
          }}
        />

        {/* Sparkling powder granules pouring from spout into glass */}
        {POWDER_PARTICLES.map((p) => (
          <motion.circle
            key={p.id}
            cx={118 + p.dx * 0.45}
            cy={70}
            r={p.r}
            fill="#FFFFFF"
            stroke="#8FD4EA"
            strokeWidth="0.6"
            initial={{ opacity: prefersReducedMotion ? 0.92 : 0 }}
            animate={
              prefersReducedMotion
                ? {
                    opacity: 0.9,
                    cx: 117 + p.dx * 0.85,
                    cy: 78 + (p.id % 6) * 10,
                  }
                : {
                    opacity: [0, 1, 0.95, 0],
                    cx: [118 + p.dx * 0.2, 116 + p.dx * 0.65, 115 + p.dx * 1.1],
                    cy: [68, 104, waterY + 3],
                  }
            }
            transition={{
              duration: p.dur,
              delay: prefersReducedMotion ? 0 : p.delay,
              repeat: prefersReducedMotion ? 0 : Infinity,
              repeatDelay: DURATION_SEC - p.dur,
              ease: 'easeIn',
            }}
          />
        ))}

        {/* ORS / GLUCOSE Sachet Packet (animated tilt & cut) */}
        <motion.g
          style={{ transformOrigin: '154px 66px' }}
          initial={{
            x: 0,
            y: prefersReducedMotion ? 0 : -4,
            rotate: prefersReducedMotion ? -38 : -8,
          }}
          animate={
            prefersReducedMotion
              ? { x: 0, y: 0, rotate: -38 }
              : {
                  x: [0, 0, -6, -12, -12, -2, 0],
                  y: [-4, 0, 2, 6, 6, 1, -4],
                  rotate: [-8, -8, -14, -44, -44, -12, -8],
                }
          }
          transition={{
            duration: DURATION_SEC,
            times: [0, 0.14, 0.26, 0.34, 0.68, 0.84, 1],
            repeat: prefersReducedMotion ? 0 : Infinity,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {/* Soft packet shadow */}
          <rect
            x="130"
            y="36"
            width="52"
            height="68"
            rx="6"
            fill="rgba(140, 15, 42, 0.16)"
            transform="translate(2, 4)"
          />

          {/* Main pearl-white sachet body (with cut-open corner notch at top-left) */}
          <path
            d="M 142 32 L 180 32 Q 184 32 184 36 L 184 96 Q 184 100 180 100 L 134 100 Q 130 100 130 96 L 130 46 Z"
            fill="url(#swSachetPearl)"
            stroke="rgba(229,198,205,0.9)"
            strokeWidth="1.2"
          />

          {/* Top & bottom crimped seals */}
          <path
            d="M 143 32 L 180 32 Q 184 32 184 36 L 184 38 L 140 38 Z"
            fill="#F4E3E6"
          />
          <rect x="130" y="94" width="54" height="6" rx="2" fill="#F0D8DD" />

          {/* Sweety ruby band across packet */}
          <rect x="130" y="54" width="54" height="24" fill="url(#swSachetRuby)" />

          {/* Subtle glossy reflection strip */}
          <path
            d="M 135 44 L 144 40 L 144 92 L 135 92 Z"
            fill="rgba(255,255,255,0.42)"
          />

          {/* Clean unbranded typography */}
          <text
            x="157"
            y="67"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="8.5"
            fontWeight="700"
            letterSpacing="0.9"
            style={{ fontFamily: 'Manrope Variable, Manrope, system-ui, sans-serif' }}
          >
            GLUCOSE
          </text>
          <text
            x="157"
            y="74.5"
            textAnchor="middle"
            fill="rgba(255,232,236,0.92)"
            fontSize="5.2"
            fontWeight="600"
            letterSpacing="1.2"
            style={{ fontFamily: 'Manrope Variable, Manrope, system-ui, sans-serif' }}
          >
            ORS MIX
          </text>

          {/* Subtle cross-mark / wellness dot */}
          <circle cx="157" cy="46.5" r="2.6" fill="#C8102E" fillOpacity="0.88" />
          <line x1="143" y1="86" x2="171" y2="86" stroke="#E5C6CD" strokeWidth="1.6" strokeLinecap="round" />

          {/* Dashed cut guideline flashing right before tear */}
          <motion.line
            x1="128"
            y1="47"
            x2="144"
            y2="31"
            stroke="#C8102E"
            strokeWidth="1.6"
            strokeDasharray="2.5 2.5"
            strokeLinecap="round"
            animate={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: [0, 0.95, 1, 0, 0] }
            }
            transition={{
              duration: DURATION_SEC,
              times: [0, 0.14, 0.21, 0.25, 1],
              repeat: prefersReducedMotion ? 0 : Infinity,
            }}
          />

          {/* Tiny snip spark flash right as the corner cuts open */}
          <motion.circle
            cx="136"
            cy="39"
            r="5"
            fill="#FFFFFF"
            stroke="#C8102E"
            strokeWidth="1.4"
            initial={{ opacity: 0, scale: 0 }}
            animate={
              prefersReducedMotion
                ? { opacity: 0, scale: 0 }
                : {
                    opacity: [0, 0, 1, 0, 0],
                    scale: [0.3, 0.3, 1.3, 2, 0],
                  }
            }
            transition={{
              duration: DURATION_SEC,
              times: [0, 0.18, 0.21, 0.27, 1],
              repeat: prefersReducedMotion ? 0 : Infinity,
            }}
          />

          {/* Torn-off top-left corner piece flying cleanly away */}
          <motion.path
            d="M 130 46 L 130 36 Q 130 32 134 32 L 142 32 Z"
            fill="#F9ECEF"
            stroke="#E5C6CD"
            strokeWidth="1.1"
            style={{ transformOrigin: '134px 36px' }}
            initial={{ opacity: prefersReducedMotion ? 0 : 1, x: 0, y: 0, rotate: 0 }}
            animate={
              prefersReducedMotion
                ? { opacity: 0, x: -16, y: -14, rotate: -48 }
                : {
                    opacity: [1, 1, 1, 0, 0, 0, 1],
                    x: [0, 0, -14, -28, -28, 0, 0],
                    y: [0, 0, -12, -22, -22, 0, 0],
                    rotate: [0, 0, -34, -75, -75, 0, 0],
                  }
            }
            transition={{
              duration: DURATION_SEC,
              times: [0, 0.19, 0.28, 0.4, 0.85, 0.92, 1],
              repeat: prefersReducedMotion ? 0 : Infinity,
              ease: 'easeOut',
            }}
          />
        </motion.g>
      </svg>
    </button>
  );
}
