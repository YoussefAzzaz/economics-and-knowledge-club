interface BrandLogoProps {
  alt: string;
  size?: 'sm' | 'md' | 'lg';
  surface?: 'onDark' | 'onLight';
  priority?: boolean;
}

const SIZE_MAP = {
  sm: {
    box: 'h-10 w-10 rounded-xl',
    px: 40,
  },
  md: {
    box: 'h-11 w-11 rounded-xl',
    px: 44,
  },
  lg: {
    box: 'h-20 w-20 sm:h-24 sm:w-24 rounded-2xl',
    px: 96,
  },
} as const;

export function BrandLogo({
  alt,
  size = 'md',
  surface = 'onLight',
  priority = false,
}: BrandLogoProps) {
  const dims = SIZE_MAP[size];
  const ringClass =
    surface === 'onDark'
      ? 'bg-white shadow-[0_4px_16px_rgba(12,49,101,0.22)] ring-1 ring-white/30'
      : 'bg-white ring-1 ring-navy/10 shadow-[0_2px_8px_rgba(12,49,101,0.06)]';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${dims.box} ${ringClass}`}
    >
      <img
        src={`${import.meta.env.BASE_URL}logo.png`}
        alt={alt}
        width={dims.px}
        height={dims.px}
        fetchPriority={priority ? 'high' : undefined}
        loading={priority ? undefined : 'lazy'}
        decoding="async"
        className="h-full w-full scale-[1.48] object-cover select-none"
      />
    </span>
  );
}
