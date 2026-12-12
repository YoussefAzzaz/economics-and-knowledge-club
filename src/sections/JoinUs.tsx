import { useEffect, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpLeft, ArrowUpRight, Maximize2 } from 'lucide-react';
import { SITE_CONFIG } from '../config';
import { JoinQrGraphic, QrCodeCard } from '../components/QrCodeCard';
import { Reveal } from '../components/Reveal';
import { SectionBackdrop } from '../components/SectionBackdrop';

interface JoinUsProps {
  sectionRef: RefObject<HTMLElement>;
  onNavigateRegister: () => void;
}

export function JoinUs({ sectionRef, onNavigateRegister }: JoinUsProps) {
  const { t, i18n } = useTranslation();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const isRtl = (i18n.resolvedLanguage || 'ar') === 'ar';
  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;

  const [presentingQr, setPresentingQr] = useState(false);

  // Close cleanly on Escape or if viewport shrinks below desktop lg (1024px)
  useEffect(() => {
    if (!presentingQr) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPresentingQr(false);
      }
    };

    const mq = window.matchMedia('(min-width: 1024px)');
    const handleViewportChange = () => {
      if (!mq.matches) {
        setPresentingQr(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    mq.addEventListener('change', handleViewportChange);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      mq.removeEventListener('change', handleViewportChange);
    };
  }, [presentingQr]);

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
              <QrCodeCard
                caption={t('join.qrCaption')}
                ariaLabel={t('join.qrAriaLabel')}
                onNavigateRegister={onNavigateRegister}
              />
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

              {/* PC-only button to enlarge QR code cleanly over a blurred page backdrop */}
              <button
                type="button"
                onClick={() => setPresentingQr(true)}
                className="hidden min-h-[54px] items-center justify-center gap-2.5 rounded-2xl border border-navy/20 bg-navy-tint/60 px-7 py-4 text-base font-bold text-navy transition-[transform,background-color,color,border-color] duration-200 hover:-translate-y-0.5 hover:border-navy hover:bg-navy hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 lg:inline-flex"
              >
                <Maximize2 className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>{t('join.presentQrButton')}</span>
              </button>
            </div>
          </Reveal>
        </div>
      </div>

      {/* PC-only QR Code Presentation Overlay */}
      {typeof document !== 'undefined'
        ? createPortal(
            <AnimatePresence>
              {presentingQr ? (
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-label={t('join.presentQrTitle')}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  onClick={() => setPresentingQr(false)}
                  className="fixed inset-0 z-[80] hidden cursor-pointer flex-col items-center justify-center bg-navy/60 p-8 backdrop-blur-md lg:flex"
                >
                  <motion.div
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 0, scale: 0.88, y: 12 }
                    }
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.92, y: 8 }
                    }
                    transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                    onClick={(e) => e.stopPropagation()}
                    className="flex cursor-default flex-col items-center rounded-[2rem] border-2 border-accent/50 bg-white p-10 text-center shadow-[0_28px_80px_rgba(12,49,101,0.38)]"
                  >
                    <JoinQrGraphic size={380} />
                    <p className="mt-6 text-xl font-bold text-navy">
                      {t('join.presentQrTitle')}
                    </p>
                  </motion.div>

                  <p className="mt-5 text-sm font-medium text-white/85">
                    {t('join.presentQrCloseHint')}
                  </p>
                </motion.div>
              ) : null}
            </AnimatePresence>,
            document.body
          )
        : null}
    </section>
  );
}
