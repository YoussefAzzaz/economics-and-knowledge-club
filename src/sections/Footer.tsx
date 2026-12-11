import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { ExternalLink, MapPin } from 'lucide-react';
import { FaFacebookF, FaInstagram } from 'react-icons/fa6';
import { SITE_CONFIG } from '../config';
import { BrandLogo } from '../components/BrandLogo';
import { Reveal } from '../components/Reveal';

const QUICK_LINKS = [
  { key: 'home', href: '#hero' },
  { key: 'about', href: '#about' },
  { key: 'goals', href: '#goals' },
  { key: 'activities', href: '#activities' },
  { key: 'events', href: '#events' },
  { key: 'faq', href: '#faq' },
  { key: 'join', href: '#join' },
] as const;

export function Footer() {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative overflow-x-clip bg-navy pt-14 pb-10 text-white sm:pt-20">
      {/* Subtle drifting architectural aura on navy footer */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          animate={prefersReducedMotion ? undefined : { x: [0, 20, 0], y: [0, -14, 0] }}
          transition={prefersReducedMotion ? undefined : { duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-24 start-10 h-80 w-80 rounded-full bg-navy-light/35 blur-3xl"
        />
        <motion.div
          animate={prefersReducedMotion ? undefined : { x: [0, -18, 0], y: [0, 14, 0] }}
          transition={prefersReducedMotion ? undefined : { duration: 26, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-24 end-10 h-80 w-80 rounded-full bg-accent/10 blur-3xl"
        />
      </div>

      <div className="relative z-10 mx-auto max-w-content px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Club Identity & Socials */}
          <Reveal direction="start" className="lg:col-span-5">
            <div className="flex items-center gap-3.5">
              <BrandLogo alt={t('meta.logoAlt')} size="md" surface="onDark" />
              <div>
                <p className="text-lg font-bold leading-snug text-white">
                  {t('footer.clubNamePrimary')}
                </p>
                <p
                  translate="no"
                  className="text-sm font-medium text-white/75"
                >
                  {t('footer.clubNameSecondary')}
                </p>
              </div>
            </div>

            <p className="mt-5 max-w-[46ch] text-pretty text-sm text-white/80 sm:text-base">
              {t('footer.description')}
            </p>

            <div className="mt-5 flex items-start gap-2.5 text-sm text-white/85">
              <MapPin
                className="mt-1 h-4 w-4 shrink-0 text-accent"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span className="max-w-[44ch] text-pretty">{t('footer.location')}</span>
            </div>

            {/* Social Icons (orange on hover) */}
            <div className="mt-6 flex items-center gap-3">
              <a
                href={SITE_CONFIG.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t('footer.instagramLabel')}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white transition-colors duration-200 hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <FaInstagram className="h-5 w-5" aria-hidden="true" />
              </a>

              <a
                href={SITE_CONFIG.social.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t('footer.facebookLabel')}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white transition-colors duration-200 hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <FaFacebookF className="h-5 w-5" aria-hidden="true" />
              </a>
            </div>
          </Reveal>

          {/* Quick Links — 2 columns on mobile/tablet, 1 column inside the narrow middle track on desktop */}
          <div className="lg:col-span-3">
            <Reveal direction="left">
              <h2 className="text-base font-bold text-white">
                {t('footer.quickLinksTitle')}
              </h2>
            </Reveal>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 sm:gap-x-6 lg:grid-cols-1 lg:gap-x-0">
              {QUICK_LINKS.map((link, idx) => (
                <li key={link.key}>
                  <Reveal direction={idx % 2 === 0 ? 'start' : 'end'} delay={0.03} distance={28}>
                    <a
                      href={link.href}
                      className="inline-flex min-h-[44px] w-full items-center rounded-lg py-1.5 text-sm leading-snug text-white/80 transition-colors duration-150 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      {t(`nav.${link.key}`)}
                    </a>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>

          {/* Responsive Lazy-loaded Google Map */}
          <div className="lg:col-span-4">
            <Reveal direction="end">
              <h2 className="text-base font-bold text-white">
                {t('footer.mapTitle')}
              </h2>
            </Reveal>
            <Reveal direction="end" delay={0.08}>
              <div className="mt-4 overflow-hidden rounded-2xl border border-white/15 bg-navy-light/30 shadow-[0_6px_24px_rgba(0,0,0,0.18)]">
                <iframe
                  src={SITE_CONFIG.map.embedUrl}
                  title={t('footer.mapIframeTitle')}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="block h-52 w-full border-0"
                />
              </div>
            </Reveal>
            <Reveal direction="start" delay={0.1}>
              <a
                href={SITE_CONFIG.map.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2.5 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-1 -mx-1 text-sm font-medium text-white/85 transition-colors duration-150 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span>{t('footer.openInMaps')}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              </a>
            </Reveal>
          </div>
        </div>

        <Reveal
          direction="up"
          delay={0.08}
          className="mt-12 border-t border-white/10 pt-8 text-center text-sm text-white/75"
        >
          <p>{t('footer.copyright', { year: currentYear })}</p>
        </Reveal>
      </div>
    </footer>
  );
}
