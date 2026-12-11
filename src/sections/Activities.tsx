import { useTranslation } from 'react-i18next';
import { Compass, Landmark, Mic, Wrench } from 'lucide-react';
import { Reveal, useGridItemReveal } from '../components/Reveal';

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
    <section id="activities" className="scroll-mt-24 overflow-x-clip bg-white py-20 sm:py-28">
      <div className="mx-auto max-w-content px-4 sm:px-6 lg:px-8">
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
            <p className="mt-6 max-w-[68ch] text-pretty text-base text-body sm:text-lg">
              {t('activities.subtitle')}
            </p>
          </Reveal>
        </div>

        {/* 2x2 Architectural Horizontal Panels — each item enters independently from left/right */}
        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
          {items.map((activity, idx) => {
            const IconComponent = ACTIVITY_ICONS[idx % ACTIVITY_ICONS.length];
            const { direction, delay } = getItemMotion(idx);

            return (
              <Reveal key={activity.id} direction={direction} delay={delay} className="h-full">
                <article className="group flex h-full flex-col gap-5 rounded-3xl border border-navy/10 bg-navy-tint/45 p-7 transition-[background-color,border-color,box-shadow] duration-200 hover:border-navy-light/35 hover:bg-navy-tint/75 hover:shadow-[0_12px_32px_rgba(12,49,101,0.07)] sm:flex-row sm:items-start sm:gap-6 sm:p-9">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-navy text-white shadow-[0_4px_12px_rgba(12,49,101,0.18)] transition-colors duration-200 group-hover:bg-navy-light"
                  >
                    <IconComponent className="h-6 w-6" strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-balance text-xl font-bold text-navy">
                      {activity.title}
                    </h3>
                    <p className="mt-2.5 max-w-[54ch] text-pretty text-sm text-body sm:text-base">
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
