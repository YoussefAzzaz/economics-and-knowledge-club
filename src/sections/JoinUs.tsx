import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpLeft, ArrowUpRight, Maximize2 } from 'lucide-react';
import { SITE_CONFIG, toAppUrl } from '../config';
import { QrCodeCard } from '../components/QrCodeCard';
import { Reveal } from '../components/Reveal';
import { SectionBackdrop } from '../components/SectionBackdrop';

interface JoinUsProps {
  sectionRef: RefObject<HTMLElement>;
  onNavigateRegister: () => void;
}

type OverlayPhase = 'closed' | 'open' | 'closing';

type PresentationTransform = {
  x: number;
  y: number;
  scale: number;
};

function computePresentationTransform(
  vw: number,
  vh: number,
  rect: DOMRect
): PresentationTransform {
  if (rect.width <= 0 || rect.height <= 0) {
    return { x: 0, y: 0, scale: 1 };
  }

  // Scale the existing card cleanly so it reaches ~70% of the screen while centering it
  const maxScaleByHeight = (vh * 0.7) / rect.height;
  const maxScaleByWidth = (vw * 0.72) / rect.width;
  const scale = Math.min(maxScaleByHeight, maxScaleByWidth);

  const cardCenterX = rect.left + rect.width / 2;
  const cardCenterY = rect.top + rect.height / 2;

  return {
    x: vw / 2 - cardCenterX,
    y: vh / 2 - cardCenterY,
    scale,
  };
}

