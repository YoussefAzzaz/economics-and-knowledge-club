import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { SITE_CONFIG } from '../config';
import { BrandLogo } from './BrandLogo';
import { LanguageSwitcher } from './LanguageSwitcher';

interface NavbarProps {
  onNavigateRegister: () => void;
}

const NAV_ITEMS = [
  { key: 'home', href: '#hero' },
  { key: 'about', href: '#about' },
  { key: 'goals', href: '#goals' },
  { key: 'activities', href: '#activities' },
  { key: 'events', href: '#events' },
  { key: 'faq', href: '#faq' },
  { key: 'join', href: '#join' },
] as const;

export function Navbar({ onNavigateRegister }: NavbarProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const updateScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    return () => window.removeEventListener('scroll', updateScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  const solidBar = isScrolled || mobileOpen;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,border-color] duration-200 ${
        solidBar
          ? 'border-b border-navy-tint bg-white/[0.98] shadow-[0_4px_24px_rgba(12,49,101,0.08)]'
          : 'border-b border-transparent bg-transparent'
      }`}
    >
      <div className="mx-auto flex h-20 max-w-showcase items-center justify-between gap-2 px-4 sm:px-6 lg:px-4 xl:px-6">
        {/* Brand */}
        <a
          href="#hero"
          onClick={() => setMobileOpen(false)}
          className="group inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 xl:gap-2.5"
        >
          <BrandLogo
            alt={t('meta.logoAlt')}
            size="sm"
            surface={solidBar ? 'onLight' : 'onDark'}
            priority
          />
          <span
            className={`max-w-[148px] text-[13.5px] font-bold leading-snug transition-colors duration-200 sm:max-w-[220px] sm:text-base lg:max-w-[118px] lg:text-[12px] lg:leading-tight xl:max-w-[168px] xl:text-[14px] xl:leading-tight ${
              solidBar ? 'text-navy group-hover:text-navy-light' : 'text-white'
            }`}
          >
            {t('nav.brandName')}
          </span>
        </a>

        {/* Desktop Links */}
        <nav aria-label={t('nav.brandName')} className="hidden min-w-0 lg:block">
          <ul className="flex items-center gap-0">
            {NAV_ITEMS.map((item) => (
              <li key={item.key}>
                <a
                  href={item.href}
                  className={`inline-flex min-h-[44px] items-center whitespace-nowrap rounded-xl px-1.5 py-2 text-[11.5px] font-medium tracking-tight transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent xl:px-1.5 xl:text-[13px] xl:tracking-normal ${
                    solidBar
                      ? 'text-body hover:bg-navy-tint/70 hover:text-navy'
                      : 'text-white/90 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {t(`nav.${item.key}`)}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Controls */}
        <div className="flex shrink-0 items-center gap-1.5 xl:gap-2.5">
          <LanguageSwitcher isScrolled={solidBar} />

          {/* Desktop Orange CTA */}
          <a
            href={SITE_CONFIG.routes.register}
            onClick={(e) => {
              e.preventDefault();
              setMobileOpen(false);
              onNavigateRegister();
            }}
            className="hidden min-h-[44px] items-center justify-center whitespace-nowrap rounded-xl bg-accent px-3 py-2 text-xs font-bold text-navy shadow-[0_4px_14px_rgba(240,156,65,0.3)] transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 lg:inline-flex xl:px-4 xl:py-2.5 xl:text-sm"
          >
            {t('nav.joinCta')}
          </a>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-panel"
            aria-label={mobileOpen ? t('nav.closeMenu') : t('nav.openMenu')}
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:hidden ${
              solidBar
                ? 'border-navy/15 bg-navy-tint/50 text-navy hover:bg-navy-tint'
                : 'border-white/30 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Slide-down Panel */}
      <AnimatePresence initial={false}>
        {mobileOpen ? (
          <motion.div
            id="mobile-navigation-panel"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overscroll-contain border-b border-navy-tint bg-white px-4 pb-6 pt-2 shadow-[0_16px_32px_rgba(12,49,101,0.12)] sm:px-6 lg:hidden"
          >
            <nav aria-label={t('nav.brandName')}>
              <ul className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => (
                  <li key={item.key}>
                    <a
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex min-h-[44px] items-center rounded-xl px-3.5 py-2.5 text-base font-medium text-navy transition-colors duration-150 hover:bg-navy-tint/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      {t(`nav.${item.key}`)}
                    </a>
                  </li>
                ))}
              </ul>
              <div className="mt-4 border-t border-navy-tint pt-4">
                <a
                  href={SITE_CONFIG.routes.register}
                  onClick={(e) => {
                    e.preventDefault();
                    setMobileOpen(false);
                    onNavigateRegister();
                  }}
                  className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-accent px-5 py-3 text-base font-bold text-navy shadow-[0_4px_14px_rgba(240,156,65,0.28)] transition-colors duration-200 hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                >
                  {t('nav.joinCta')}
                </a>
              </div>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
