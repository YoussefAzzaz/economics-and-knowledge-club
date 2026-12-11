import { useTranslation } from 'react-i18next';
import { Award, BriefcaseBusiness, Lightbulb, Users } from 'lucide-react';
import { Reveal } from '../components/Reveal';
import { SectionBackdrop } from '../components/SectionBackdrop';

interface AboutReason {
  id: string;
  title: string;
  description: string;
}

const REASON_ICONS = [BriefcaseBusiness, Lightbulb, Users, Award] as const;

export function About() {
  const { t } = useTranslation();
  const reasons = t('about.reasons', { returnObjects: true }) as AboutReason[];

  return (
    <section id="about" className="relative scroll-mt-24 overflow-x-clip bg-white py-14 sm:py-28">
      <SectionBackdrop variant="about" />

      <div className="relative z-10 mx-auto max-w-content px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start lg:gap-16">
          {/* Editorial Intro Column (item-by-item from start side) */}
          <div className="lg:col-span-5">
            <Reveal direction="start">
              <h2 className="text-balance text-2xl font-bold tracking-tight text-navy sm:text-4xl">
                {t('about.title')}
              </h2>
            </Reveal>

            <Reveal direction="start" delay={0.07}>
              <div className="mt-4 h-1 w-12 rounded-full bg-accent" aria-hidden="true" />
            </Reveal>

            <Reveal direction="start" delay={0.14}>
              <p className="mt-5 max-w-[62ch] text-pretty text-base text-body sm:mt-6 sm:text-lg">
                {t('about.intro')}
              </p>
            </Reveal>
          </div>

          {/* Structured Vertical List Column (item-by-item left & right) */}
          <div className="overflow-x-clip lg:col-span-7 lg:border-s lg:border-navy-tint lg:ps-12">
            <Reveal direction="end">
              <h3 className="text-balance text-xl font-bold text-navy sm:text-2xl">
                {t('about.whyTitle')}
              </h3>
            </Reveal>

            <div className="mt-5 divide-y divide-navy-tint sm:mt-6">
              {reasons.map((item, idx) => {
                const IconComponent = REASON_ICONS[idx % REASON_ICONS.length];
                return (
                  <Reveal
                    key={item.id}
                    direction={idx % 2 === 0 ? 'end' : 'start'}
                    delay={0.03}
                    className="py-4 first:pt-2 last:pb-0 sm:py-5"
                  >
                    <div className="flex items-start gap-3.5 sm:gap-4">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-tint text-navy-light sm:h-11 sm:w-11"
                      >
                        <IconComponent className="h-5 w-5" strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0">
                        <h4 className="text-base font-bold text-navy sm:text-lg">
                          {item.title}
                        </h4>
                        <p className="mt-1 max-w-[62ch] text-pretty text-sm text-body sm:text-base">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
