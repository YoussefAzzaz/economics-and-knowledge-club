import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { FAQ_ITEMS } from '../data/faq';
import type { SupportedLanguage } from '../data/events';
import { Reveal, StaggerGroup, StaggerItem } from '../components/Reveal';

export function Faq() {
  const { t, i18n } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0]?.id ?? null);

  const lang = ((i18n.resolvedLanguage as SupportedLanguage) || 'ar') as SupportedLanguage;

  const handleToggle = (id: string) => {
    setOpenId((current) => (current === id ? null : id));
  };

  return (
    <section id="faq" className="scroll-mt-24 bg-navy-tint py-20 sm:py-28">
      <div className="mx-auto max-w-content px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="text-balance text-2xl font-bold tracking-tight text-navy sm:text-4xl">
            {t('faq.title')}
          </h2>
          <div className="mx-auto mt-4 h-1 w-12 rounded-full bg-accent" aria-hidden="true" />
        </Reveal>

        <StaggerGroup
          stagger={0.06}
          className="mx-auto mt-12 max-w-[820px] space-y-3.5"
        >
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id;
            const buttonId = `faq-trigger-${item.id}`;
            const panelId = `faq-panel-${item.id}`;

            return (
              <StaggerItem key={item.id}>
                <div
                  className={`overflow-hidden rounded-2xl border bg-white transition-[border-color,box-shadow] duration-200 ${
                    isOpen
                      ? 'border-navy-light/30 shadow-[0_8px_24px_rgba(12,49,101,0.07)]'
                      : 'border-navy/10 shadow-[0_2px_10px_rgba(12,49,101,0.03)]'
                  }`}
                >
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => handleToggle(item.id)}
                      className="flex min-h-[60px] w-full items-center justify-between gap-4 px-6 py-4 text-start text-base font-bold text-navy transition-colors duration-150 hover:text-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent sm:px-7 sm:text-lg"
                    >
                      <span>{item.question[lang]}</span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-accent' : 'text-navy-light'
                        }`}
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>

                  <AnimatePresence initial={false}>
                    {isOpen ? (
                      <motion.div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1 }
                            : { height: 0, opacity: 0 }
                        }
                        animate={
                          prefersReducedMotion
                            ? { opacity: 1 }
                            : { height: 'auto', opacity: 1 }
                        }
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { height: 0, opacity: 0 }
                        }
                        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="border-t border-navy-tint px-6 pb-5 pt-3.5 sm:px-7 sm:pb-6">
                          <p className="max-w-[68ch] text-pretty text-sm text-body sm:text-base">
                            {item.answer[lang]}
                          </p>
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      </div>
    </section>
  );
}
