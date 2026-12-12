import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { useTranslation } from 'react-i18next';
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  useVelocity,
  type AnimationPlaybackControls,
  type MotionValue,
} from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpLeft,
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  Camera,
  Film,
  Laptop,
  Megaphone,
  Pause,
  Play,
  Presentation,
  Rocket,
} from 'lucide-react';
import {
  formatEventDateLabel,
  type ClubEvent,
  type EventIconKey,
  type SupportedLanguage,
} from '../data/events';
import { fetchEventsFromSheet, getCachedEvents, type EventsSyncMode } from '../services/eventsApi';
import { EventDetailModal, type EventCardOriginRect } from '../components/EventDetailModal';
import { Reveal } from '../components/Reveal';

const EVENT_ICON_MAP: Record<EventIconKey, typeof BriefcaseBusiness> = {
  briefcase: BriefcaseBusiness,
  rocket: Rocket,
  film: Film,
  camera: Camera,
  laptop: Laptop,
  megaphone: Megaphone,
  building: Building2,
  presentation: Presentation,
};

/**
 * 3D cylindrical ring spline waypoints sampled via Catmull-Rom interpolation
 * matching the spin-ring-stats spatial feel:
 * - x, z in multiples of card width
 * - turn in Y-axis degrees
 * - fade in opacity
 * - stretch in horizontal compensating scaleX
 */
const RING_CURVE = {
  x: [0, 0.56, 1.02, 1.36, 1.62, 1.78],
  z: [0, -0.28, -0.62, -1.0, -1.35, -1.6],
  turn: [0, 34, 56, 72, 82, 88],
  fade: [1, 1, 1, 0.97, 0.85, 0],
  stretch: [1, 1, 1, 1.06, 1.18, 1.3],
} as const;

const RING_EASE: [number, number, number, number] = [0.08, 0.82, 0.17, 1];
const DRAG_SNAP_EASE: [number, number, number, number] = [0.2, 0.8, 0.2, 1];

// Subtle SVG fractal grain texture from the reference ring card (pure monochrome overlay)
const CARD_GRAIN_BG = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='280' height='280'><filter id='g' x='0' y='0'><feTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='2' seed='4' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/><feComponentTransfer><feFuncR type='discrete' tableValues='0 0 1 1'/><feFuncG type='discrete' tableValues='0 0 1 1'/><feFuncB type='discrete' tableValues='0 0 1 1'/><feFuncA type='discrete' tableValues='0 1 0 1'/></feComponentTransfer></filter><rect width='100%' height='100%' filter='url(#g)'/></svg>"
)}")`;

const CARD_LIGHTING = [
  {
    glow: 'radial-gradient(circle at 86% 14%, rgba(255,255,255,0.52), transparent 55%)',
    base: 'linear-gradient(155deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.26) 52%, rgba(232,238,247,0.18) 100%)',
  },
  {
    glow: 'radial-gradient(circle at 18% 16%, rgba(255,255,255,0.48), transparent 52%)',
    base: 'linear-gradient(200deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.24) 56%, rgba(255,255,255,0.16) 100%)',
  },
  {
    glow: 'linear-gradient(64deg, transparent 28%, rgba(255,255,255,0.36) 48%, transparent 66%)',
    base: 'linear-gradient(148deg, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0.24) 60%, rgba(232,238,247,0.16) 100%)',
  },
  {
    glow: 'linear-gradient(24deg, rgba(255,255,255,0.32) 0%, transparent 44%)',
    base: 'linear-gradient(184deg, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0.22) 64%, rgba(255,255,255,0.15) 100%)',
  },
  {
    glow: 'linear-gradient(135deg, transparent 36%, rgba(255,255,255,0.34) 56%, transparent 74%)',
    base: 'linear-gradient(196deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.24) 54%, rgba(232,238,247,0.16) 100%)',
  },
  {
    glow: 'linear-gradient(320deg, rgba(255,255,255,0.32) 0%, transparent 48%)',
    base: 'linear-gradient(170deg, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0.23) 60%, rgba(255,255,255,0.16) 100%)',
  },
  {
    glow: 'linear-gradient(48deg, transparent 25%, rgba(255,255,255,0.32) 48%, transparent 68%)',
    base: 'linear-gradient(155deg, rgba(255,255,255,0.39) 0%, rgba(255,255,255,0.24) 66%, rgba(232,238,247,0.16) 100%)',
  },
  {
    glow: 'linear-gradient(215deg, rgba(255,255,255,0.32) 0%, transparent 45%)',
    base: 'linear-gradient(190deg, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0.23) 68%, rgba(255,255,255,0.16) 100%)',
  },
] as const;

