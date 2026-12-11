import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import ar from './locales/ar.json';
import fr from './locales/fr.json';
import en from './locales/en.json';
import type { SupportedLanguage } from './data/events';

export const LANGUAGE_STORAGE_KEY = 'ekc-language';
export const SUPPORTED_LANGUAGES: SupportedLanguage[] = ['ar', 'fr', 'en'];

export function syncDocumentLanguage(lng: string): SupportedLanguage {
  const normalized: SupportedLanguage = SUPPORTED_LANGUAGES.includes(lng as SupportedLanguage)
    ? (lng as SupportedLanguage)
    : 'ar';
  const dir = normalized === 'ar' ? 'rtl' : 'ltr';

  if (typeof document !== 'undefined') {
    document.documentElement.lang = normalized;
    document.documentElement.dir = dir;
  }

  return normalized;
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      ar: { translation: ar },
      fr: { translation: fr },
      en: { translation: en },
    },
    fallbackLng: 'ar',
    supportedLngs: SUPPORTED_LANGUAGES,
    // Check only localStorage so the very first visit always opens in Arabic (fallbackLng: 'ar'),
    // while subsequent visits restore the user's chosen language from localStorage.
    detection: {
      order: ['localStorage'],
      lookupLocalStorage: LANGUAGE_STORAGE_KEY,
      caches: ['localStorage'],
    },
    interpolation: {
      escapeValue: false,
    },
  });

syncDocumentLanguage(i18n.resolvedLanguage || i18n.language || 'ar');

i18n.on('languageChanged', (lng) => {
  syncDocumentLanguage(lng);
});

export default i18n;
