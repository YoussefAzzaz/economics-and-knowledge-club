import { motion, useReducedMotion } from 'framer-motion';

export function HeroBackground() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Dot Grid */}
      <svg className="absolute inset-0 h-full w-full opacity-[0.11]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="ekc-dot-grid" width="36" height="36" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.2" fill="#FFFFFF" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#ekc-dot-grid)" />
      </svg>

      {/* Slow drifting economic line chart & curves */}
      <motion.div
        className="absolute -inset-x-8 inset-y-0"
        animate={
          prefersReducedMotion
            ? undefined
            : {
                x: [-14, 14, -14],
                y: [-8, 10, -8],
              }
        }
        transition={
          prefersReducedMotion
            ? undefined
            : {
                duration: 24,
                repeat: Infinity,
                ease: 'easeInOut',
              }
        }
      >
        <svg
          viewBox="0 0 1440 800"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
        >
          {/* Soft geometric curves */}
          <path
            d="M-80 640 C 260 560, 480 670, 820 470 C 1060 330, 1240 350, 1520 190"
            stroke="#FFFFFF"
            strokeOpacity="0.14"
            strokeWidth="1.5"
          />
          <path
            d="M-60 700 C 310 640, 560 710, 900 540 C 1140 420, 1300 430, 1540 290"
            stroke="#FFFFFF"
            strokeOpacity="0.08"
            strokeWidth="1.25"
            strokeDasharray="6 8"
          />

          {/* Thin rising economic chart line with data nodes */}
          <polyline
            points="110,560 290,495 450,520 650,395 830,420 1050,275 1270,210"
            stroke="#FFFFFF"
            strokeOpacity="0.15"
            strokeWidth="1.5"
          />
          <circle cx="290" cy="495" r="3.5" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.5" />
          <circle cx="650" cy="395" r="3.5" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.5" />
          <circle cx="1050" cy="275" r="4" stroke="#F09C41" strokeOpacity="0.38" strokeWidth="1.5" />
          <circle cx="1270" cy="210" r="3.5" stroke="#FFFFFF" strokeOpacity="0.24" strokeWidth="1.5" />

          {/* Soft concentric economic arc top-start */}
          <circle
            cx="140"
            cy="140"
            r="220"
            stroke="#FFFFFF"
            strokeOpacity="0.07"
            strokeWidth="1.25"
          />
          <circle
            cx="140"
            cy="140"
            r="310"
            stroke="#FFFFFF"
            strokeOpacity="0.05"
            strokeWidth="1.25"
          />
        </svg>
      </motion.div>

      {/* Outlined rising bar columns (bottom corner, very slow vertical drift) */}
      <motion.div
        className="absolute bottom-10 end-8 hidden opacity-[0.14] sm:block lg:end-16"
        animate={
          prefersReducedMotion
            ? undefined
            : {
                y: [0, -12, 0],
              }
        }
        transition={
          prefersReducedMotion
            ? undefined
            : {
                duration: 18,
                repeat: Infinity,
                ease: 'easeInOut',
              }
        }
      >
        <svg width="200" height="160" viewBox="0 0 200 160" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="16" y="96" width="28" height="56" rx="5" stroke="#FFFFFF" strokeWidth="1.5" />
          <rect x="62" y="70" width="28" height="82" rx="5" stroke="#FFFFFF" strokeWidth="1.5" />
          <rect x="108" y="42" width="28" height="110" rx="5" stroke="#FFFFFF" strokeWidth="1.5" />
          <rect x="154" y="14" width="28" height="138" rx="5" stroke="#FFFFFF" strokeWidth="1.5" />
        </svg>
      </motion.div>
    </div>
  );
}
