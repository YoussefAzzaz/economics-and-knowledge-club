import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Camera,
  CheckCircle2,
  Film,
  Info,
  Laptop,
  MapPin,
  Megaphone,
  Presentation,
  RefreshCw,
  Rocket,
  Send,
  Ticket,
} from 'lucide-react';
import { SITE_CONFIG, toAppUrl } from '../config';
import { BrandLogo } from '../components/BrandLogo';
import { HeroBackground } from '../components/HeroBackground';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import {
  formatEventDateLabel,
  getAvailablePlaces,
  type ClubEvent,
  type EventIconKey,
  type SupportedLanguage,
} from '../data/events';
import {
  MASCARA_FACULTIES,
  OTHER_OPTION_VALUE,
  serializeFacultySpeciality,
} from '../data/mascaraUniversity';
import { YEAR_LEVEL_OPTIONS } from '../data/registrationForm';
import {
  fetchEventsFromSheet,
  getCachedEvents,
  submitEventRegistration,
  type EventsSyncMode,
} from '../services/eventsApi';
import { useSubmissionToast } from '../components/SubmissionToast';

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

interface EventRegisterPageProps {
  eventId: string;
  onNavigateHome: () => void;
}

export function EventRegisterPage({ eventId, onNavigateHome }: EventRegisterPageProps) {
  const { t, i18n } = useTranslation();
  const { showToast, updateToast } = useSubmissionToast();
  const lang = ((i18n.resolvedLanguage || 'ar').slice(0, 2) as SupportedLanguage) || 'ar';
  const isRtl = lang === 'ar';
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;

  const [events, setEvents] = useState<ClubEvent[]>(() => getCachedEvents());
  const [eventsMode, setEventsMode] = useState<EventsSyncMode>('redeploy_required');
  const [loading, setLoading] = useState<boolean>(
    () => !getCachedEvents().some((ev) => ev.id === eventId)
  );

  // Registration form fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [facultyId, setFacultyId] = useState<string>(MASCARA_FACULTIES[0].id);
  const [specialityValue, setSpecialityValue] = useState('');
  const [customSpeciality, setCustomSpeciality] = useState('');
  const [yearLevel, setYearLevel] = useState<string>(YEAR_LEVEL_OPTIONS[0].value);
  const [yearLevelOther, setYearLevelOther] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submissionState, setSubmissionState] = useState<'idle' | 'pending' | 'success' | 'error'>(
    'idle'
  );

  useEffect(() => {
    let active = true;
    fetchEventsFromSheet()
      .then((res) => {
        if (!active) return;
        setEvents(res.events);
        setEventsMode(res.mode);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [eventId]);

  const event = useMemo(
    () => events.find((ev) => ev.id === eventId) ?? null,
    [events, eventId]
  );

  useEffect(() => {
    if (event) {
      document.title = `${event.title[lang]} | ${t('meta.title')}`;
    } else {
      document.title = t('meta.title');
    }
  }, [event, lang, t]);

  const selectedFaculty = useMemo(
    () => MASCARA_FACULTIES.find((f) => f.id === facultyId) ?? MASCARA_FACULTIES[0],
    [facultyId]
  );

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!event) return;

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phoneNumber.trim();
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail);

    if (
      !cleanName ||
      !emailValid ||
      cleanPhone.length < 8 ||
      !specialityValue ||
      (specialityValue === OTHER_OPTION_VALUE && !customSpeciality.trim()) ||
      (yearLevel === 'Other' && !yearLevelOther.trim())
    ) {
      setFormError(t('events.detail.requiredError'));
      return;
    }

    const facultySpeciality = serializeFacultySpeciality(
      selectedFaculty,
      specialityValue,
      customSpeciality
    );
    const localizedTitle = event.title[lang];

    // Non-blocking submit: immediately show in-progress card + global floating loading-bar toast
    setFormError(null);
    setSubmissionState('pending');
    const toastId = showToast(
      'pending',
      t('events.detail.toast.pending', { title: localizedTitle })
    );

    void submitEventRegistration({
      payload: {
        eventId: event.id,
        eventTitle: event.title.ar || event.title.en || event.id,
        fullName: cleanName,
        email: cleanEmail,
        phoneNumber: cleanPhone,
        facultySpeciality,
        yearLevel,
        yearLevelOther: yearLevel === 'Other' ? yearLevelOther.trim() : '',
        notes: notes.trim(),
        language: lang,
      },
      liveBackendReady: eventsMode === 'live',
    })
      .then((res) => {
        setEvents(res.events);
        setEventsMode(res.mode);
        setSubmissionState('success');
        updateToast(
          toastId,
          'success',
          t('events.detail.toast.success', { title: localizedTitle }),
          6500
        );
      })
      .catch(() => {
        setSubmissionState('error');
        updateToast(
          toastId,
          'error',
          t('events.detail.toast.error', { title: localizedTitle }),
          9000
        );
      });
  };

  const IconComponent = event ? EVENT_ICON_MAP[event.icon] ?? BriefcaseBusiness : BriefcaseBusiness;
  const dateLabel = event ? formatEventDateLabel(event, lang) : '';
  const locationLabel = event ? event.location[lang] || event.location.ar : '';
  const availablePlaces = event ? getAvailablePlaces(event) : null;
  const isSeatLimited = event?.accessType === 'registration';
  const isOpenForRegistration = event?.status === 'open_for_registration';
  const isFinished = event?.status === 'finished';
  const isFull = isSeatLimited && availablePlaces !== null && availablePlaces <= 0;

  return (
    <div className="min-h-screen bg-navy-tint/35 text-body">
      {/* Top sticky header matching RegisterPage */}
      <header className="sticky top-0 z-40 border-b border-navy/10 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1000px] items-center justify-between gap-3 px-4 sm:h-20 sm:px-6">
          <a
            href={toAppUrl(SITE_CONFIG.routes.home)}
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
            className="flex min-w-0 items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <BrandLogo alt={t('nav.brandName')} size="sm" surface="onLight" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-navy sm:text-base">
                {t('nav.brandName')}
              </p>
              <p className="hidden truncate text-xs text-body/80 sm:block">
                {SITE_CONFIG.clubNameLatin}
              </p>
            </div>
          </a>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <LanguageSwitcher isScrolled={true} />
            <a
              href={toAppUrl(SITE_CONFIG.routes.home)}
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-navy/15 bg-navy-tint/50 px-3 py-2 text-xs font-bold text-navy transition-colors hover:bg-navy hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:px-4 sm:text-sm"
            >
              <BackArrow className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span className="hidden sm:inline">{t('registration.backToHome')}</span>
            </a>
          </div>
        </div>
      </header>

      {/* Subtle navy hero band */}
      <div className="relative overflow-hidden bg-gradient-to-br from-navy via-navy to-navy-light pb-20 pt-8 text-white sm:pb-24 sm:pt-12">
        <HeroBackground />
        <div className="relative mx-auto max-w-[820px] px-4 sm:px-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <RefreshCw className="h-8 w-8 animate-spin text-accent" strokeWidth={2} />
              <p className="mt-3 text-sm font-semibold text-white/90">
                {t('events.directPage.loading')}
              </p>
            </div>
          ) : event ? (
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  aria-hidden="true"
                  className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 text-white"
                >
                  <IconComponent className="h-6 w-6" strokeWidth={1.85} />
                </span>

                {event.featured ? (
                  <span className="inline-flex items-center rounded-full bg-accent px-3 py-1 text-xs font-bold text-navy">
                    {t('events.badges.featured')}
                  </span>
                ) : null}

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

              <h1
                translate={event.keepTitleUntranslated ? 'no' : undefined}
                className="mt-4 break-words text-balance text-2xl font-bold leading-snug text-white sm:text-3xl"
              >
                {event.title[lang]}
              </h1>
            </div>
          ) : (
            <div className="py-4">
              <h1 className="text-2xl font-bold text-white sm:text-3xl">
                {t('events.directPage.notFoundTitle')}
              </h1>
            </div>
          )}
        </div>
      </div>

      {/* Main content card pulled cleanly over the navy band */}
      <main className="relative z-10 mx-auto -mt-12 max-w-[820px] px-4 pb-16 sm:-mt-14 sm:px-6">
        <div className="overflow-hidden rounded-3xl border border-navy/10 bg-white p-5 shadow-[0_20px_60px_rgba(12,49,101,0.12)] sm:p-8">
          {loading ? (
            <div className="py-12 text-center text-sm font-medium text-body">
              {t('events.directPage.loading')}
            </div>
          ) : !event ? (
            <div className="py-8 text-center">
              <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-tint text-navy">
                <AlertCircle className="h-7 w-7" strokeWidth={2} aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-navy sm:text-xl">
                {t('events.directPage.notFoundTitle')}
              </h2>
              <p className="mx-auto mt-2 max-w-[46ch] text-sm leading-relaxed text-body">
                {t('events.directPage.notFoundBody')}
              </p>
              <button
                type="button"
                onClick={onNavigateHome}
                className="mt-6 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-navy px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <BackArrow className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>{t('registration.backToHome')}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Structured Info Tiles */}
              <div
                className={`grid grid-cols-1 gap-3 ${
                  isSeatLimited ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                }`}
              >
                <div className="rounded-2xl border border-navy/10 bg-navy-tint/45 p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-navy-light">
                    <CalendarDays
                      className="h-4 w-4 shrink-0 text-accent"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span>{t('events.detail.date')}</span>
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-navy">{dateLabel}</p>
                </div>

                <div className="rounded-2xl border border-navy/10 bg-navy-tint/45 p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-navy-light">
                    <MapPin
                      className="h-4 w-4 shrink-0 text-accent"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span>{t('events.detail.location')}</span>
                  </div>
                  <p className="mt-1.5 break-words text-sm font-bold leading-snug text-navy">{locationLabel}</p>
                </div>

                {isSeatLimited ? (
                  <div className="rounded-2xl border border-navy/10 bg-navy-tint/45 p-4">
                    <div className="flex items-center gap-2 text-xs font-bold text-navy-light">
                      <Ticket
                        className="h-4 w-4 shrink-0 text-accent"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span>{t('events.detail.places')}</span>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-navy tabular-nums">
                      {availablePlaces !== null && event.maxPlaces
                        ? isFull
                          ? t('events.detail.placesFull')
                          : t('events.detail.placesCount', {
                              available: availablePlaces,
                              max: event.maxPlaces,
                            })
                        : t('events.detail.placesLimitedGeneric')}
                    </p>
                  </div>
                ) : null}
              </div>

              {/* Description */}
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wide text-navy-light">
                  {t('events.detail.descriptionHeading')}
                </h2>
                <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-body sm:text-base">
                  {event.description[lang]}
                </p>
              </div>

              {/* Registration State / Form */}
              {isFinished ? (
                <div className="flex flex-col items-start gap-4 rounded-2xl border border-navy/15 bg-navy-tint/55 p-5">
                  <div className="flex items-start gap-3 text-sm font-medium text-navy">
                    <Info
                      className="mt-0.5 h-5 w-5 shrink-0 text-navy-light"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span>{t('events.directPage.finishedNotice')}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onNavigateHome}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-navy px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-navy-light"
                  >
                    <BackArrow className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>{t('registration.backToHome')}</span>
                  </button>
                </div>
              ) : !isOpenForRegistration ? (
                <div className="flex flex-col items-start gap-4 rounded-2xl border border-navy/15 bg-navy-tint/55 p-5">
                  <div className="flex items-start gap-3 text-sm font-medium text-navy">
                    <Info
                      className="mt-0.5 h-5 w-5 shrink-0 text-navy-light"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span>{t('events.detail.upcomingNotice')}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onNavigateHome}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-navy px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-navy-light"
                  >
                    <BackArrow className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>{t('registration.backToHome')}</span>
                  </button>
                </div>
              ) : isFull ? (
                <div className="flex flex-col items-start gap-4 rounded-2xl border border-accent bg-accent/15 p-5">
                  <div className="flex items-start gap-3 text-sm font-semibold text-navy">
                    <Ticket
                      className="mt-0.5 h-5 w-5 shrink-0 text-navy"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span>{t('events.detail.fullNotice')}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onNavigateHome}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-navy px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-navy-light"
                  >
                    <BackArrow className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>{t('registration.backToHome')}</span>
                  </button>
                </div>
              ) : submissionState !== 'idle' ? (
                <div className="rounded-3xl border border-navy/15 bg-navy-tint/45 p-7 text-center">
                  {submissionState === 'pending' ? (
                    <>
                      <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-navy text-white shadow-sm">
                        <RefreshCw className="h-7 w-7 animate-spin" strokeWidth={2.2} aria-hidden="true" />
                      </div>
                      <h2 className="mt-4 text-xl font-bold text-navy sm:text-2xl">
                        {t('events.detail.inProgressTitle')}
                      </h2>
                      <p className="mx-auto mt-2 max-w-[48ch] text-sm leading-relaxed text-body sm:text-base">
                        {t('events.detail.inProgressBody', { title: event.title[lang] })}
                      </p>
                      <div className="mx-auto mt-4 h-1.5 max-w-xs overflow-hidden rounded-full bg-white">
                        <div className="ekc-progress-indeterminate h-full w-2/5 rounded-full bg-accent" />
                      </div>
                    </>
                  ) : submissionState === 'success' ? (
                    <>
                      <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-navy shadow-sm">
                        <CheckCircle2 className="h-8 w-8" strokeWidth={2.2} aria-hidden="true" />
                      </div>
                      <h2 className="mt-4 text-xl font-bold text-navy sm:text-2xl">
                        {t('events.detail.doneTitle')}
                      </h2>
                      <p className="mx-auto mt-2 max-w-[48ch] text-sm leading-relaxed text-body sm:text-base">
                        {t('events.detail.doneBody', { title: event.title[lang] })}
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-navy shadow-sm">
                        <AlertCircle className="h-8 w-8" strokeWidth={2.2} aria-hidden="true" />
                      </div>
                      <h2 className="mt-4 text-xl font-bold text-navy sm:text-2xl">
                        {t('events.detail.failedTitle')}
                      </h2>
                      <p className="mx-auto mt-2 max-w-[48ch] text-sm leading-relaxed text-body sm:text-base">
                        {t('events.detail.submitError')}
                      </p>
                    </>
                  )}

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    {submissionState === 'error' ? (
                      <button
                        type="button"
                        onClick={() => setSubmissionState('idle')}
                        className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-accent px-6 py-2.5 text-sm font-bold text-navy transition-colors hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <span>{t('events.detail.retryBtn')}</span>
                      </button>
                    ) : null}

                    <button
                      type="button"
                      onClick={onNavigateHome}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-navy px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <BackArrow className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>{t('registration.backToHome')}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="space-y-4 rounded-3xl border border-navy/15 bg-navy-tint/30 p-4 sm:p-6"
                >
                  <div>
                    <h2 className="text-lg font-bold text-navy sm:text-xl">
                      {t('events.detail.formTitle')}
                    </h2>
                    <p className="mt-1 text-xs text-body sm:text-sm">
                      {t('events.detail.formSubtitle')}
                    </p>
                  </div>

                  {formError ? (
                    <div
                      role="alert"
                      className="rounded-xl border border-accent bg-accent/15 px-4 py-3 text-xs font-semibold text-navy sm:text-sm"
                    >
                      {formError}
                    </div>
                  ) : null}

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="direct-evreg-fullname"
                        className="mb-1.5 block text-xs font-bold text-navy sm:text-sm"
                      >
                        {t('events.detail.fullName')} <span className="text-accent">*</span>
                      </label>
                      <input
                        id="direct-evreg-fullname"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (formError) setFormError(null);
                        }}
                        placeholder={t('events.detail.fullNamePlaceholder')}
                        className="min-h-[46px] w-full select-text rounded-xl border border-navy/15 bg-white px-4 py-2.5 text-sm text-navy placeholder:text-body/50 focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="direct-evreg-email"
                        className="mb-1.5 block text-xs font-bold text-navy sm:text-sm"
                      >
                        {t('events.detail.email')} <span className="text-accent">*</span>
                      </label>
                      <input
                        id="direct-evreg-email"
                        type="email"
                        dir="ltr"
                        required
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (formError) setFormError(null);
                        }}
                        placeholder={t('events.detail.emailPlaceholder')}
                        className="min-h-[46px] w-full select-text rounded-xl border border-navy/15 bg-white px-4 py-2.5 text-start text-sm text-navy placeholder:text-body/50 focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="direct-evreg-phone"
                        className="mb-1.5 block text-xs font-bold text-navy sm:text-sm"
                      >
                        {t('events.detail.phone')} <span className="text-accent">*</span>
                      </label>
                      <input
                        id="direct-evreg-phone"
                        type="tel"
                        dir="ltr"
                        required
                        value={phoneNumber}
                        onChange={(e) => {
                          setPhoneNumber(e.target.value);
                          if (formError) setFormError(null);
                        }}
                        placeholder={t('events.detail.phonePlaceholder')}
                        className="min-h-[46px] w-full select-text rounded-xl border border-navy/15 bg-white px-4 py-2.5 text-start text-sm text-navy placeholder:text-body/50 focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="direct-evreg-faculty"
                        className="mb-1.5 block text-xs font-bold text-navy sm:text-sm"
                      >
                        {t('events.detail.faculty')} <span className="text-accent">*</span>
                      </label>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <select
                          id="direct-evreg-faculty"
                          value={facultyId}
                          onChange={(e) => {
                            setFacultyId(e.target.value);
                            setSpecialityValue('');
                            setCustomSpeciality('');
                          }}
                          className="min-h-[46px] w-full min-w-0 max-w-full truncate rounded-xl border border-navy/15 bg-white px-3.5 py-2.5 text-sm text-navy focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          {MASCARA_FACULTIES.map((fac) => (
                            <option key={fac.id} value={fac.id}>
                              {fac.label[lang]}
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label={t('registration.fields.facultySpeciality.specialityLabel')}
                          value={specialityValue}
                          required
                          onChange={(e) => {
                            setSpecialityValue(e.target.value);
                            if (formError) setFormError(null);
                          }}
                          className="min-h-[46px] w-full min-w-0 max-w-full truncate rounded-xl border border-navy/15 bg-white px-3.5 py-2.5 text-sm text-navy focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          <option value="">
                            {t('registration.fields.facultySpeciality.specialityPlaceholder')}
                          </option>
                          {selectedFaculty.specialties.map((spec) => (
                            <option key={spec.value} value={spec.value}>
                              {spec.label[lang]}
                            </option>
                          ))}
                          <option value={OTHER_OPTION_VALUE}>
                            {t('registration.fields.facultySpeciality.otherSpecialityOption')}
                          </option>
                        </select>
                      </div>

                      {specialityValue === OTHER_OPTION_VALUE ? (
                        <input
                          type="text"
                          value={customSpeciality}
                          onChange={(e) => setCustomSpeciality(e.target.value)}
                          placeholder={t(
                            'registration.fields.facultySpeciality.customSpecialityPlaceholder'
                          )}
                          className="mt-2.5 min-h-[46px] w-full select-text rounded-xl border border-navy/15 bg-white px-4 py-2.5 text-sm text-navy placeholder:text-body/50 focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        />
                      ) : null}
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="direct-evreg-year"
                        className="mb-1.5 block text-xs font-bold text-navy sm:text-sm"
                      >
                        {t('events.detail.yearLevel')} <span className="text-accent">*</span>
                      </label>
                      <select
                        id="direct-evreg-year"
                        value={yearLevel}
                        onChange={(e) => setYearLevel(e.target.value)}
                        className="min-h-[46px] w-full min-w-0 max-w-full truncate rounded-xl border border-navy/15 bg-white px-3.5 py-2.5 text-sm text-navy focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        {YEAR_LEVEL_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label[lang]}
                          </option>
                        ))}
                      </select>

                      {yearLevel === 'Other' ? (
                        <input
                          type="text"
                          value={yearLevelOther}
                          onChange={(e) => setYearLevelOther(e.target.value)}
                          placeholder={t('registration.fields.yearLevel.otherPlaceholder')}
                          className="mt-2.5 min-h-[46px] w-full select-text rounded-xl border border-navy/15 bg-white px-4 py-2.5 text-sm text-navy placeholder:text-body/50 focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        />
                      ) : null}
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="direct-evreg-notes"
                        className="mb-1.5 block text-xs font-bold text-navy sm:text-sm"
                      >
                        {t('events.detail.notes')}
                      </label>
                      <textarea
                        id="direct-evreg-notes"
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder={t('events.detail.notesPlaceholder')}
                        className="w-full select-text rounded-xl border border-navy/15 bg-white px-4 py-2.5 text-sm text-navy placeholder:text-body/50 focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-accent px-6 py-3 text-sm font-bold text-navy shadow-[0_8px_22px_rgba(240,156,65,0.32)] transition-colors hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:text-base"
                  >
                    <Send className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                    <span>{t('events.detail.submit')}</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
