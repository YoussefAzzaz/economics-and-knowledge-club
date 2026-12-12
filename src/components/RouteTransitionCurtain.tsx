import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { SITE_CONFIG } from '../config';
import { BrandLogo } from './BrandLogo';

export type CurtainPhase = 'idle' | 'entering' | 'holding' | 'exiting';

interface RouteTransitionCurtainProps {
  phase: CurtainPhase;
  onEntered: () => void;
  onExited: () => void;
}

const CURTAIN_EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];

export function RouteTransitionCurtain({
  phase,
  onEntered,
  onExited,
}: RouteTransitionCurtainProps) {
  const { t, i18n } = useTranslation();
  const isRtl = (i18n.resolvedLanguage || 'ar') === 'ar';

  if (phase === 'idle' || typeof document === 'undefined') {
    return null;
  }

  const targetY = phase === 'exiting' ? '-100%' : '0%';
  const logoVisible = phase === 'entering' || phase === 'holding';

  return createPortal(
    <motion.div
      aria-hidden="true"
      data-curtain-phase={phase}
      initial={{ y: '100%' }}
      animate={{ y: targetY }}
      transition={{ duration: 0.32, ease: CURTAIN_EASE }}
      onAnimationComplete={() => {
        if (phase === 'entering') {
          onEntered();
        } else if (phase === 'exiting') {
          onExited();
        }
      }}
      style={{ willChange: 'transform' }}
      className="fixed inset-0 z-[120] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-navy via-navy to-navy-light text-white"
    >
      {/* Crisp orange leading-edge accents along top & bottom edges */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-accent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-accent/80" />

      {/* Subtle architectural radial glow behind the club shield */}
      <div
        className="pointer-events-none absolute h-[380px] w-[380px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(255,255,255,0.12) 0%, rgba(30,79,143,0.18) 45%, rgba(12,49,101,0) 72%)',
        }}
      />

      {/* Centered Club Shield & Wordmark */}
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 10 }}
        animate={
          logoVisible
            ? { opacity: 1, scale: 1, y: 0 }
            : { opacity: 0, scale: 0.96, y: -12 }
        }
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex flex-col items-center px-6 text-center"
      >
        <BrandLogo alt={t('meta.logoAlt')} size="lg" surface="onDark" priority />
        <p className="mt-5 text-lg font-bold tracking-tight text-white sm:text-xl">
          {t('nav.brandName')}
        </p>
        {isRtl ? (
          <p className="mt-1 text-xs font-medium tracking-wide text-white/75 sm:text-sm">
            {SITE_CONFIG.clubNameLatin}
          </p>
        ) : null}
        <div className="mt-4 h-1 w-10 rounded-full bg-accent" />
      </motion.div>
    </motion.div>,
    document.body
  );
}
