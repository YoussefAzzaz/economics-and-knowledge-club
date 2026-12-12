import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpLeft, ArrowUpRight, Maximize2 } from 'lucide-react';
import { SITE_CONFIG } from '../config';
import { JoinQrGraphic, QrCodeCard } from '../components/QrCodeCard';
import { Reveal } from '../components/Reveal';
import { SectionBackdrop } from '../components/SectionBackdrop';

interface JoinUsProps {
  sectionRef: RefObject<HTMLElement>;
  onNavigateRegister: () => void;
}

type CardRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

type OverlayPhase = 'closed' | 'opening' | 'open' | 'closing';

function computePresentedRect(vw: number, vh: number, sourceRect: CardRect): CardRect {
  // Grow to ~70% of the screen while keeping the card proportions balanced
  const targetHeight = Math.round(Math.min(vh * 0.7, vw * 0.72));
  const aspectRatio = sourceRect.height > 0 ? sourceRect.width / sourceRect.height : 0.88;
  const targetWidth = Math.round(Math.min(vw * 0.7, targetHeight * aspectRatio));
  const finalWidth = Math.max(targetWidth, Math.round(targetHeight * 0.86));

  return {
    left: Math.round((vw - finalWidth) / 2),
    top: Math.round((vh - targetHeight) / 2),
    width: finalWidth,
    height: targetHeight,
  };
}

