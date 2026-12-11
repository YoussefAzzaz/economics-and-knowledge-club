import { useEffect, useRef } from 'react';
import QRCodeStyling from 'qr-code-styling';
import { ExternalLink } from 'lucide-react';
import { SITE_CONFIG } from '../config';

interface QrCodeCardProps {
  caption: string;
  ariaLabel: string;
}

export function QrCodeCard({ caption, ariaLabel }: QrCodeCardProps) {
  const qrContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = qrContainerRef.current;
    if (!container) return;

    container.innerHTML = '';

    const qrCode = new QRCodeStyling({
      width: 232,
      height: 232,
      type: 'svg',
      data: SITE_CONFIG.registrationFormUrl,
      image: `${import.meta.env.BASE_URL}logo.png`,
      margin: 6,
      qrOptions: {
        errorCorrectionLevel: 'H',
      },
      dotsOptions: {
        type: 'rounded',
        gradient: {
          type: 'linear',
          rotation: Math.PI / 4,
          colorStops: [
            { offset: 0, color: '#0C3165' },
            { offset: 1, color: '#1E4F8F' },
          ],
        },
      },
      cornersSquareOptions: {
        type: 'extra-rounded',
        color: '#F09C41',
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
        imageSize: 0.38,
        margin: 2,
      },
    });

    qrCode.append(container);

    return () => {
      container.innerHTML = '';
    };
  }, []);

  return (
    <a
      href={SITE_CONFIG.registrationFormUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel}
      className="group inline-flex flex-col items-center rounded-3xl border border-accent/35 bg-white p-6 shadow-[0_14px_44px_rgba(240,156,65,0.22)] transition-[transform,box-shadow,border-color] duration-200 hover:scale-[1.02] hover:border-accent hover:shadow-[0_18px_52px_rgba(240,156,65,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 sm:p-8"
    >
      <div
        ref={qrContainerRef}
        aria-hidden="true"
        className="flex h-[232px] w-[232px] items-center justify-center overflow-hidden rounded-2xl bg-white"
      />
      <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-navy transition-colors duration-200 group-hover:text-navy-light sm:text-base">
        <span>{caption}</span>
        <ExternalLink className="h-4 w-4 shrink-0 text-accent" strokeWidth={2} aria-hidden="true" />
      </span>
    </a>
  );
}
