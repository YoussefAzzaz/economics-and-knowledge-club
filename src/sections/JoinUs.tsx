import type { RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUpLeft, ArrowUpRight } from 'lucide-react';
import { SITE_CONFIG } from '../config';
import { QrCodeCard } from '../components/QrCodeCard';
import { Reveal } from '../components/Reveal';

interface JoinUsProps {
  sectionRef: RefObject<HTMLElement>;
}

export function JoinUs({ sectionRef }: JoinUsProps) {
  const { t, i18n } = useTranslation();
  const isRtl = (i18n.resolvedLanguage || 'ar') === 'ar';
  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;

  return (
    <section
      id="join"
      ref={sectionRef}
      className="scroll-mt-24 bg-white py-20 sm:py-28"
    >
      <div className="mx-auto max-w-content px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto flex max-w-[680px] flex-col items-center text-center">
          <h2 className="text-balance text-2xl font-bold tracking-tight text-navy sm:text-4xl">
            {t('join.title')}
          </h2>
          <div className="mt-4 h-1 w-12 rounded-full bg-accent" aria-hidden="true" />
          <p className="mt-5 max-w-[58ch] text-pretty text-base text-body sm:text-lg">
            {t('join.subtitle')}
          </p>

          <div className="mt-10">
            <QrCodeCard
              caption={t('join.qrCaption')}
              ariaLabel={t('join.qrAriaLabel')}
            />
          </div>

          <a
            href={SITE_CONFIG.registrationFormUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-9 inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-2xl bg-accent px-10 py-4 text-base font-bold text-navy shadow-[0_8px_26px_rgba(240,156,65,0.32)] transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-accent/90 hover:shadow-[0_12px_34px_rgba(240,156,65,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:text-lg"
          >
            <span>{t('join.ctaButton')}</span>
            <ArrowIcon className="h-5 w-5 shrink-0" strokeWidth={2.25} aria-hidden="true" />
          </a>
        </Reveal>
      </div>
    </section>
  );
}
