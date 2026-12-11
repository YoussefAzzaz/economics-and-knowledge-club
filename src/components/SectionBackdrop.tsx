import { motion, useReducedMotion } from 'framer-motion';

export type SectionBackdropVariant = 'about' | 'goals' | 'activities' | 'faq' | 'join';

interface SectionBackdropProps {
  variant: SectionBackdropVariant;
}

export function SectionBackdrop({ variant }: SectionBackdropProps) {
  const prefersReducedMotion = useReducedMotion();

  if (variant === 'about') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* Faint blueprint dot matrix */}
        <svg className="absolute inset-0 h-full w-full opacity-[0.06]" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="ekc-about-dots" width="32" height="32" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.2" fill="#0C3165" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#ekc-about-dots)" />
        </svg>

        {/* Soft tinted equilibrium glow */}
        <motion.div
          animate={prefersReducedMotion ? undefined : { x: [0, 18, 0], y: [0, -14, 0] }}
          transition={prefersReducedMotion ? undefined : { duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-24 -end-20 h-80 w-80 rounded-full bg-navy-tint/85 blur-3xl"
        />
        <motion.div
          animate={prefersReducedMotion ? undefined : { x: [0, -16, 0], y: [0, 14, 0] }}
          transition={prefersReducedMotion ? undefined : { duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-24 -start-16 h-72 w-72 rounded-full bg-accent/10 blur-3xl"
        />

        {/* Equilibrium rings & thin supply/demand curve */}
        <motion.svg
          viewBox="0 0 1200 600"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          animate={prefersReducedMotion ? undefined : { y: [-8, 8, -8] }}
          transition={prefersReducedMotion ? undefined : { duration: 20, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0 h-full w-full opacity-90"
          preserveAspectRatio="xMidYMid slice"
        >
          <circle cx="1060" cy="140" r="190" stroke="#1E4F8F" strokeOpacity="0.08" strokeWidth="1.25" />
          <circle cx="1060" cy="140" r="250" stroke="#0C3165" strokeOpacity="0.06" strokeDasharray="6 8" strokeWidth="1.25" />
          <path
            d="M-40 480 C 260 440, 440 240, 740 210 C 920 190, 1080 120, 1260 60"
            stroke="#1E4F8F"
            strokeOpacity="0.09"
            strokeWidth="1.5"
          />
          <circle cx="740" cy="210" r="4.5" fill="#F09C41" fillOpacity="0.45" />
        </motion.svg>
      </div>
    );
  }

  if (variant === 'goals') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* Soft floating white luminous orbs over #E8EEF7 */}
        <motion.div
          animate={prefersReducedMotion ? undefined : { x: [0, 24, 0], y: [0, 16, 0] }}
          transition={prefersReducedMotion ? undefined : { duration: 19, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-20 start-10 h-80 w-80 rounded-full bg-white/70 blur-3xl"
        />
        <motion.div
          animate={prefersReducedMotion ? undefined : { x: [0, -20, 0], y: [0, -18, 0] }}
          transition={prefersReducedMotion ? undefined : { duration: 24, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-24 end-12 h-96 w-96 rounded-full bg-white/65 blur-3xl"
        />

        {/* Rising step trajectory & grid axis */}
        <motion.svg
          viewBox="0 0 1200 600"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          animate={prefersReducedMotion ? undefined : { x: [-10, 10, -10] }}
          transition={prefersReducedMotion ? undefined : { duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="xMidYMid slice"
        >
          <polyline
            points="60,510 260,445 430,465 620,330 810,350 1010,200 1160,145"
            stroke="#1E4F8F"
            strokeOpacity="0.11"
            strokeWidth="1.5"
          />
          <circle cx="620" cy="330" r="4" stroke="#F09C41" strokeOpacity="0.55" strokeWidth="1.5" />
          <circle cx="1010" cy="200" r="4" stroke="#0C3165" strokeOpacity="0.22" strokeWidth="1.5" />
          <rect x="960" y="420" width="26" height="80" rx="6" stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="1.5" />
          <rect x="1002" y="388" width="26" height="112" rx="6" stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="1.5" />
          <rect x="1044" y="346" width="26" height="154" rx="6" stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="1.5" />
        </motion.svg>
      </div>
    );
  }

  if (variant === 'activities') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* Soft geometric rounded cards & tint glow */}
        <motion.div
          animate={prefersReducedMotion ? undefined : { x: [0, -22, 0], y: [0, 16, 0] }}
          transition={prefersReducedMotion ? undefined : { duration: 21, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-12 -end-20 h-80 w-80 rounded-full bg-navy-tint/85 blur-3xl"
        />
        <motion.div
          animate={prefersReducedMotion ? undefined : { x: [0, 18, 0], y: [0, -14, 0] }}
          transition={prefersReducedMotion ? undefined : { duration: 17, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-6 -start-16 h-72 w-72 rounded-full bg-accent/10 blur-3xl"
        />

        {/* Subtle network connection nodes */}
        <motion.svg
          viewBox="0 0 1200 600"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          animate={prefersReducedMotion ? undefined : { y: [8, -8, 8] }}
          transition={prefersReducedMotion ? undefined : { duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="xMidYMid slice"
        >
          <path
            d="M140 150 L360 220 L590 120 L860 210 L1080 110"
            stroke="#1E4F8F"
            strokeOpacity="0.1"
            strokeWidth="1.25"
            strokeDasharray="5 7"
          />
          <path
            d="M120 480 L380 410 L650 500 L940 400 L1140 465"
            stroke="#1E4F8F"
            strokeOpacity="0.09"
            strokeWidth="1.25"
          />
          <circle cx="360" cy="220" r="4" fill="#F09C41" fillOpacity="0.4" />
          <circle cx="590" cy="120" r="4" stroke="#0C3165" strokeOpacity="0.18" strokeWidth="1.5" />
          <circle cx="860" cy="210" r="4" fill="#1E4F8F" fillOpacity="0.22" />
          <circle cx="650" cy="500" r="4.5" fill="#F09C41" fillOpacity="0.35" />
        </motion.svg>
      </div>
    );
  }

  if (variant === 'faq') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          animate={prefersReducedMotion ? undefined : { x: [0, 20, 0], y: [0, -16, 0] }}
          transition={prefersReducedMotion ? undefined : { duration: 20, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-10 -start-16 h-80 w-80 rounded-full bg-white/75 blur-3xl"
        />
        <motion.div
          animate={prefersReducedMotion ? undefined : { x: [0, -18, 0], y: [0, 18, 0] }}
          transition={prefersReducedMotion ? undefined : { duration: 23, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-8 -end-16 h-80 w-80 rounded-full bg-white/70 blur-3xl"
        />

        {/* Delicate flowing curves + floating rounded geometric frames */}
        <motion.svg
          viewBox="0 0 1200 600"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          animate={prefersReducedMotion ? undefined : { y: [-7, 7, -7] }}
          transition={prefersReducedMotion ? undefined : { duration: 19, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="xMidYMid slice"
        >
          <path
            d="M-60 190 C 260 110, 520 260, 820 150 C 1020 75, 1140 110, 1280 180"
            stroke="#FFFFFF"
            strokeOpacity="0.85"
            strokeWidth="2"
          />
          <path
            d="M-40 460 C 280 390, 580 520, 920 420 C 1080 375, 1180 400, 1260 440"
            stroke="#1E4F8F"
            strokeOpacity="0.09"
            strokeWidth="1.25"
            strokeDasharray="6 8"
          />
          <rect
            x="84"
            y="110"
            width="64"
            height="64"
            rx="16"
            stroke="#1E4F8F"
            strokeOpacity="0.11"
            strokeWidth="1.5"
          />
          <rect
            x="1040"
            y="380"
            width="76"
            height="76"
            rx="18"
            stroke="#F09C41"
            strokeOpacity="0.3"
            strokeWidth="1.5"
          />
        </motion.svg>
      </div>
    );
  }

  // variant === 'join'
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute start-1/2 top-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-navy-tint/60 blur-3xl" />

      {/* Slowly rotating orbital rings centered behind QR & CTA */}
      <motion.svg
        viewBox="0 0 800 800"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        animate={prefersReducedMotion ? undefined : { rotate: 360 }}
        transition={prefersReducedMotion ? undefined : { duration: 64, repeat: Infinity, ease: 'linear' }}
        className="absolute start-1/2 top-1/2 h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2 sm:h-[780px] sm:w-[780px]"
      >
        <circle cx="400" cy="400" r="240" stroke="#1E4F8F" strokeOpacity="0.09" strokeDasharray="8 10" strokeWidth="1.5" />
        <circle cx="400" cy="400" r="320" stroke="#0C3165" strokeOpacity="0.06" strokeWidth="1.25" />
        <path
          d="M 400 80 A 320 320 0 0 1 626 174"
          stroke="#F09C41"
          strokeOpacity="0.45"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="640" cy="400" r="5" fill="#F09C41" fillOpacity="0.55" />
        <circle cx="160" cy="400" r="4" fill="#1E4F8F" fillOpacity="0.35" />
      </motion.svg>
    </div>
  );
}
