import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import QRCodeStyling from 'qr-code-styling';
import { ArrowUpLeft, ArrowUpRight } from 'lucide-react';
import { SITE_CONFIG } from '../config';

interface JoinQrGraphicProps {
  /**
   * High internal SVG coordinate grid (`500x500`) keeps vector paths & embedded SVG emblem
   * razor-sharp when smoothly grown up to 70% of the viewport, while fitting 240x240 inline cleanly.
   */
  fluid?: boolean;
}

/**
 * Shared scannable SVG QR renderer encoding the registration route with high-contrast
 * navy finder patterns, Level H error correction, and the centered club emblem.
 */
export function JoinQrGraphic({ fluid = false }: JoinQrGraphicProps) {
  const qrContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = qrContainerRef.current;
    if (!container) return;

    container.innerHTML = '';
    const registerUrl = `${window.location.origin}${SITE_CONFIG.routes.register}`;

    const qrCode = new QRCodeStyling({
      width: 500,
      height: 500,
      type: 'svg',
      data: registerUrl,
      image: `${import.meta.env.BASE_URL}logo.svg`,
      margin: 20,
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
        imageSize: 0.25,
        margin: 10,
      },
    });

    qrCode.append(container);

    return () => {
      container.innerHTML = '';
    };
  }, []);

  return (
    <div
      ref={qrContainerRef}
      aria-hidden="true"
      className={
        fluid
          ? 'aspect-square h-full w-full overflow-hidden rounded-2xl bg-white [&>svg]:block [&>svg]:h-full [&>svg]:w-full'
          : 'flex h-[240px] w-[240px] items-center justify-center overflow-hidden rounded-2xl bg-white [&>svg]:block [&>svg]:h-full [&>svg]:w-full'
      }
    />
  );
}

interface QrCodeCardProps {
  caption: string;
  ariaLabel: string;
  onNavigateRegister: () => void;
}

export function QrCodeCard({ caption, ariaLabel, onNavigateRegister }: QrCodeCardProps) {
  const { i18n } = useTranslation();
  const isRtl = (i18n.resolvedLanguage || 'ar') === 'ar';
  const ArrowIcon = isRtl ? ArrowUpLeft : ArrowUpRight;

  return (
    <a
      href={SITE_CONFIG.routes.register}
      onClick={(e) => {
        e.preventDefault();
        onNavigateRegister();
      }}
      aria-label={ariaLabel}
      className="group inline-flex flex-col items-center rounded-3xl border border-accent/35 bg-white p-6 shadow-[0_14px_44px_rgba(240,156,65,0.22)] transition-[transform,box-shadow,border-color] duration-200 hover:scale-[1.02] hover:border-accent hover:shadow-[0_18px_52px_rgba(240,156,65,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 sm:p-8"
    >
      <JoinQrGraphic />
      <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-navy transition-colors duration-200 group-hover:text-navy-light sm:text-base">
        <span>{caption}</span>
        <ArrowIcon className="h-4 w-4 shrink-0 text-accent" strokeWidth={2} aria-hidden="true" />
      </span>
    </a>
  );
}
