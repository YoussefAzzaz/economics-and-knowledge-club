import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpLeft, ArrowUpRight } from 'lucide-react';
import { SITE_CONFIG, toAppUrl } from '../config';

interface StickyJoinButtonProps {
  visible: boolean;
  onNavigateRegister: () => void;
}

export function StickyJoinButton({ visible, onNavigateRegister }: StickyJoinButtonProps) {
  const { t, i18n } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const isRtl = (i18n.resolvedLanguage || 'ar') === 'ar';
  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-8 end-8 z-40 hidden lg:flex"
        >
          <a
            href={toAppUrl(SITE_CONFIG.routes.register)}
            onClick={(e) => {
              e.preventDefault();
              onNavigateRegister();
            }}
            aria-label={t('stickyCta.ariaLabel')}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-bold text-navy shadow-[0_10px_28px_rgba(12,49,101,0.22)] ring-2 ring-white transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-accent/95 hover:shadow-[0_14px_34px_rgba(12,49,101,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-offset-2"
          >
            <span>{t('stickyCta.label')}</span>
            <ArrowIcon className="h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden="true" />
          </a>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
