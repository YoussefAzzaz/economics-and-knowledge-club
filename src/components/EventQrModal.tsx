import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import QRCodeStyling from 'qr-code-styling';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  QrCode,
  X,
} from 'lucide-react';
import { getEventAbsoluteUrl } from '../config';
import type { ClubEvent, SupportedLanguage } from '../data/events';

interface EventQrModalProps {
  event: ClubEvent;
  onClose: () => void;
}

function buildEventQrInstance(url: string, size: number, type: 'svg' | 'canvas' = 'svg') {
  return new QRCodeStyling({
    width: size,
    height: size,
    type,
    data: url,
    image: `${import.meta.env.BASE_URL}logo.svg`,
    margin: Math.round(size * 0.065),
    qrOptions: {
      errorCorrectionLevel: 'H',
    },
    dotsOptions: {
      type: 'rounded',
      color: '#0C3165',
    },
    cornersSquareOptions: {
      type: 'extra-rounded',
      color: '#0C3165',
    },
    cornersDotOptions: {
      type: 'dot',
      color: '#0C3165',
    },
    backgroundOptions: {
      color: '#FFFFFF',
    },
    imageOptions: {
      crossOrigin: 'anonymous',
      hideBackgroundDots: true,
      imageSize: 0.2,
      margin: Math.round(size * 0.012),
    },
  });
}

export function EventQrModal({ event, onClose }: EventQrModalProps) {
  const { t, i18n } = useTranslation();
  const lang = ((i18n.resolvedLanguage || 'ar').slice(0, 2) as SupportedLanguage) || 'ar';
  const qrContainerRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState<'png' | 'svg' | null>(null);

  const directUrl = getEventAbsoluteUrl(event.id);
  const isOpenForRegistration = event.status === 'open_for_registration';
  const isFinished = event.status === 'finished';

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  useEffect(() => {
    const container = qrContainerRef.current;
    if (!container) return;
    container.innerHTML = '';

    const qrCode = buildEventQrInstance(directUrl, 520);
    qrCode.append(container);

    return () => {
      container.innerHTML = '';
    };
  }, [directUrl]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(directUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback copy via temporary input
      const input = document.createElement('input');
      input.value = directUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleDownload = async (ext: 'png' | 'svg') => {
    if (downloading) return;
    setDownloading(ext);
    try {
      const exportQr = buildEventQrInstance(
        directUrl,
        ext === 'png' ? 1200 : 600,
        ext === 'png' ? 'canvas' : 'svg'
      );
      await exportQr.download({
        name: `ekc-event-${event.id}-qr`,
        extension: ext,
      });
    } finally {
      setDownloading(null);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-qr-modal-title"
      className="fixed inset-0 z-[85] flex items-center justify-center bg-navy/65 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-navy/15 bg-white shadow-[0_28px_80px_rgba(12,49,101,0.38)]"
      >
        {/* Header */}
        <div className="relative shrink-0 bg-gradient-to-br from-navy via-navy to-navy-light px-5 py-5 text-white sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white"
              >
                <QrCode className="h-5 w-5" strokeWidth={2} />
              </span>
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${
                  isOpenForRegistration
                    ? 'bg-accent text-navy'
                    : 'border border-white/30 bg-white/15 text-white'
                }`}
              >
                {isOpenForRegistration
                  ? t('events.badges.openForRegistration')
                  : isFinished
                    ? t('events.badges.finished')
                    : t('events.badges.upcoming')}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t('dashboard.modal.close')}
              className="inline-flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </button>
          </div>

          <p className="mt-3 text-xs font-semibold text-white/80">
            {t('dashboard.events.qr.modalSubtitle')}
          </p>
          <h2
            id="event-qr-modal-title"
            translate={event.keepTitleUntranslated ? 'no' : undefined}
            className="mt-1 break-words text-balance text-lg font-bold leading-snug text-white sm:text-xl"
          >
            {event.title[lang]}
          </h2>
        </div>

        {/* Body */}
        <div className="ekc-scrollbar flex-1 space-y-4 overflow-y-auto overflow-x-hidden p-5 sm:p-6">
          {/* Scannable QR Preview Card */}
          <div className="flex flex-col items-center rounded-3xl border border-accent/40 bg-navy-tint/35 p-5">
            <div
              ref={qrContainerRef}
              aria-label={t('dashboard.events.qr.qrAriaLabel', { title: event.title[lang] })}
              className="flex h-[240px] w-[240px] items-center justify-center overflow-hidden rounded-2xl border border-navy/10 bg-white p-2 shadow-[0_12px_32px_rgba(12,49,101,0.12)] sm:h-[264px] sm:w-[264px] [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
            />
            <p className="mt-3 text-center text-xs font-semibold text-navy">
              {t('dashboard.events.qr.scanHint')}
            </p>
          </div>

          {/* Direct Link + Copy */}
          <div>
            <label
              htmlFor="event-direct-link"
              className="mb-1.5 block text-xs font-bold text-navy"
            >
              {t('dashboard.events.qr.directLinkLabel')}
            </label>
            <div className="flex items-center gap-2">
              <input
                id="event-direct-link"
                type="text"
                readOnly
                dir="ltr"
                value={directUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="min-h-[44px] min-w-0 flex-1 select-text truncate rounded-xl border border-navy/15 bg-navy-tint/30 px-3 py-2 text-xs font-medium text-navy focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              />
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-navy/15 bg-navy px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-accent" strokeWidth={2.4} aria-hidden="true" />
                    <span>{t('dashboard.events.qr.copied')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    <span>{t('dashboard.events.qr.copyLink')}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Download PNG / SVG + Open Form */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={downloading !== null}
              onClick={() => void handleDownload('png')}
              className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-accent px-3.5 py-2.5 text-xs font-bold text-navy shadow-sm transition-colors hover:bg-accent/90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-sm"
            >
              <Download className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
              <span>{t('dashboard.events.qr.downloadPng')}</span>
            </button>

            <button
              type="button"
              disabled={downloading !== null}
              onClick={() => void handleDownload('svg')}
              className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-navy/15 bg-navy-tint/60 px-3.5 py-2.5 text-xs font-bold text-navy transition-colors hover:bg-navy hover:text-white disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-sm"
            >
              <Download className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
              <span>{t('dashboard.events.qr.downloadSvg')}</span>
            </button>
          </div>

          <a
            href={directUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-navy/15 bg-white px-4 py-2.5 text-xs font-bold text-navy transition-colors hover:bg-navy-tint/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-sm"
          >
            <ExternalLink className="h-4 w-4 shrink-0 text-navy-light" strokeWidth={2} aria-hidden="true" />
            <span>{t('dashboard.events.qr.openDirectPage')}</span>
          </a>
        </div>
      </div>
    </div>,
    document.body
  );
}
