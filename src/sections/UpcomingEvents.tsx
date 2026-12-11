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
  const carouselInView = useInView(viewportWrapperRef, { once: false, amount: 0.1 });

  const [emblaRef, emblaApi] = useEmblaCarousel(
    {
      loop: true,
      align: 'start',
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

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;

    setScrollSnaps(emblaApi.scrollSnapList());
    onSelect();
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);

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
      emblaApi.off('reInit', onSelect);
      emblaApi.off('autoplay:play', handlePlay);
      emblaApi.off('autoplay:stop', handleStop);
    };
  }, [emblaApi, onSelect]);

  useEffect(() => {
    if (!emblaApi || prefersReducedMotion) return;
    const autoplay = emblaApi.plugins()?.autoplay;
    if (!autoplay) return;

    if (carouselInView && !autoplay.isPlaying()) {
      autoplay.play();
    } else if (!carouselInView && autoplay.isPlaying()) {
      autoplay.stop();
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
  const startOffset = isRtl ? 44 : -44;
  const endOffset = isRtl ? -44 : 44;
  const easeSmooth: [number, number, number, number] = [0.22, 1, 0.36, 1];

  const desktopControlsContent = (
    <>
      {!prefersReducedMotion ? (
        <button
          type="button"
          onClick={toggleAutoplay}
          aria-label={isPlaying ? t('events.controls.pause') : t('events.controls.play')}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/50 bg-white/30 text-navy backdrop-blur-md transition-colors duration-200 hover:bg-white/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy"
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
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/50 bg-white/30 text-navy backdrop-blur-md transition-colors duration-200 hover:bg-white/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy"
      >
        <PrevIcon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={scrollNext}
        aria-label={t('events.controls.next')}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/50 bg-white/30 text-navy backdrop-blur-md transition-colors duration-200 hover:bg-white/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy"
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
            active ? 'w-8 bg-navy' : 'w-2.5 bg-navy/30 hover:bg-navy/55'
          }`}
        />
      </button>
    );
  });

  return (
    <>
      {/* Header + Desktop Controls */}
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <Reveal direction="start">
            <h2 className="text-balance text-2xl font-bold tracking-tight text-navy sm:text-4xl">
              {t('events.title')}
            </h2>
          </Reveal>
          <Reveal direction="start" delay={0.08}>
            <p className="mt-2.5 max-w-[60ch] text-pretty text-sm font-medium text-navy/90 sm:mt-3 sm:text-lg">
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
            transition={{ duration: 0.8, delay: 0.08, ease: easeSmooth }}
            className="hidden items-center gap-2.5 md:flex"
          >
            {desktopControlsContent}
          </motion.div>
        )}
      </div>

      {/* Embla Viewport */}
      <div ref={viewportWrapperRef} className="mt-7 sm:mt-10">
        <div className="overflow-hidden py-4 -my-4" ref={emblaRef} dir={direction}>
          <div className="-ms-3 flex items-start sm:-ms-4 md:-ms-6 md:items-stretch">
            {UPCOMING_EVENTS.map((event: ClubEvent, idx: number) => {
              const IconComponent = EVENT_ICON_MAP[event.icon];
              const accessLabel =
                event.accessType === 'open'
                  ? t('events.badges.open')
                  : t('events.badges.registration');

              const cardElement = (
                <article className="flex h-full flex-col justify-between rounded-2xl border border-white/40 bg-white/20 p-4 text-navy shadow-[0_10px_32px_rgba(12,49,101,0.1)] backdrop-blur-xl transition-[background-color,border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-white/60 hover:bg-white/30 sm:rounded-3xl sm:p-7">
                  <div>
                    {/* Top row: Icon + Date/Featured badges */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        aria-hidden="true"
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/50 bg-white/45 text-navy sm:h-12 sm:w-12 sm:rounded-2xl"
                      >
                        <IconComponent className="h-5 w-5" strokeWidth={1.75} />
                      </span>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {event.featured ? (
                          <span className="inline-flex items-center rounded-full bg-navy px-2.5 py-1 text-xs font-semibold text-white sm:px-3">
                            {t('events.badges.featured')}
                          </span>
                        ) : null}
                        <span className="inline-flex items-center rounded-full border border-white/60 bg-white/60 px-2.5 py-1 text-xs font-semibold text-navy sm:px-3">
                          {event.date[lang]}
                        </span>
                      </div>
                    </div>

                    {/* Event Title & Description */}
                    <h3
                      translate={event.keepTitleUntranslated ? 'no' : undefined}
                      className="mt-3.5 text-balance text-base font-bold leading-snug text-navy sm:mt-5 sm:text-xl"
                    >
                      {event.title[lang]}
                    </h3>
                    <p className="mt-2 text-pretty text-sm leading-relaxed text-navy/90 sm:mt-2.5 sm:text-[15px]">
                      {event.description[lang]}
                    </p>
                  </div>

                  {/* Access Badge */}
                  <div className="mt-4 pt-1 sm:mt-6 sm:pt-2">
                    <span
                      className={`inline-flex items-center rounded-xl px-3 py-1.5 text-xs font-bold sm:px-3.5 ${
                        event.accessType === 'open'
                          ? 'border border-white/65 bg-white/70 text-navy'
                          : 'border border-navy/20 bg-navy/10 text-navy'
                      }`}
                    >
                      {accessLabel}
                    </span>
                  </div>
                </article>
              );

              return (
                <div
                  key={event.id}
                  className="min-w-0 shrink-0 grow-0 basis-[87%] ps-3 sm:basis-[72%] sm:ps-4 md:basis-1/2 md:ps-6 lg:basis-1/3"
                >
                  {!prefersReducedMotion && idx < 3 ? (
                    <motion.div
                      className="h-full"
                      initial={{
                        opacity: 0,
                        x: idx % 2 === 0 ? startOffset : endOffset,
                        scale: 0.96,
                      }}
                      animate={
                        carouselInView
                          ? { opacity: 1, x: 0, scale: 1 }
                          : {
                              opacity: 0,
                              x: idx % 2 === 0 ? startOffset : endOffset,
                              scale: 0.96,
                            }
                      }
                      transition={{ duration: 0.85, delay: idx * 0.08, ease: easeSmooth }}
                    >
                      {cardElement}
                    </motion.div>
                  ) : (
                    cardElement
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Desktop Pagination Dots */}
      {prefersReducedMotion ? (
        <div className="mt-7 hidden items-center justify-center gap-0 md:flex">
          {paginationDotsContent}
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, x: startOffset }}
          animate={carouselInView ? { opacity: 1, x: 0 } : { opacity: 0, x: startOffset }}
          transition={{ duration: 0.8, delay: 0.12, ease: easeSmooth }}
          className="mt-7 hidden items-center justify-center gap-0 md:flex"
        >
          {paginationDotsContent}
        </motion.div>
      )}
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
      className="scroll-mt-24 overflow-x-clip bg-white px-2.5 py-8 sm:px-6 sm:py-14 lg:px-8"
    >
      <div className="relative mx-auto max-w-showcase overflow-hidden rounded-3xl bg-accent px-4 py-9 shadow-[0_20px_54px_rgba(240,156,65,0.25)] sm:rounded-[2.5rem] sm:px-10 sm:py-16 lg:px-14 lg:py-20">
        {/* Soft palette-compliant depth wash + slowly drifting blurred circles behind glass cards */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/15 via-transparent to-navy/15"
        />
        <motion.div
          aria-hidden="true"
          animate={prefersReducedMotion ? undefined : { x: [0, 28, 0], y: [0, 18, 0] }}
          transition={prefersReducedMotion ? undefined : { duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-20 start-10 h-72 w-72 rounded-full bg-white/45 blur-3xl"
        />
        <motion.div
          aria-hidden="true"
          animate={prefersReducedMotion ? undefined : { x: [0, -24, 0], y: [0, -18, 0] }}
          transition={prefersReducedMotion ? undefined : { duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -bottom-24 start-1/3 h-80 w-80 rounded-full bg-navy/15 blur-3xl"
        />
        <motion.div
          aria-hidden="true"
          animate={prefersReducedMotion ? undefined : { x: [0, -22, 0], y: [0, 22, 0] }}
          transition={prefersReducedMotion ? undefined : { duration: 20, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -end-16 top-16 h-72 w-72 rounded-full bg-white/40 blur-3xl"
        />

        <div className="relative z-10">
          <EventsCarouselBody
            key={direction}
            direction={direction}
            lang={lang}
            prefersReducedMotion={prefersReducedMotion}
          />
        </div>
      </div>
    </section>
  );
}