export function JoinUs({ sectionRef, onNavigateRegister }: JoinUsProps) {
  const { t, i18n } = useTranslation();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const isRtl = (i18n.resolvedLanguage || 'ar') === 'ar';
  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;

  // Un-transformed layout slot preserves exact resting coordinates during scale animation
  const slotRef = useRef<HTMLDivElement>(null);

  const [overlayPhase, setOverlayPhase] = useState<OverlayPhase>('closed');
  const [transform, setTransform] = useState<PresentationTransform>({ x: 0, y: 0, scale: 1 });

  const isPresenting = overlayPhase === 'open';
  const isOverlayActive = overlayPhase !== 'closed';

  const startPresentation = () => {
    const slotEl = slotRef.current;
    if (!slotEl || overlayPhase !== 'closed') return;

    const rect = slotEl.getBoundingClientRect();
    setTransform(computePresentationTransform(window.innerWidth, window.innerHeight, rect));
    setOverlayPhase('open');
  };

  const closePresentation = useCallback(() => {
    setOverlayPhase((prev) => (prev === 'open' ? 'closing' : prev));
  }, []);

  // Lock background scroll (with scrollbar compensation), handle Escape, and adapt on resize
  useEffect(() => {
    if (!isOverlayActive) return;

    const htmlEl = document.documentElement;
    const prevOverflow = htmlEl.style.overflow;
    const prevPaddingRight = htmlEl.style.paddingRight;
    const scrollbarWidth = window.innerWidth - htmlEl.clientWidth;

    htmlEl.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      htmlEl.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closePresentation();
      }
    };

    const mq = window.matchMedia('(min-width: 1024px)');
    const handleResize = () => {
      if (!mq.matches) {
        setOverlayPhase('closed');
        setTransform({ x: 0, y: 0, scale: 1 });
        return;
      }

      if (overlayPhase === 'open' && slotRef.current) {
        const rect = slotRef.current.getBoundingClientRect();
        setTransform(computePresentationTransform(window.innerWidth, window.innerHeight, rect));
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    mq.addEventListener('change', handleResize);

    return () => {
      htmlEl.style.overflow = prevOverflow;
      htmlEl.style.paddingRight = prevPaddingRight;
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
      mq.removeEventListener('change', handleResize);
    };
  }, [isOverlayActive, overlayPhase, closePresentation]);

  const animDuration = prefersReducedMotion ? 0.01 : 0.36;

  return (
    <section
      id="join"
      ref={sectionRef}
      className={`relative scroll-mt-24 bg-white py-14 sm:py-28 ${
        isOverlayActive ? 'z-[52]' : 'overflow-hidden'
      }`}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <SectionBackdrop variant="join" />
      </div>

      {/* Full-screen blurred backdrop directly inside #join (sits behind z-30 card, above Navbar z-50) */}
      <AnimatePresence>
        {isPresenting ? (
          <motion.div
            key="qr-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.28, ease: 'easeOut' }}
            onClick={closePresentation}
            aria-hidden="true"
            className="fixed inset-0 z-20 hidden cursor-pointer bg-navy/60 backdrop-blur-md lg:block"
          >
            <p className="pointer-events-none fixed inset-x-0 bottom-6 text-center text-sm font-medium text-white/85">
              {t('join.presentQrCloseHint')}
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Omit z-index on container so only the existing QR card elevates above the z-20 backdrop */}
      <div className="relative mx-auto max-w-content px-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-[680px] flex-col items-center text-center">
          <Reveal direction="left" className="relative z-10 flex flex-col items-center">
            <h2 className="text-balance text-2xl font-bold tracking-tight text-navy sm:text-4xl">
              {t('join.title')}
            </h2>
            <div className="mt-4 h-1 w-12 rounded-full bg-accent" aria-hidden="true" />
          </Reveal>

          <Reveal direction="right" delay={0.06} className="relative z-10">
            <p className="mt-5 max-w-[58ch] text-pretty text-base text-body sm:text-lg">
              {t('join.subtitle')}
            </p>
          </Reveal>

          <div className="relative mt-8 flex items-center justify-center sm:mt-10">
            {/* Orbital animated circle dead-center behind the QR widget */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center"
            >
              <div
                style={{
                  background:
                    'radial-gradient(circle, rgba(232,238,247,0.95) 0%, rgba(232,238,247,0) 70%)',
                }}
                className="h-[440px] w-[440px] shrink-0 rounded-full sm:h-[540px] sm:w-[540px]"
              />
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center"
            >
              <svg
                viewBox="0 0 800 800"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="ekc-animate-spin h-[460px] w-[460px] shrink-0 sm:h-[640px] sm:w-[640px]"
              >
                <circle
                  cx="400"
                  cy="400"
                  r="240"
                  stroke="#1E4F8F"
                  strokeOpacity="0.11"
                  strokeDasharray="8 10"
                  strokeWidth="1.5"
                />
                <circle
                  cx="400"
                  cy="400"
                  r="320"
                  stroke="#0C3165"
                  strokeOpacity="0.07"
                  strokeWidth="1.25"
                />
                <path
                  d="M 400 80 A 320 320 0 0 1 626 174"
                  stroke="#F09C41"
                  strokeOpacity="0.5"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <circle cx="640" cy="400" r="5" fill="#F09C41" fillOpacity="0.6" />
                <circle cx="160" cy="400" r="4" fill="#1E4F8F" fillOpacity="0.35" />
              </svg>
            </div>

            {/* Single persistent QR card: elevates above z-20 backdrop and scales smoothly to 70% */}
            <Reveal direction="left" delay={0.08} className={`relative ${isOverlayActive ? 'z-30' : 'z-10'}`}>
              <div ref={slotRef}>
                <motion.div
                  animate={isPresenting ? transform : { x: 0, y: 0, scale: 1 }}
                  transition={{ duration: animDuration, ease: [0.22, 1, 0.36, 1] }}
                  onAnimationComplete={() => {
                    if (overlayPhase === 'closing') {
                      setOverlayPhase('closed');
                      setTransform({ x: 0, y: 0, scale: 1 });
                    }
                  }}
                >
                  <QrCodeCard
                    caption={t('join.qrCaption')}
                    ariaLabel={t('join.qrAriaLabel')}
                    onNavigateRegister={onNavigateRegister}
                    isPresented={isPresenting}
                  />
                </motion.div>
              </div>
            </Reveal>
          </div>

          <Reveal direction="right" delay={0.08} className="relative z-10">
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5 sm:mt-9">
              <a
                href={toAppUrl(SITE_CONFIG.routes.register)}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateRegister();
                }}
                className="inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-2xl bg-accent px-10 py-4 text-base font-bold text-navy shadow-[0_8px_26px_rgba(240,156,65,0.32)] transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-accent/90 hover:shadow-[0_12px_34px_rgba(240,156,65,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:text-lg"
              >
                <span>{t('join.ctaButton')}</span>
                <ArrowIcon className="h-5 w-5 shrink-0" strokeWidth={2.25} aria-hidden="true" />
              </a>

              {/* PC-only button: scales the existing QR widget smoothly to 70% of the screen */}
              <button
                type="button"
                onClick={startPresentation}
                aria-pressed={isPresenting}
                className="hidden min-h-[54px] items-center justify-center gap-2.5 rounded-2xl bg-navy px-7 py-4 text-base font-bold text-white shadow-[0_8px_24px_rgba(12,49,101,0.22)] transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-navy-light hover:shadow-[0_12px_30px_rgba(12,49,101,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 lg:inline-flex"
              >
                <Maximize2 className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>{t('join.presentQrButton')}</span>
              </button>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
