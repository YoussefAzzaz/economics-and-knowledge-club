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
    <section id="goals" className="scroll-mt-24 overflow-x-clip bg-navy-tint py-20 sm:py-28">
      <div className="mx-auto max-w-content px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <Reveal direction="start">
            <h2 className="text-balance text-2xl font-bold tracking-tight text-navy sm:text-4xl">
              {t('goals.title')}
            </h2>
          </Reveal>
          <Reveal direction="end" delay={0.07}>
            <div className="mt-4 h-1 w-12 rounded-full bg-accent" aria-hidden="true" />
          </Reveal>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((goal, idx) => {
            const IconComponent = GOAL_ICONS[idx % GOAL_ICONS.length];
            const { direction, delay } = getItemMotion(idx);

            return (
              <Reveal key={goal.id} direction={direction} delay={delay} className="h-full">
                <article className="flex h-full flex-col rounded-2xl border border-navy/10 bg-white p-6 shadow-[0_2px_12px_rgba(12,49,101,0.04)] transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-navy-light/35 hover:shadow-[0_10px_28px_rgba(12,49,101,0.08)] sm:p-8">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-navy-tint text-navy-light"
                  >
                    <IconComponent className="h-6 w-6" strokeWidth={1.75} />
                  </span>
                  <h3 className="mt-5 text-balance text-lg font-bold text-navy sm:text-xl">
                    {goal.title}
                  </h3>
                  <p className="mt-2 text-pretty text-sm text-body sm:text-base">
                    {goal.description}
                  </p>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
