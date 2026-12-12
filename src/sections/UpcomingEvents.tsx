import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { useInView, useReducedMotion, motion } from 'framer-motion';
import {
  BriefcaseBusiness,
  Building2,
  Camera,
  ChevronLeft,
  ChevronRight,
  Film,
  Laptop,
  Megaphone,
  Pause,
  Play,
  Presentation,
  Rocket,
} from 'lucide-react';
import {
  UPCOMING_EVENTS,
  type ClubEvent,
  type EventIconKey,
  type SupportedLanguage,
} from '../data/events';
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

interface EventsCarouselBodyProps {
  direction: 'rtl' | 'ltr';
  lang: SupportedLanguage;
  prefersReducedMotion: boolean;
}

function EventsCarouselBody({
  direction,
  lang,
  prefersReducedMotion,
}: EventsCarouselBodyProps) {
  const { t } = useTranslation();
  const isRtl = direction === 'rtl';
  const viewportWrapperRef = useRef<HTMLDivElement>(null);
  const arcNodeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const carouselInView = useInView(viewportWrapperRef, { once: true, amount: 0.12 });

  const [emblaRef, emblaApi] = useEmblaCarousel(
    {
      loop: true,
      align: 'center',
      direction,
    },
    prefersReducedMotion
      ? []
      : [
          Autoplay({
            delay: 4600,
            playOnInit: false,
            stopOnInteraction: false,
            stopOnMouseEnter: true,
          }),
        ]
  );

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);

  const applyArcTransforms = useCallback(() => {
    if (!emblaApi || prefersReducedMotion) return;

    const snaps = emblaApi.scrollSnapList();
    const total = snaps.length;
    if (!total) return;

    const progress = emblaApi.scrollProgress();
    const isLoop = emblaApi.internalEngine().options.loop;
    const isNarrow = typeof window !== 'undefined' && window.innerWidth < 640;

    const yDropFactor = isNarrow ? 16 : 22;
    const rotateDegPerSlide = isNarrow ? 4.5 : 5;

    for (let idx = 0; idx < total; idx++) {
      const node = arcNodeRefs.current[idx];
      if (!node) continue;

      let diff = snaps[idx] - progress;
      if (isLoop) {
        if (diff > 0.5) diff -= 1;
        if (diff < -0.5) diff += 1;
      }

      // Slide offset in [-total/2 .. +total/2]; invert sign in RTL so visual left is negative, visual right is positive
      const slideSteps = diff * total;
      const visualOffset = isRtl ? -slideSteps : slideSteps;
      const clamped = Math.max(-2.2, Math.min(2.2, visualOffset));
      const absOffset = Math.abs(clamped);

      const translateY = Math.pow(absOffset, 1.55) * yDropFactor;
      const rotate = clamped * rotateDegPerSlide;
      const opacity = Math.max(0.6, 1 - absOffset * 0.14);
      const zIndex = Math.max(1, Math.round(20 - absOffset * 5));

      node.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0) rotate(${rotate.toFixed(2)}deg)`;
      node.style.opacity = opacity.toFixed(3);
      node.style.zIndex = String(zIndex);
    }
  }, [emblaApi, isRtl, prefersReducedMotion]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;

    setScrollSnaps(emblaApi.scrollSnapList());
    onSelect();
    applyArcTransforms();

    const handleReInit = () => {
      setScrollSnaps(emblaApi.scrollSnapList());
      onSelect();
      applyArcTransforms();
    };

    emblaApi.on('select', onSelect);
    emblaApi.on('scroll', applyArcTransforms);
    emblaApi.on('reInit', handleReInit);

    const autoplay = emblaApi.plugins()?.autoplay;
    if (autoplay) {
      setIsPlaying(autoplay.isPlaying());
    }

    const handlePlay = () => setIsPlaying(true);
    const handleStop = () => setIsPlaying(false);

    emblaApi.on('autoplay:play', handlePlay);
    emblaApi.on('autoplay:stop', handleStop);

    return () => {
      emblaApi.off('select', onSelect);
      emblaApi.off('scroll', applyArcTransforms);
      emblaApi.off('reInit', handleReInit);
      emblaApi.off('autoplay:play', handlePlay);
      emblaApi.off('autoplay:stop', handleStop);
    };
  }, [emblaApi, onSelect, applyArcTransforms]);

  useEffect(() => {
    if (!emblaApi || prefersReducedMotion || !carouselInView) return;
    const autoplay = emblaApi.plugins()?.autoplay;
    if (autoplay && !autoplay.isPlaying()) {
      autoplay.play();
    }
  }, [emblaApi, carouselInView, prefersReducedMotion]);

  const scrollPrev = useCallback(() => {
    emblaApi?.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    emblaApi?.scrollNext();
  }, [emblaApi]);

  const scrollTo = useCallback(
    (index: number) => {
      emblaApi?.scrollTo(index);
    },
    [emblaApi]
  );

  const toggleAutoplay = useCallback(() => {
    const autoplay = emblaApi?.plugins()?.autoplay;
    if (!autoplay) return;
    if (autoplay.isPlaying()) {
      autoplay.stop();
    } else {
      autoplay.play();
    }
  }, [emblaApi]);

  const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;
  const startOffset = isRtl ? 32 : -32;
  const endOffset = isRtl ? -32 : 32;
  const easeSmooth: [number, number, number, number] = [0.22, 1, 0.36, 1];

  const desktopControlsContent = (
    <>
      {!prefersReducedMotion ? (
        <button
          type="button"
          onClick={toggleAutoplay}
          aria-label={isPlaying ? t('events.controls.pause') : t('events.controls.play')}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/60 bg-white/40 text-navy shadow-sm transition-colors duration-200 hover:bg-white/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy"
        >
          {isPlaying ? (
            <Pause className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          )}
        </button>
      ) : null}

      <button
        type="button"
        onClick={scrollPrev}
        aria-label={t('events.controls.prev')}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/60 bg-white/40 text-navy shadow-sm transition-colors duration-200 hover:bg-white/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy"
      >
        <PrevIcon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={scrollNext}
        aria-label={t('events.controls.next')}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/60 bg-white/40 text-navy shadow-sm transition-colors duration-200 hover:bg-white/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy"
      >
        <NextIcon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
      </button>
    </>
  );

  const paginationDotsContent = scrollSnaps.map((_, idx) => {
    const active = idx === selectedIndex;
    return (
      <button
        key={idx}
        type="button"
        onClick={() => scrollTo(idx)}
        aria-label={t('events.controls.goToSlide', { index: idx + 1 })}
        aria-current={active ? 'true' : undefined}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy"
      >
        <span
          className={`h-2.5 rounded-full transition-[width,background-color] duration-200 ${
            active ? 'w-8 bg-navy' : 'w-2.5 bg-navy/35 hover:bg-navy/60'
          }`}
        />
      </button>
    );
  });

  return (
    <>
      {/* Header + Desktop Controls aligned inside max-w-content */}
      <div className="mx-auto flex max-w-content flex-col gap-5 px-4 sm:px-6 md:flex-row md:items-end md:justify-between lg:px-8">
        <div>
          <Reveal direction="start">
            <h2 className="text-balance text-2xl font-bold tracking-tight text-navy sm:text-4xl">
              {t('events.title')}
            </h2>
            <div className="mt-3.5 h-1 w-12 rounded-full bg-navy/80" aria-hidden="true" />
          </Reveal>
          <Reveal direction="start" delay={0.08}>
            <p className="mt-3.5 max-w-[60ch] text-pretty text-sm font-medium text-navy/90 sm:mt-4 sm:text-lg">
              {t('events.subtitle')}
            </p>
          </Reveal>
        </div>

        {/* Desktop Arrows + Autoplay Pause/Play */}
        {prefersReducedMotion ? (
          <div className="hidden items-center gap-2.5 md:flex">{desktopControlsContent}</div>
        ) : (
          <motion.div
            initial={{ opacity: 0, x: endOffset }}
            animate={carouselInView ? { opacity: 1, x: 0 } : { opacity: 0, x: endOffset }}
            transition={{ duration: 0.62, delay: 0.06, ease: easeSmooth }}
            className="hidden items-center gap-2.5 md:flex"
          >
            {desktopControlsContent}
          </motion.div>
        )}
      </div>

      {/* Full-Width Arc Carousel Track */}
      <div ref={viewportWrapperRef} className="relative mt-4 sm:mt-6">
        {/* Subtle curved arc guide line tracing the path of the cards */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 220"
          fill="none"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 top-10 h-44 w-full opacity-75 sm:top-12 sm:h-56"
        >
          <path
            d="M -60 200 Q 720 12 1500 200"
            stroke="#FFFFFF"
            strokeOpacity="0.35"
            strokeWidth="2"
            strokeDasharray="6 8"
          />
          <path
            d="M -60 218 Q 720 34 1500 218"
            stroke="#0C3165"
            strokeOpacity="0.14"
            strokeWidth="1.25"
          />
        </svg>

        <div
          className="relative z-10 overflow-hidden pb-16 pt-6 sm:pb-28 sm:pt-10"
          ref={emblaRef}
          dir={direction}
        >
          <div className="-ms-3 flex items-stretch sm:-ms-5 md:-ms-6">
            {UPCOMING_EVENTS.map((event: ClubEvent, idx: number) => {
              const IconComponent = EVENT_ICON_MAP[event.icon];
              const accessLabel =
                event.accessType === 'open'
                  ? t('events.badges.open')
                  : t('events.badges.registration');
              const isSelected = idx === selectedIndex;

              const arcCard = (
                <div
                  ref={(el) => {
                    arcNodeRefs.current[idx] = el;
                  }}
                  style={{ transformOrigin: 'center center' }}
                  className="relative h-full w-full will-change-transform"
                >
                  <article
                    className={`group relative flex h-full min-h-[272px] flex-col justify-between overflow-hidden rounded-[2rem] border bg-gradient-to-br from-white/35 via-white/25 to-white/15 p-5 text-navy transition-[border-color,box-shadow,background-color] duration-300 md:backdrop-blur-xl sm:min-h-[312px] sm:rounded-[2.25rem] sm:p-7 ${
                      isSelected
                        ? 'border-white/85 shadow-[0_24px_52px_rgba(12,49,101,0.22)]'
                        : 'border-white/45 shadow-[0_12px_28px_rgba(12,49,101,0.12)] hover:border-white/70'
                    }`}
                  >
                    {/* Curvy subtle corner arc inside each glass card */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -end-10 -top-10 h-32 w-32 rounded-full border border-white/40 bg-white/15"
                    />

                    <div className="relative z-10">
                      {/* Top row: Circular Icon + Pill Badges */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          aria-hidden="true"
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/70 bg-white/60 text-navy shadow-sm sm:h-12 sm:w-12"
                        >
                          <IconComponent className="h-5 w-5" strokeWidth={1.75} />
                        </span>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {event.featured ? (
                            <span className="inline-flex items-center rounded-full bg-navy px-3 py-1 text-xs font-semibold text-white">
                              {t('events.badges.featured')}
                            </span>
                          ) : null}
                          <span className="inline-flex items-center rounded-full border border-white/65 bg-white/65 px-3 py-1 text-xs font-semibold text-navy">
                            {event.date[lang]}
                          </span>
                        </div>
                      </div>

                      {/* Event Title & Description */}
                      <h3
                        translate={event.keepTitleUntranslated ? 'no' : undefined}
                        className="mt-4 text-balance text-base font-bold leading-snug text-navy sm:mt-5 sm:text-xl"
                      >
                        {event.title[lang]}
                      </h3>
                      <p className="mt-2 text-pretty text-sm leading-relaxed text-navy/90 sm:mt-2.5 sm:text-[15px]">
                        {event.description[lang]}
                      </p>
                    </div>

                    {/* Curvy Pill Access Badge */}
                    <div className="relative z-10 mt-5 pt-2 sm:mt-6">
                      <span
                        className={`inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-bold ${
                          event.accessType === 'open'
                            ? 'border border-white/75 bg-white/80 text-navy'
                            : 'border border-navy/20 bg-navy/10 text-navy'
                        }`}
                      >
                        {accessLabel}
                      </span>
                    </div>
                  </article>
                </div>
              );

              return (
                <div
                  key={event.id}
                  className="flex min-w-0 shrink-0 grow-0 basis-[76%] ps-3 sm:basis-[54%] sm:ps-5 md:basis-[40%] md:ps-6 lg:basis-[30%] xl:basis-[27%]"
                >
                  {!prefersReducedMotion &&
                  (idx <= 2 || idx >= UPCOMING_EVENTS.length - 2) ? (
                    <motion.div
                      className="h-full w-full"
                      initial={{
                        opacity: 0,
                        x: idx >= UPCOMING_EVENTS.length - 2 ? startOffset : idx === 0 ? 0 : endOffset,
                      }}
                      animate={
                        carouselInView
                          ? { opacity: 1, x: 0 }
                          : {
                              opacity: 0,
                              x:
                                idx >= UPCOMING_EVENTS.length - 2
                                  ? startOffset
                                  : idx === 0
                                    ? 0
                                    : endOffset,
                            }
                      }
                      transition={{ duration: 0.56, delay: idx === 0 ? 0 : 0.08, ease: easeSmooth }}
                    >
                      {arcCard}
                    </motion.div>
                  ) : (
                    <div className="h-full w-full">{arcCard}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Desktop Interactive Pagination Dots */}
      {prefersReducedMotion ? (
        <div className="mx-auto mt-2 hidden max-w-content items-center justify-center gap-0 px-4 md:flex">
          {paginationDotsContent}
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, x: startOffset }}
          animate={carouselInView ? { opacity: 1, x: 0 } : { opacity: 0, x: startOffset }}
          transition={{ duration: 0.58, delay: 0.08, ease: easeSmooth }}
          className="mx-auto mt-2 hidden max-w-content items-center justify-center gap-0 px-4 md:flex"
        >
          {paginationDotsContent}
        </motion.div>
      )}

      {/* Mobile Non-Interactive Curvy Progress Indicator */}
      <div aria-hidden="true" className="mt-1 flex items-center justify-center gap-1.5 md:hidden">
        {UPCOMING_EVENTS.map((event, idx) => {
          const active = idx === selectedIndex;
          return (
            <span
              key={event.id}
              className={`h-2 rounded-full transition-[width,background-color] duration-200 ${
                active ? 'w-7 bg-navy' : 'w-2 bg-navy/30'
              }`}
            />
          );
        })}
      </div>
    </>
  );
}

export function UpcomingEvents() {
  const { i18n } = useTranslation();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const lang = ((i18n.resolvedLanguage as SupportedLanguage) || 'ar') as SupportedLanguage;
  const direction = lang === 'ar' ? 'rtl' : 'ltr';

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

      {/* Sweeping S-curve ribbons & curved orbit rings visible behind glass cards */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 720"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="ekc-animate-drift pointer-events-none absolute inset-0 h-full w-full"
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

      {/* Zero-blur luminous radial circles behind glass cards */}
      <div
        aria-hidden="true"
        style={{
          background: 'radial-gradient(circle, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0) 70%)',
        }}
        className="ekc-animate-drift pointer-events-none absolute -top-16 start-8 h-96 w-96 rounded-full"
      />
      <div
        aria-hidden="true"
        style={{
          background: 'radial-gradient(circle, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0) 70%)',
        }}
        className="ekc-animate-drift-reverse pointer-events-none absolute bottom-10 start-1/3 h-[28rem] w-[28rem] rounded-full"
      />
      <div
        aria-hidden="true"
        style={{
          background: 'radial-gradient(circle, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0) 70%)',
        }}
        className="ekc-animate-drift pointer-events-none absolute -end-12 top-24 h-96 w-96 rounded-full"
      />

      {/* Top Organic Wave Transition (from Activities #FFFFFF into Orange) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="relative z-10 -mt-px block h-12 w-full sm:h-16 lg:h-24"
      >
        <path
          d="M0,0 L1440,0 L1440,36 C1200,112 960,12 700,62 C440,112 220,16 0,74 Z"
          fill="#FFFFFF"
        />
      </svg>

      {/* Main Content Frame */}
      <div className="relative z-10 w-full py-10 sm:py-14 lg:py-16">
        <EventsCarouselBody
          key={direction}
          direction={direction}
          lang={lang}
          prefersReducedMotion={prefersReducedMotion}
        />
      </div>

      {/* Bottom Organic Wave Transition (from Orange into FAQ #E8EEF7) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="relative z-10 -mb-px block h-12 w-full sm:h-16 lg:h-24"
      >
        <path
          d="M0,44 C260,110 520,10 780,62 C1040,114 1250,24 1440,66 L1440,120 L0,120 Z"
          fill="#E8EEF7"
        />
      </svg>
    </section>
  );
}