export function JoinUs({ sectionRef, onNavigateRegister }: JoinUsProps) {
  const { t, i18n } = useTranslation();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const isRtl = (i18n.resolvedLanguage || 'ar') === 'ar';
  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;

  const inlineCardRef = useRef<HTMLDivElement>(null);
  const portalQrHostRef = useRef<HTMLDivElement>(null);
  const clonedSvgRef = useRef<SVGElement | null>(null);

  const [overlayPhase, setOverlayPhase] = useState<OverlayPhase>('closed');
  const [fromRect, setFromRect] = useState<CardRect | null>(null);
  const [toRect, setToRect] = useState<CardRect | null>(null);

  const isOverlayMounted = overlayPhase !== 'closed';
  const isExpanded = overlayPhase === 'opening' || overlayPhase === 'open';

  const startPresentation = () => {
    const inlineHost = inlineCardRef.current;
    if (!inlineHost || overlayPhase !== 'closed') return;

    const anchorEl = inlineHost.querySelector('a') ?? inlineHost;
    const rect = anchorEl.getBoundingClientRect();
    const measuredFrom: CardRect = {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    };

    // Clone the already-rendered crisp vector SVG synchronously to avoid any frame flash
    const existingSvg = inlineHost.querySelector('svg');
    clonedSvgRef.current = existingSvg ? (existingSvg.cloneNode(true) as SVGElement) : null;

    setFromRect(measuredFrom);
    setToRect(computePresentedRect(window.innerWidth, window.innerHeight, measuredFrom));
    setOverlayPhase('opening');
  };

  const closePresentation = useCallback(() => {
    if (overlayPhase !== 'opening' && overlayPhase !== 'open') return;

    const inlineHost = inlineCardRef.current;
    if (inlineHost) {
      const anchorEl = inlineHost.querySelector('a') ?? inlineHost;
      const rect = anchorEl.getBoundingClientRect();
      setFromRect({
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      });
    }

    setOverlayPhase('closing');
  }, [overlayPhase]);

  // Inject the cloned vector SVG synchronously into the portal card before browser paint
  useLayoutEffect(() => {
    if (!isOverlayMounted) return;
    const host = portalQrHostRef.current;
    const clonedSvg = clonedSvgRef.current;
    if (!host || !clonedSvg) return;

    host.innerHTML = '';
    host.appendChild(clonedSvg);
  }, [isOverlayMounted]);

  // Lock background scroll, handle Escape, and shrink back cleanly if viewport drops below 1024px
  useEffect(() => {
    if (!isOverlayMounted) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closePresentation();
      }
    };

    const mq = window.matchMedia('(min-width: 1024px)');
    const handleViewportChange = () => {
      if (!mq.matches) {
        setOverlayPhase('closed');
        clonedSvgRef.current = null;
      } else if (isExpanded && inlineCardRef.current) {
        const anchorEl = inlineCardRef.current.querySelector('a') ?? inlineCardRef.current;
        const rect = anchorEl.getBoundingClientRect();
        const nextFrom: CardRect = {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
        };
        setFromRect(nextFrom);
        setToRect(computePresentedRect(window.innerWidth, window.innerHeight, nextFrom));
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    mq.addEventListener('change', handleViewportChange);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      mq.removeEventListener('change', handleViewportChange);
    };
  }, [isOverlayMounted, isExpanded, closePresentation]);

  const animDuration = prefersReducedMotion ? 0.01 : isExpanded ? 0.36 : 0.3;

  return (
    <section
      id="join"
      ref={sectionRef}
      className="relative scroll-mt-24 overflow-hidden bg-white py-14 sm:py-28"
    >
      <SectionBackdrop variant="join" />

      <div className="relative z-10 mx-auto max-w-content px-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-[680px] flex-col items-center text-center">
          <Reveal direction="left" className="flex flex-col items-center">
            <h2 className="text-balance text-2xl font-bold tracking-tight text-navy sm:text-4xl">
              {t('join.title')}
            </h2>
            <div className="mt-4 h-1 w-12 rounded-full bg-accent" aria-hidden="true" />
          </Reveal>

          <Reveal direction="right" delay={0.06}>
            <p className="mt-5 max-w-[58ch] text-pretty text-base text-body sm:text-lg">
              {t('join.subtitle')}
            </p>
          </Reveal>

          <div className="relative mt-8 flex items-center justify-center sm:mt-10">
            {/* Orbital animated circle dead-center behind the QR widget */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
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
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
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

            <Reveal direction="left" delay={0.08} className="relative z-10">
              <div
                ref={inlineCardRef}
                className={
                  isOverlayMounted ? 'pointer-events-none opacity-0' : 'opacity-100'
                }
              >
                <QrCodeCard
                  caption={t('join.qrCaption')}
                  ariaLabel={t('join.qrAriaLabel')}
                  onNavigateRegister={onNavigateRegister}
                />
              </div>
            </Reveal>
          </div>

          <Reveal direction="right" delay={0.08}>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5 sm:mt-9">
              <a
                href={SITE_CONFIG.routes.register}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateRegister();
                }}
                className="inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-2xl bg-accent px-10 py-4 text-base font-bold text-navy shadow-[0_8px_26px_rgba(240,156,65,0.32)] transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-accent/90 hover:shadow-[0_12px_34px_rgba(240,156,65,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:text-lg"
              >
                <span>{t('join.ctaButton')}</span>
                <ArrowIcon className="h-5 w-5 shrink-0" strokeWidth={2.25} aria-hidden="true" />
              </a>

              {/* PC-only button: grows the existing QR card smoothly to 70% of the screen */}
              <button
                type="button"
                onClick={startPresentation}
                className="hidden min-h-[54px] items-center justify-center gap-2.5 rounded-2xl border border-navy/20 bg-navy-tint/60 px-7 py-4 text-base font-bold text-navy transition-[transform,background-color,color,border-color] duration-200 hover:-translate-y-0.5 hover:border-navy hover:bg-navy hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 lg:inline-flex"
              >
                <Maximize2 className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>{t('join.presentQrButton')}</span>
              </button>
            </div>
          </Reveal>
        </div>
      </div>

      {/* PC-only Enlarged Existing QR Card Transition (grows from exact card box to 70% viewport & shrinks back) */}
      {typeof document !== 'undefined' && isOverlayMounted && fromRect && toRect
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label={t('join.presentQrTitle')}
              className="fixed inset-0 z-[80] hidden lg:block"
            >
              {/* Blurred Backdrop — clicking anywhere on empty space shrinks the card back */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: isExpanded ? 1 : 0 }}
                transition={{ duration: animDuration * 0.85, ease: 'easeOut' }}
                onClick={closePresentation}
                className="absolute inset-0 cursor-pointer bg-navy/60 backdrop-blur-md"
              />

              {/* Subtle close instruction at bottom of blurred screen */}
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: isExpanded ? 1 : 0 }}
                transition={{ duration: animDuration * 0.8 }}
                className="pointer-events-none fixed inset-x-0 bottom-6 text-center text-sm font-medium text-white/85"
              >
                {t('join.presentQrCloseHint')}
              </motion.p>

              {/* The growing/shrinking white QR card itself */}
              <motion.div
                initial={fromRect}
                animate={isExpanded ? toRect : fromRect}
                transition={{ duration: animDuration, ease: [0.22, 1, 0.36, 1] }}
                onAnimationComplete={() => {
                  if (overlayPhase === 'opening') {
                    setOverlayPhase('open');
                  } else if (overlayPhase === 'closing') {
                    setOverlayPhase('closed');
                    clonedSvgRef.current = null;
                  }
                }}
                onClick={(e) => e.stopPropagation()}
                className="fixed flex cursor-default flex-col items-center justify-between rounded-3xl border border-accent/55 bg-white p-6 shadow-[0_28px_80px_rgba(12,49,101,0.38)] sm:p-8"
              >
                {/* Synchronous cloned vector QR slot (fallback to JoinQrGraphic if SVG wasn't cached yet) */}
                <div className="flex min-h-0 w-full flex-1 items-center justify-center [container-type:size]">
                  {clonedSvgRef.current ? (
                    <div
                      ref={portalQrHostRef}
                      aria-hidden="true"
                      className="h-[min(100cqw,100cqh)] w-[min(100cqw,100cqh)] overflow-hidden rounded-2xl bg-white [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
                    />
                  ) : (
                    <div className="h-[min(100cqw,100cqh)] w-[min(100cqw,100cqh)] overflow-hidden rounded-2xl bg-white">
                      <JoinQrGraphic fluid />
                    </div>
                  )}
                </div>

                <span className="mt-4 inline-flex shrink-0 items-center gap-2 text-base font-bold text-navy sm:text-xl">
                  <span>{t('join.presentQrTitle')}</span>
                </span>
              </motion.div>
            </div>,
            document.body
          )
        : null}
    </section>
  );
}
