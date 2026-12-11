import { useTranslation } from 'react-i18next';
import { Compass, Landmark, Mic, Wrench } from 'lucide-react';
import { Reveal, useGridItemReveal } from '../components/Reveal';
import { SectionBackdrop } from '../components/SectionBackdrop';

interface ActivityItem {
  id: string;
  title: string;
  description: string;
}

const ACTIVITY_ICONS = [Mic, Wrench, Compass, Landmark] as const;

export function Activities() {
  const { t } = useTranslation();
  const items = t('activities.items', { returnObjects: true }) as ActivityItem[];
  const getItemMotion = useGridItemReveal(2);

  return (
    <section id="activities" className="relative scroll-mt-24 overflow-x-clip bg-white py-14 sm:py-28">
      <SectionBackdrop variant="activities" />

      <div className="relative z-10 mx-auto max-w-content px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <Reveal direction="start">
            <h2 className="text-balance text-2xl font-bold tracking-tight text-navy sm:text-4xl">
              {t('activities.title')}
            </h2>
          </Reveal>
          <Reveal direction="start" delay={0.07}>
            <div className="mt-4 h-1 w-12 rounded-full bg-accent" aria-hidden="true" />
          </Reveal>
          <Reveal direction="end" delay={0.12}>
            <p className="mt-5 max-w-[68ch] text-pretty text-base text-body sm:mt-6 sm:text-lg">
              {t('activities.subtitle')}
            </p>
          </Reveal>
        </div>

        {/* 2x2 Architectural Horizontal Panels — compact horizontal on mobile, spacious on tablet/desktop */}
        <div className="mt-8 grid grid-cols-1 gap-3.5 sm:mt-12 sm:gap-6 lg:grid-cols-2 lg:gap-8">
          {items.map((activity, idx) => {
            const IconComponent = ACTIVITY_ICONS[idx % ACTIVITY_ICONS.length];
            const { direction, delay } = getItemMotion(idx);

            return (
              <Reveal key={activity.id} direction={direction} delay={delay} className="h-full">
                <article className="group flex h-full flex-row items-start gap-3.5 rounded-2xl border border-navy/10 bg-navy-tint/45 p-4 transition-[background-color,border-color,box-shadow] duration-200 hover:border-navy-light/35 hover:bg-navy-tint/75 hover:shadow-[0_12px_32px_rgba(12,49,101,0.07)] sm:gap-6 sm:rounded-3xl sm:p-9">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy text-white shadow-[0_4px_12px_rgba(12,49,101,0.18)] transition-colors duration-200 group-hover:bg-navy-light sm:h-14 sm:w-14 sm:rounded-2xl"
                  >
                    <IconComponent className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-balance text-base font-bold leading-snug text-navy sm:text-xl">
                      {activity.title}
                    </h3>
                    <p className="mt-1.5 max-w-[54ch] text-pretty text-sm leading-relaxed text-body sm:mt-2.5 sm:text-base">
                      {activity.description}
                    </p>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
