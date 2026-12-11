import { useTranslation } from 'react-i18next';
import { Award, BriefcaseBusiness, Lightbulb, Users } from 'lucide-react';
import { Reveal, StaggerGroup, StaggerItem } from '../components/Reveal';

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
    <section id="about" className="scroll-mt-24 bg-white py-20 sm:py-28">
      <div className="mx-auto max-w-content px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start lg:gap-16">
          {/* Editorial Intro Column */}
          <Reveal className="lg:col-span-5">
            <h2 className="text-balance text-2xl font-bold tracking-tight text-navy sm:text-4xl">
              {t('about.title')}
            </h2>
            <div className="mt-4 h-1 w-12 rounded-full bg-accent" aria-hidden="true" />
            <p className="mt-6 max-w-[62ch] text-pretty text-base text-body sm:text-lg">
              {t('about.intro')}
            </p>
          </Reveal>

          {/* Structured Vertical List Column (non-card layout) */}
          <div className="lg:col-span-7 lg:border-s lg:border-navy-tint lg:ps-12">
            <Reveal>
              <h3 className="text-balance text-xl font-bold text-navy sm:text-2xl">
                {t('about.whyTitle')}
              </h3>
            </Reveal>

            <StaggerGroup className="mt-6 divide-y divide-navy-tint">
              {reasons.map((item, idx) => {
                const IconComponent = REASON_ICONS[idx % REASON_ICONS.length];
                return (
                  <StaggerItem
                    key={item.id}
                    className="py-5 first:pt-2 last:pb-0"
                  >
                    <div className="flex items-start gap-4">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-tint text-navy-light"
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
                  </StaggerItem>
                );
              })}
            </StaggerGroup>
          </div>
        </div>
      </div>
    </section>
  );
}
