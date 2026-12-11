import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../i18n';
import type { SupportedLanguage } from '../data/events';

interface LanguageSwitcherProps {
  isScrolled: boolean;
}

export function LanguageSwitcher({ isScrolled }: LanguageSwitcherProps) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentLang = (
    SUPPORTED_LANGUAGES.includes(i18n.resolvedLanguage as SupportedLanguage)
      ? i18n.resolvedLanguage
      : 'ar'
  ) as SupportedLanguage;

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleSelect = (lng: SupportedLanguage) => {
    void i18n.changeLanguage(lng);
    setOpen(false);
  };

  const triggerStyles = isScrolled
    ? 'border-navy/15 bg-navy-tint/50 text-navy hover:border-navy-light/40 hover:bg-navy-tint'
    : 'border-white/30 bg-white/10 text-white hover:bg-white/20';

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t('nav.languageLabel')}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${triggerStyles}`}
      >
        <Globe className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span translate="no">{t(`languages.short.${currentLang}`)}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="listbox"
          aria-label={t('nav.languageLabel')}
          className="absolute end-0 top-full z-50 mt-2 min-w-[156px] overflow-hidden rounded-2xl border border-navy/10 bg-white p-1.5 shadow-[0_12px_32px_rgba(12,49,101,0.14)]"
        >
          {SUPPORTED_LANGUAGES.map((lng) => {
            const active = lng === currentLang;
            return (
              <button
                key={lng}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => handleSelect(lng)}
                className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-start text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  active
                    ? 'bg-accent/15 font-semibold text-navy'
                    : 'text-body hover:bg-navy-tint/70 hover:text-navy'
                }`}
              >
                <span translate="no">{t(`languages.${lng}`)}</span>
                <span className="flex items-center gap-1.5">
                  <span
                    translate="no"
                    className="text-xs font-semibold text-navy-light"
                  >
                    {t(`languages.short.${lng}`)}
                  </span>
                  {active ? (
                    <Check
                      className="h-4 w-4 text-accent"
                      strokeWidth={2.25}
                      aria-hidden="true"
                    />
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
