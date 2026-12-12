import type { RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { SITE_CONFIG, toAppUrl } from '../config';
import { BrandLogo } from '../components/BrandLogo';
import { HeroBackground } from '../components/HeroBackground';

interface HeroProps {
  sectionRef: RefObject<HTMLElement>;
  onNavigateRegister: () => void;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function Hero({ sectionRef, onNavigateRegister }: HeroProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const secondaryTitle = t('hero.secondaryTitle');

  const fadeUp = (delay: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 20 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.6, delay, ease: EASE_OUT },
        };

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden bg-gradient-to-br from-navy via-navy to-navy-light pt-24 text-white"
    >
      <HeroBackground />

      <div className="relative z-10 mx-auto flex w-full max-w-content flex-1 flex-col items-center justify-center px-4 py-14 text-center sm:px-6 sm:py-20 lg:px-8">
        <motion.div {...fadeUp(0.05)}>
          <BrandLogo alt={t('meta.logoAlt')} size="lg" surface="onDark" priority />
        </motion.div>

        <motion.h1
          {...fadeUp(0.14)}
          className="mt-7 max-w-[22ch] text-balance text-3xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.35rem] lg:leading-[1.18]"
        >
          <span>{t('hero.title')}</span>
          {secondaryTitle ? (
            <span
              translate="no"
              className="mt-2.5 block font-sans text-lg font-medium tracking-normal text-white/85 sm:text-2xl"
            >
              {secondaryTitle}
            </span>
          ) : null}
        </motion.h1>

        <motion.p
          {...fadeUp(0.22)}
          className="mt-5 max-w-[60ch] text-pretty text-sm font-normal text-white/85 sm:text-lg"
        >
          {t('hero.subtitle')}
        </motion.p>

        <motion.p
          {...fadeUp(0.3)}
          className="mt-6 max-w-[48ch] text-balance text-lg font-semibold text-white sm:text-2xl"
        >
          {t('hero.tagline')}
        </motion.p>

        <motion.div
          {...fadeUp(0.38)}
          className="mt-9 flex w-full max-w-md flex-col items-center justify-center gap-3.5 sm:max-w-none sm:flex-row sm:gap-4"
        >
          <a
            href={toAppUrl(SITE_CONFIG.routes.register)}
            onClick={(e) => {
              e.preventDefault();
              onNavigateRegister();
            }}
            className="inline-flex min-h-[50px] w-full items-center justify-center rounded-2xl bg-accent px-8 py-3.5 text-base font-bold text-navy shadow-[0_8px_24px_rgba(240,156,65,0.32)] transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-accent/90 hover:shadow-[0_12px_30px_rgba(240,156,65,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-navy sm:w-auto"
          >
            {t('hero.primaryCta')}
          </a>

          <a
            href="#activities"
            className="inline-flex min-h-[50px] w-full items-center justify-center rounded-2xl border border-white/55 bg-white/5 px-8 py-3.5 text-base font-semibold text-white transition-[background-color,border-color] duration-200 hover:border-white hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy sm:w-auto"
          >
            {t('hero.secondaryCta')}
          </a>
        </motion.div>
      </div>

      {/* Scroll-down indicator */}
      <div className="relative z-10 flex justify-center pb-6 sm:pb-8">
        <a
          href="#about"
          aria-label={t('hero.scrollDownLabel')}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/25 bg-white/5 text-white/85 transition-colors duration-200 hover:border-white/50 hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <motion.span
            animate={prefersReducedMotion ? undefined : { y: [0, 4, 0] }}
            transition={
              prefersReducedMotion
                ? undefined
                : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
            }
            className="inline-flex"
          >
            <ChevronDown className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </motion.span>
        </a>
      </div>
    </section>
  );
}
