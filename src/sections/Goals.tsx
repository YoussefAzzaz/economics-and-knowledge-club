import { useTranslation } from 'react-i18next';
import {
  BookOpen,
  Building2,
  FileCheck2,
  Network,
  Rocket,
  TrendingUp,
} from 'lucide-react';
import { Reveal, useGridItemReveal } from '../components/Reveal';
import { SectionBackdrop } from '../components/SectionBackdrop';

interface GoalItem {
  id: string;
  title: string;
  description: string;
}

const GOAL_ICONS = [
  TrendingUp,
  Rocket,
  Building2,
  FileCheck2,
  BookOpen,
  Network,
] as const;

export function Goals() {
  const { t } = useTranslation();
  const items = t('goals.items', { returnObjects: true }) as GoalItem[];
  const getItemMotion = useGridItemReveal(3);

  return (
    <section id="goals" className="relative scroll-mt-24 overflow-x-clip bg-navy-tint py-14 sm:py-28">
      <SectionBackdrop variant="goals" />

      <div className="relative z-10 mx-auto max-w-content px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <Reveal direction="start">
            <h2 className="text-balance text-2xl font-bold tracking-tight text-navy sm:text-4xl">
              {t('goals.title')}
            </h2>
            <div className="mt-4 h-1 w-12 rounded-full bg-accent" aria-hidden="true" />
          </Reveal>
        </div>

        {/* Vertical connector timeline on mobile (< md), 3x2 card grid on tablet/desktop (md+) */}
        <div className="mt-8 sm:mt-12 md:grid md:grid-cols-2 md:gap-6 lg:grid-cols-3">
          {items.map((goal, idx) => {
            const IconComponent = GOAL_ICONS[idx % GOAL_ICONS.length];
            const { direction, delay } = getItemMotion(idx);
            const isLast = idx === items.length - 1;

            return (
              <div
                key={goal.id}
                className="relative pb-7 last:pb-0 md:h-full md:pb-0"
              >
                {/* Mobile vertical connector spine between consecutive nodes */}
                {!isLast ? (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1 start-[21px] top-12 w-0.5 bg-gradient-to-b from-accent/70 via-navy-light/30 to-navy-light/20 md:hidden"
                  />
                ) : null}

                <Reveal direction={direction} delay={delay} className="md:h-full">
                  <article className="relative flex items-start gap-4 md:h-full md:flex-col md:gap-0 md:rounded-2xl md:border md:border-navy/10 md:bg-white md:p-8 md:shadow-[0_2px_12px_rgba(12,49,101,0.04)] md:transition-[transform,box-shadow,border-color] md:duration-200 md:hover:-translate-y-0.5 md:hover:border-navy-light/35 md:hover:shadow-[0_10px_28px_rgba(12,49,101,0.08)]">
                    <span
                      aria-hidden="true"
                      className="relative z-10 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-navy shadow-[0_3px_12px_rgba(12,49,101,0.1)] ring-2 ring-accent/55 md:h-12 md:w-12 md:rounded-xl md:bg-navy-tint md:text-navy-light md:shadow-none md:ring-0"
                    >
                      <IconComponent className="h-5 w-5 md:h-6 md:w-6" strokeWidth={1.75} />
                    </span>

                    <div className="min-w-0 pt-0.5 md:mt-5 md:pt-0">
                      <h3 className="text-balance text-base font-bold leading-snug text-navy md:text-xl">
                        {goal.title}
                      </h3>
                      <p className="mt-1 text-pretty text-sm leading-relaxed text-body md:mt-2 md:text-base">
                        {goal.description}
                      </p>
                    </div>
                  </article>
                </Reveal>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