function sampleCurveAlong(samples: readonly number[], dist: number): number {
  const r = Math.max(0, Math.min(samples.length - 1, dist * 2));
  const i = Math.min(samples.length - 2, Math.floor(r));
  const t = r - i;
  const p0 = samples[Math.max(0, i - 1)];
  const p1 = samples[i];
  const p2 = samples[i + 1];
  const p3 = samples[Math.min(samples.length - 1, i + 2)];
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function wrapIndex(value: number, count: number): number {
  return ((value % count) + count) % count;
}

interface SpinRingEventCardProps {
  event: ClubEvent;
  index: number;
  count: number;
  ring: MotionValue<number>;
  velocity: MotionValue<number>;
  width: number;
  height: number;
  dirMul: 1 | -1;
  lang: SupportedLanguage;
  isFront: boolean;
  isVisibleSide: boolean;
  prefersReducedMotion: boolean;
  isCompactViewport: boolean;
  onPick: (rect: EventCardOriginRect) => void;
}

const SpinRingEventCard = memo(function SpinRingEventCard({
  event,
  index,
  count,
  ring,
  velocity,
  width,
  height,
  dirMul,
  lang,
  isFront,
  isVisibleSide,
  prefersReducedMotion,
  isCompactViewport,
  onPick,
}: SpinRingEventCardProps) {
  const { t } = useTranslation();
  const IconComponent = EVENT_ICON_MAP[event.icon];
  const lighting = CARD_LIGHTING[index % CARD_LIGHTING.length];
  const cullThreshold = isCompactViewport ? 1.75 : 2.55;

  const relOffset = useTransform(ring, (r) => wrapIndex(index - r + count / 2, count) - count / 2);

  const transform = useTransform(relOffset, (offset) => {
    const abs = Math.abs(offset);
    if (abs > cullThreshold + 0.15) {
      return 'translate3d(-50%, -50%, -400px) scale3d(0.7, 0.7, 1)';
    }
    const sign = offset === 0 ? 0 : offset < 0 ? -dirMul : dirMul;
    const xPx = sign * sampleCurveAlong(RING_CURVE.x, abs) * width;
    const zPx = sampleCurveAlong(RING_CURVE.z, abs) * width;
    const rotateY = -sign * sampleCurveAlong(RING_CURVE.turn, abs);
    const stretch = sampleCurveAlong(RING_CURVE.stretch, abs);
    return `translate3d(calc(-50% + ${xPx.toFixed(1)}px), -50%, ${zPx.toFixed(1)}px) rotateY(${rotateY.toFixed(1)}deg) scaleX(${stretch.toFixed(3)})`;
  });

  const opacity = useTransform(relOffset, (offset) => {
    const abs = Math.abs(offset);
    if (abs > cullThreshold) return 0;
    return Math.max(0, Math.min(1, sampleCurveAlong(RING_CURVE.fade, abs)));
  });

  const visibility = useTransform(relOffset, (offset) =>
    Math.abs(offset) > cullThreshold ? 'hidden' : 'visible'
  );

  const zIndex = useTransform(relOffset, (offset) =>
    Math.max(1, Math.round(50 - Math.abs(offset) * 10))
  );

  const filter = useTransform([relOffset, velocity], ([rel, vel]: number[]) => {
    if (prefersReducedMotion || isCompactViewport) return 'none';
    const blurPx = Math.min(4.5, Math.abs(vel) * (0.35 + Math.abs(rel)) * 1.05);
    return blurPx < 0.35 ? 'none' : `blur(${blurPx.toFixed(2)}px)`;
  });

  const accessLabel =
    event.accessType === 'open' ? t('events.badges.open') : t('events.badges.registration');
  const dateLabel = formatEventDateLabel(event, lang);
  const isOpenForRegistration = event.status === 'open_for_registration';
  const ActionArrow = lang === 'ar' ? ArrowUpLeft : ArrowUpRight;

  // On mobile, use a richer pre-composited frosted surface instead of live backdrop-blur-xl
  // so 3D swipes stay locked at 60fps with zero GPU framebuffer readbacks.
  const cardBackground = isCompactViewport
    ? `${lighting.glow}, linear-gradient(155deg, rgba(255,255,255,0.62) 0%, rgba(255,255,255,0.44) 55%, rgba(232,238,247,0.36) 100%)`
    : `${lighting.glow}, ${lighting.base}`;

  return (
    <motion.article
      onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        onPick({
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
        });
      }}
      aria-hidden={!isFront}
      style={{
        width,
        height,
        transform,
        opacity,
        visibility,
        zIndex,
        filter: isCompactViewport || prefersReducedMotion ? undefined : filter,
        backgroundImage: cardBackground,
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
        willChange: isVisibleSide ? 'transform, opacity' : 'auto',
        contain: 'layout style paint',
        pointerEvents: isVisibleSide ? 'auto' : 'none',
      }}
      className={`group absolute left-0 top-0 cursor-pointer overflow-hidden rounded-[22px] border text-navy md:backdrop-blur-xl md:transition-[border-color,box-shadow] md:duration-300 sm:rounded-[26px] ${
        isFront
          ? 'border-white/90 shadow-[0_12px_26px_rgba(12,49,101,0.16)] md:shadow-[0_24px_56px_rgba(12,49,101,0.22)] md:ring-1 md:ring-white/50 md:hover:border-white md:hover:shadow-[0_28px_64px_rgba(12,49,101,0.28)]'
          : 'border-white/55 shadow-[0_8px_18px_rgba(12,49,101,0.1)] md:border-white/50 md:shadow-[0_12px_30px_rgba(12,49,101,0.12)] md:hover:border-white/80'
      }`}
    >
      {/* Tactile frosted micro-grain overlay (desktop only — avoids mobile SVG turbulence repaint) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden mix-blend-overlay md:block"
        style={{ backgroundImage: CARD_GRAIN_BG, backgroundSize: '140px 140px', opacity: 0.08 }}
      />

      {/* Curvy subtle corner arc inside each frosted glass card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -end-10 -top-10 h-32 w-32 rounded-full border border-white/45 bg-white/15"
      />

      <div className="relative flex h-full flex-col p-4 sm:p-5">
        {/* Top bar: Circular Icon + Single-Row Status & Date Pills */}
        <div className="flex shrink-0 items-center justify-between gap-2">
          <span
            aria-hidden="true"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/75 bg-white/65 text-navy shadow-sm sm:h-10 sm:w-10"
          >
            <IconComponent className="h-[18px] w-[18px] sm:h-5 sm:w-5" strokeWidth={1.75} />
          </span>

          <div className="flex min-w-0 items-center justify-end gap-1.5">
            {isOpenForRegistration ? (
              <span className="inline-flex min-w-0 items-center rounded-full bg-navy px-2.5 py-0.5 text-[10.5px] font-bold text-white sm:px-2.5 sm:py-1 sm:text-[11px]">
                <span className="truncate">{t('events.badges.openForRegistration')}</span>
              </span>
            ) : event.featured ? (
              <span className="inline-flex min-w-0 items-center rounded-full bg-navy px-2.5 py-0.5 text-[10.5px] font-semibold text-white sm:px-2.5 sm:py-1 sm:text-[11px]">
                <span className="truncate">{t('events.badges.featured')}</span>
              </span>
            ) : null}
            <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-white/70 bg-white/70 px-2.5 py-0.5 text-[10.5px] font-semibold text-navy sm:px-2.5 sm:py-1 sm:text-[11px]">
              {dateLabel}
            </span>
          </div>
        </div>

        {/* Middle text zone: strictly bounded so long titles/descriptions can never overlap the footer */}
        <div className="min-h-0 flex-1 overflow-hidden pt-3 sm:pt-3.5">
          <h3
            translate={event.keepTitleUntranslated ? 'no' : undefined}
            className="line-clamp-2 break-words text-[15.5px] font-bold leading-snug text-navy sm:text-[17px]"
          >
            {event.title[lang]}
          </h3>
          <p className="mt-1.5 line-clamp-3 break-words text-[12.5px] leading-relaxed text-navy/90 sm:mt-2 sm:text-[13.5px]">
            {event.description[lang]}
          </p>
        </div>

        {/* Bottom row: frosted divider sheen + Access Badge + Click Hint */}
        <div className="shrink-0 pt-2.5">
          <div
            aria-hidden="true"
            className="mb-2.5 h-px w-full bg-gradient-to-r from-navy/15 via-navy/5 to-transparent"
          />
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex min-w-0 items-center rounded-full px-2.5 py-1 text-[10.5px] font-bold sm:px-3 sm:py-1 sm:text-[11.5px] ${
                event.accessType === 'open'
                  ? 'border border-white/80 bg-white/85 text-navy'
                  : 'border border-navy/25 bg-navy/10 text-navy'
              }`}
            >
              <span className="truncate">{accessLabel}</span>
            </span>

            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-bold text-navy transition-transform duration-200 group-hover:translate-x-0.5 sm:text-xs">
              <span>
                {isOpenForRegistration
                  ? t('events.cardAction.register')
                  : t('events.cardAction.details')}
              </span>
              <ActionArrow className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} aria-hidden="true" />
            </span>
          </div>
        </div>
      </div>
    </motion.article>
  );
});

interface EventsSpinRingBodyProps {
  events: ClubEvent[];
  direction: 'rtl' | 'ltr';
  lang: SupportedLanguage;
  prefersReducedMotion: boolean;
  isModalOpen: boolean;
  onOpenEvent: (event: ClubEvent, originRect: EventCardOriginRect) => void;
}

function EventsSpinRingBody({
  events,
  direction,
  lang,
  prefersReducedMotion,
  isModalOpen,
  onOpenEvent,
}: EventsSpinRingBodyProps) {
  const { t } = useTranslation();
  const isRtl = direction === 'rtl';
  const dirMul: 1 | -1 = isRtl ? -1 : 1;
  const count = events.length;

  const stageRef = useRef<HTMLDivElement>(null);
  const stageInView = useInView(stageRef, { amount: 0.3 });

  const ring = useMotionValue(0);
  const velocity = useVelocity(ring);

  const [activeIndex, setActiveIndex] = useState(0);
  const [cardDims, setCardDims] = useState({ width: 332, height: 304 });
  const [isCompactViewport, setIsCompactViewport] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [manualInteractionTick, setManualInteractionTick] = useState(0);

  const animRef = useRef<AnimationPlaybackControls | null>(null);
  const dragRef = useRef({
    active: false,
    startX: 0,
    startRing: 0,
    moved: false,
  });

  useMotionValueEvent(ring, 'change', (latest) => {
    const snapped = wrapIndex(Math.round(latest), count);
    setActiveIndex((prev) => (prev === snapped ? prev : snapped));
  });

  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const fitStage = () => {
      const w = stageEl.clientWidth;
      if (!w) return;
      const compact = w < 768;
      setIsCompactViewport(compact);

      if (w < 640) {
        const cw = Math.round(Math.max(264, Math.min(296, w * 0.8)));
        setCardDims({ width: cw, height: Math.round(Math.max(306, Math.min(322, cw * 1.12))) });
      } else if (w < 1024) {
        const cw = Math.round(Math.max(276, Math.min(324, w * 0.4)));
        setCardDims({ width: cw, height: Math.round(Math.max(284, Math.min(308, cw * 0.98))) });
      } else {
        const cw = Math.round(Math.max(300, Math.min(344, w * 0.285)));
        setCardDims({ width: cw, height: Math.round(Math.max(288, Math.min(312, cw * 0.9))) });
      }
    };

    fitStage();
    const observer = new ResizeObserver(fitStage);
    observer.observe(stageEl);
    return () => observer.disconnect();
  }, []);

  const goToRing = useCallback(
    (target: number) => {
      animRef.current?.stop();
      if (prefersReducedMotion) {
        ring.set(target);
        return;
      }
      animRef.current = animate(ring, target, {
        duration: isCompactViewport ? 0.68 : 1.35,
        ease: RING_EASE,
      });
    },
    [prefersReducedMotion, isCompactViewport, ring]
  );

  const stepBy = useCallback(
    (delta: number) => {
      setManualInteractionTick((t) => t + 1);
      goToRing(Math.round(ring.get()) + delta);
    },
    [goToRing, ring]
  );

  useEffect(() => {
    if (prefersReducedMotion || !stageInView || isPaused || isHovering || isModalOpen || count <= 1) {
      return;
    }
    const timer = window.setInterval(() => {
      goToRing(Math.round(ring.get()) + 1);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, stageInView, isPaused, isHovering, isModalOpen, count, manualInteractionTick, goToRing, ring]);

  useEffect(() => {
    return () => animRef.current?.stop();
  }, []);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    animRef.current?.stop();
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startRing: ring.get(),
      moved: false,
    };
    setIsHovering(true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state.active) return;
    const dx = e.clientX - state.startX;
    if (Math.abs(dx) > 5 && !state.moved) {
      state.moved = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
    }
    if (state.moved) {
      ring.set(state.startRing - (dx * dirMul) / (cardDims.width * 1.1));
    }
  };

  const finishDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state.active) return;
    state.active = false;
    if (e.pointerType !== 'mouse') {
      setIsHovering(false);
    }
    if (!state.moved) return;

    setManualInteractionTick((t) => t + 1);
    const projected = ring.get() + Math.max(-2, Math.min(2, ring.getVelocity() * 0.18));
    const target = Math.round(projected);
    animRef.current?.stop();
    if (prefersReducedMotion) {
      ring.set(target);
      return;
    }
    animRef.current = animate(ring, target, {
      duration: isCompactViewport ? 0.48 : 0.85,
      ease: DRAG_SNAP_EASE,
    });
  };

  const handlePickCard = (idx: number, originRect: EventCardOriginRect) => {
    if (dragRef.current.moved) return;
    const base = Math.round(ring.get());
    let diff = wrapIndex(idx - base, count);
    if (diff > count / 2) diff -= count;
    if (diff !== 0) {
      setManualInteractionTick((t) => t + 1);
      goToRing(base + diff);
    } else if (events[idx]) {
      onOpenEvent(events[idx], originRect);
    }
  };

  const activeEvent = events[activeIndex] ?? events[0];
  const PrevArrow = isRtl ? ArrowRight : ArrowLeft;
  const NextArrow = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
      <style>{`
        .ekc-srs-btn {
          display: inline-grid;
          place-items: center;
          width: 44px;
          height: 44px;
          border-radius: 12px;
          transition: background-color 260ms, border-color 260ms;
        }
        .ekc-srs-track {
          display: grid;
          width: 18px;
          height: 18px;
          overflow: hidden;
        }
        .ekc-srs-btn .ekc-srs-a,
        .ekc-srs-btn .ekc-srs-b {
          grid-area: 1 / 1;
          transition: transform 460ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .ekc-srs-btn .ekc-srs-b {
          transform: translateX(var(--from));
        }
        .ekc-srs-btn:hover .ekc-srs-a {
          transform: translateX(var(--to));
        }
        .ekc-srs-btn:hover .ekc-srs-b {
          transform: translateX(0);
        }
        @media (prefers-reduced-motion: reduce) {
          .ekc-srs-btn .ekc-srs-a,
          .ekc-srs-btn .ekc-srs-b {
            transition: none;
          }
        }
      `}</style>

      {/* Editorial 2-Column Header inspired by spin-ring-stats */}
      <div className="mx-auto grid max-w-content gap-4 md:grid-cols-[1fr_1fr] md:items-end md:gap-8">
        <div>
          <Reveal direction="start">
            <h2 className="text-balance text-2xl font-bold tracking-tight text-navy sm:text-4xl">
              {t('events.title')}
            </h2>
            <div className="mt-3.5 h-1 w-12 rounded-full bg-navy/85" aria-hidden="true" />
          </Reveal>
        </div>

        <Reveal direction="end" delay={0.08} className="md:justify-self-end">
          <p className="max-w-[46ch] text-pretty text-sm font-medium text-navy/90 sm:text-lg">
            {t('events.subtitle')}
          </p>
        </Reveal>
      </div>

      {/* 3D Cylindrical Spin-Ring Stage */}
      <div
        ref={stageRef}
        role="region"
        aria-roledescription="carousel"
        aria-label={t('events.title')}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            stepBy(isRtl ? -1 : 1);
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            stepBy(isRtl ? 1 : -1);
          }
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') setIsHovering(true);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse' && !dragRef.current.active) {
            setIsHovering(false);
          }
        }}
        style={{
          height: cardDims.height + (isCompactViewport ? 32 : 40),
          touchAction: 'pan-y',
          perspective: cardDims.width * 3.4,
        }}
        className="relative mx-auto mt-5 cursor-grab select-none rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-offset-2 active:cursor-grabbing sm:mt-7"
      >
        {/* Soft luminous white ambient stage rim highlights above and below the 3D cylinder */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 h-24 w-[min(84%,820px)] -translate-x-1/2"
          style={{
            background:
              'radial-gradient(closest-side, rgba(255,255,255,0.45), rgba(255,255,255,0))',
            opacity: 0.55,
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/2 h-24 w-[min(84%,820px)] -translate-x-1/2"
          style={{
            background:
              'radial-gradient(closest-side, rgba(255,255,255,0.38), rgba(255,255,255,0))',
            opacity: 0.48,
          }}
        />

        {/* Centered 3D Transform Space */}
        <div
          className="absolute left-1/2 top-1/2"
          style={{ transformStyle: 'preserve-3d', width: 0, height: 0 }}
        >
          {events.map((event, idx) => {
            let cycDiff = wrapIndex(idx - activeIndex + count / 2, count) - count / 2;
            if (Math.abs(cycDiff) > count / 2) {
              cycDiff = cycDiff > 0 ? cycDiff - count : cycDiff + count;
            }
            const isFront = idx === activeIndex;
            const isVisibleSide = Math.abs(cycDiff) <= (isCompactViewport ? 1.55 : 2.15);

            return (
              <SpinRingEventCard
                key={event.id}
                event={event}
                index={idx}
                count={count}
                ring={ring}
                velocity={velocity}
                width={cardDims.width}
                height={cardDims.height}
                dirMul={dirMul}
                lang={lang}
                isFront={isFront}
                isVisibleSide={isVisibleSide}
                prefersReducedMotion={prefersReducedMotion}
                isCompactViewport={isCompactViewport}
                onPick={(rect) => handlePickCard(idx, rect)}
              />
            );
          })}
        </div>
      </div>

      {/* Centered Carousel Controls Bar (with screen-reader live active event announcement) */}
      <div className="mx-auto mt-3 flex items-center justify-center gap-2 sm:mt-4">
        <p className="sr-only" aria-live="polite">
          {activeEvent.title[lang]}
        </p>

        {!prefersReducedMotion ? (
          <button
            type="button"
            onClick={() => setIsPaused((prev) => !prev)}
            aria-label={isPaused ? t('events.controls.play') : t('events.controls.pause')}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/75 bg-white/70 text-navy shadow-sm transition-colors duration-200 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy"
          >
            {isPaused ? (
              <Play className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Pause className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            )}
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => stepBy(-1)}
          aria-label={t('events.controls.prev')}
          style={
            {
              '--to': isRtl ? '140%' : '-140%',
              '--from': isRtl ? '-140%' : '140%',
            } as React.CSSProperties
          }
          className="ekc-srs-btn border border-white/75 bg-white/70 text-navy shadow-sm hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy"
        >
          <span className="ekc-srs-track" aria-hidden="true">
            <PrevArrow className="ekc-srs-a h-[18px] w-[18px]" strokeWidth={2} />
            <PrevArrow className="ekc-srs-b h-[18px] w-[18px]" strokeWidth={2} />
          </span>
        </button>

        <button
          type="button"
          onClick={() => stepBy(1)}
          aria-label={t('events.controls.next')}
          style={
            {
              '--to': isRtl ? '-140%' : '140%',
              '--from': isRtl ? '140%' : '-140%',
            } as React.CSSProperties
          }
          className="ekc-srs-btn border border-white/75 bg-white/70 text-navy shadow-sm hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy"
        >
          <span className="ekc-srs-track" aria-hidden="true">
            <NextArrow className="ekc-srs-a h-[18px] w-[18px]" strokeWidth={2} />
            <NextArrow className="ekc-srs-b h-[18px] w-[18px]" strokeWidth={2} />
          </span>
        </button>
      </div>
    </div>
  );
}

export function UpcomingEvents() {
  const { t, i18n } = useTranslation();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const lang = ((i18n.resolvedLanguage as SupportedLanguage) || 'ar') as SupportedLanguage;
  const direction = lang === 'ar' ? 'rtl' : 'ltr';
  const [events, setEvents] = useState<ClubEvent[]>(() => getCachedEvents());
  const [syncMode, setSyncMode] = useState<EventsSyncMode>('redeploy_required');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [selectedOriginRect, setSelectedOriginRect] = useState<EventCardOriginRect | null>(null);

  useEffect(() => {
    let active = true;
    void fetchEventsFromSheet().then((result) => {
      if (active) {
        setSyncMode(result.mode);
        if (result.events.length > 0) {
          setEvents(result.events);
        }
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Finished ("done") events are excluded from the homepage carousel (reserved for future Event Highlights)
  const visibleEvents = events.filter((ev) => ev.status !== 'finished');
  const selectedEvent = selectedEventId
    ? events.find((ev) => ev.id === selectedEventId) ?? null
    : null;

  return (
    <section
      id="events"
      className="relative w-full scroll-mt-24 overflow-x-clip bg-accent"
    >
      {/* Rich Full-Width Background Theme */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(135deg, #F09C41 0%, rgba(240, 156, 65, 0.96) 60%, rgba(240, 156, 65, 0.9) 100%)',
        }}
      />

      {/* Sweeping S-curve ribbons & curved orbit rings visible behind ring cards */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 720"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="ekc-animate-drift pointer-events-none absolute inset-0 h-full w-full max-md:[animation:none]"
        preserveAspectRatio="xMidYMid slice"
      >
        <path
          d="M-120 520 C 260 350, 560 620, 960 410 C 1200 285, 1380 340, 1580 180"
          stroke="#FFFFFF"
          strokeOpacity="0.24"
          strokeWidth="2.5"
        />
        <path
          d="M-100 580 C 300 430, 620 670, 1020 470 C 1240 360, 1410 410, 1580 265"
          stroke="#0C3165"
          strokeOpacity="0.14"
          strokeWidth="1.75"
          strokeDasharray="8 10"
        />
        <path
          d="M-80 210 C 280 80, 640 310, 1040 140 C 1250 50, 1400 100, 1560 30"
          stroke="#FFFFFF"
          strokeOpacity="0.18"
          strokeWidth="2"
        />
        <circle cx="240" cy="445" r="145" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="1.5" />
        <circle cx="1180" cy="240" r="185" stroke="#0C3165" strokeOpacity="0.12" strokeWidth="1.5" />
        <circle cx="960" cy="410" r="6" fill="#FFFFFF" fillOpacity="0.55" />
        <circle cx="520" cy="495" r="5" fill="#0C3165" fillOpacity="0.3" />
      </svg>

      {/* Zero-blur luminous radial circles behind ring cards */}
      <div
        aria-hidden="true"
        style={{
          background: 'radial-gradient(circle, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0) 70%)',
        }}
        className="ekc-animate-drift pointer-events-none absolute -top-16 start-8 h-96 w-96 rounded-full max-md:[animation:none]"
      />
      <div
        aria-hidden="true"
        style={{
          background: 'radial-gradient(circle, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0) 70%)',
        }}
        className="ekc-animate-drift-reverse pointer-events-none absolute bottom-10 start-1/3 h-[28rem] w-[28rem] rounded-full max-md:[animation:none]"
      />
      <div
        aria-hidden="true"
        style={{
          background: 'radial-gradient(circle, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0) 70%)',
        }}
        className="ekc-animate-drift pointer-events-none absolute -end-12 top-24 h-96 w-96 rounded-full max-md:[animation:none]"
      />

      {/* Top Organic Wave Transition (from Activities #FFFFFF into Orange) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="relative z-10 -mt-px block h-10 w-full sm:h-14 lg:h-16"
      >
        <path
          d="M0,0 L1440,0 L1440,36 C1200,112 960,12 700,62 C440,112 220,16 0,74 Z"
          fill="#FFFFFF"
        />
      </svg>

      {/* Main Content Frame */}
      <div className="relative z-10 w-full py-6 sm:py-8">
        {visibleEvents.length > 0 ? (
          <EventsSpinRingBody
            key={`${direction}-${visibleEvents.length}`}
            events={visibleEvents}
            direction={direction}
            lang={lang}
            prefersReducedMotion={prefersReducedMotion}
            isModalOpen={Boolean(selectedEvent)}
            onOpenEvent={(ev, rect) => {
              setSelectedOriginRect(rect);
              setSelectedEventId(ev.id);
            }}
          />
        ) : (
          <div className="mx-auto max-w-content px-4 py-12 text-center sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-navy sm:text-4xl">{t('events.title')}</h2>
            <p className="mx-auto mt-3 max-w-[52ch] text-base font-medium text-navy/90">
              {t('events.subtitle')}
            </p>
          </div>
        )}
      </div>

      {/* Event Details & Conditional Inscription Modal */}
      <EventDetailModal
        event={selectedEvent}
        originRect={selectedOriginRect}
        lang={lang}
        liveBackendReady={syncMode === 'live'}
        onClose={() => setSelectedEventId(null)}
        onEventsUpdated={(nextEvents, nextMode) => {
          setEvents(nextEvents);
          setSyncMode(nextMode);
        }}
      />

      {/* Bottom Organic Wave Transition (from Orange into FAQ #E8EEF7) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="relative z-10 -mb-px block h-10 w-full sm:h-14 lg:h-16"
      >
        <path
          d="M0,44 C260,110 520,10 780,62 C1040,114 1250,24 1440,66 L1440,120 L0,120 Z"
          fill="#E8EEF7"
        />
      </svg>
    </section>
  );
}
