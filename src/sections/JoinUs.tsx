import type { RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUpLeft, ArrowUpRight } from 'lucide-react';
import { SITE_CONFIG } from '../config';
import { QrCodeCard } from '../components/QrCodeCard';
import { Reveal } from '../components/Reveal';
import { SectionBackdrop } from '../components/SectionBackdrop';

interface JoinUsProps {
  sectionRef: RefObject<HTMLElement>;
  onNavigateRegister: () => void;
}

export function JoinUs({ sectionRef, onNavigateRegister }: JoinUsProps) {
  const { t, i18n } = useTranslation();
  const isRtl = (i18n.resolvedLanguage || 'ar') === 'ar';
  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;

  return (
    <section
      id="join"
      ref={sectionRef}
      className="relative scroll-mt-24 overflow-x-clip bg-white py-14 sm:py-28"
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

          <Reveal direction="left" delay={0.08} className="mt-8 sm:mt-10">
            <QrCodeCard
              caption={t('join.qrCaption')}
              ariaLabel={t('join.qrAriaLabel')}
              onNavigateRegister={onNavigateRegister}
            />
          </Reveal>

          <Reveal direction="right" delay={0.08}>
            <a
              href={SITE_CONFIG.routes.register}
              onClick={(e) => {
                e.preventDefault();
                onNavigateRegister();
              }}
              className="mt-8 inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-2xl bg-accent px-10 py-4 text-base font-bold text-navy shadow-[0_8px_26px_rgba(240,156,65,0.32)] transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-accent/90 hover:shadow-[0_12px_34px_rgba(240,156,65,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:mt-9 sm:text-lg"
            >
              <span>{t('join.ctaButton')}</span>
              <ArrowIcon className="h-5 w-5 shrink-0" strokeWidth={2.25} aria-hidden="true" />
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
