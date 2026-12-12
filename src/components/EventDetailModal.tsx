import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import {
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
  Rocket,
  Send,
  Ticket,
  X,
} from 'lucide-react';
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
import { submitEventRegistration, type EventsSyncMode } from '../services/eventsApi';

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

interface EventDetailModalProps {
  event: ClubEvent | null;
  lang: SupportedLanguage;
  liveBackendReady: boolean;
  onClose: () => void;
  onEventsUpdated: (events: ClubEvent[], mode: EventsSyncMode) => void;
}

export function EventDetailModal({
  event,
  lang,
  liveBackendReady,
  onClose,
  onEventsUpdated,
}: EventDetailModalProps) {
  const { t } = useTranslation();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [facultyId, setFacultyId] = useState(MASCARA_FACULTIES[0].id);
  const [specialityValue, setSpecialityValue] = useState('');
  const [customSpeciality, setCustomSpeciality] = useState('');
  const [yearLevel, setYearLevel] = useState('L1');
  const [yearLevelOther, setYearLevelOther] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!event) return;
    setFormError(null);
    setSubmitting(false);
    setSubmitted(false);
    setNotes('');
  }, [event?.id]);

  // Lock page scroll & handle Escape cleanly while open
  useEffect(() => {
    if (!event) return;
    const htmlEl = document.documentElement;
    const prevOverflow = htmlEl.style.overflow;
    const prevPaddingRight = htmlEl.style.paddingRight;
    const scrollbarWidth = window.innerWidth - htmlEl.clientWidth;

    htmlEl.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      htmlEl.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKey);

    return () => {
      htmlEl.style.overflow = prevOverflow;
      htmlEl.style.paddingRight = prevPaddingRight;
      document.removeEventListener('keydown', handleKey);
    };
  }, [event, submitting, onClose]);

  const selectedFaculty = useMemo(
    () => MASCARA_FACULTIES.find((f) => f.id === facultyId) ?? MASCARA_FACULTIES[0],
    [facultyId]
  );

  if (!event || typeof document === 'undefined') return null;

  const IconComponent = EVENT_ICON_MAP[event.icon] || Presentation;
  const dateLabel = formatEventDateLabel(event, lang);
  const locationLabel = event.location[lang] || event.location.ar;
  const availablePlaces = getAvailablePlaces(event);
  const isSeatLimited = event.accessType === 'registration';
  const isFull = isSeatLimited && availablePlaces !== null && availablePlaces <= 0;
  const isOpenForRegistration = event.status === 'open_for_registration';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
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

    setSubmitting(true);
    setFormError(null);

    try {
      const facultySpeciality = serializeFacultySpeciality(
        selectedFaculty,
        specialityValue,
        customSpeciality
      );

      const res = await submitEventRegistration({
        liveBackendReady,
        payload: {
          eventId: event.id,
          eventTitle: event.title.ar,
          fullName: cleanName,
          email: cleanEmail,
          phoneNumber: cleanPhone,
          facultySpeciality,
          yearLevel,
          yearLevelOther: yearLevel === 'Other' ? yearLevelOther.trim() : '',
          notes: notes.trim(),
          language: lang,
        },
      });

      onEventsUpdated(res.events, res.mode);
      setSubmitted(true);
    } catch {
      setFormError(t('events.detail.submitError'));
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="public-event-modal-title"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-navy/65 p-3.5 backdrop-blur-md sm:p-6"
      onClick={() => !submitting && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-navy/15 bg-white shadow-[0_28px_80px_rgba(12,49,101,0.38)]"
      >
        {/* Header */}
        <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-navy via-navy to-navy-light px-5 py-5 text-white sm:px-7 sm:py-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 text-white"
              >
                <IconComponent className="h-5 w-5" strokeWidth={1.85} />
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
                  : t('events.badges.upcoming')}
              </span>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              aria-label={t('events.detail.close')}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </button>
          </div>

          <h2
            id="public-event-modal-title"
            translate={event.keepTitleUntranslated ? 'no' : undefined}
            className="mt-4 break-words text-balance text-xl font-bold leading-snug text-white sm:text-2xl"
          >
            {event.title[lang]}
          </h2>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto overflow-x-hidden p-5 sm:p-7">
          {/* Structured Key Info Tiles: Date, Location, Available Places */}
          <div
            className={`grid grid-cols-1 gap-3 ${
              isSeatLimited ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
            }`}
          >
            <div className="rounded-2xl border border-navy/10 bg-navy-tint/45 p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-navy-light">
                <CalendarDays className="h-4 w-4 shrink-0 text-accent" strokeWidth={2} aria-hidden="true" />
                <span>{t('events.detail.date')}</span>
              </div>
              <p className="mt-1.5 text-sm font-bold text-navy">{dateLabel}</p>
            </div>

            <div className="rounded-2xl border border-navy/10 bg-navy-tint/45 p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-navy-light">
                <MapPin className="h-4 w-4 shrink-0 text-accent" strokeWidth={2} aria-hidden="true" />
                <span>{t('events.detail.location')}</span>
              </div>
              <p className="mt-1.5 break-words text-sm font-bold leading-snug text-navy">{locationLabel}</p>
            </div>

            {isSeatLimited ? (
              <div className="rounded-2xl border border-navy/10 bg-navy-tint/45 p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-navy-light">
                  <Ticket className="h-4 w-4 shrink-0 text-accent" strokeWidth={2} aria-hidden="true" />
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
            <h3 className="text-xs font-bold uppercase tracking-wide text-navy-light">
              {t('events.detail.descriptionHeading')}
            </h3>
            <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-body sm:text-base">
              {event.description[lang]}
            </p>
          </div>

          {/* Conditional Registration Section */}
          {!isOpenForRegistration ? (
            <div className="flex items-start gap-3 rounded-2xl border border-navy/15 bg-navy-tint/55 p-4 text-sm font-medium text-navy">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-navy-light" strokeWidth={2} aria-hidden="true" />
              <span>{t('events.detail.upcomingNotice')}</span>
            </div>
          ) : isFull ? (
            <div className="flex items-start gap-3 rounded-2xl border border-accent bg-accent/15 p-4 text-sm font-semibold text-navy">
              <Ticket className="mt-0.5 h-5 w-5 shrink-0 text-navy" strokeWidth={2} aria-hidden="true" />
              <span>{t('events.detail.fullNotice')}</span>
            </div>
          ) : submitted ? (
            <div className="rounded-3xl border border-navy/15 bg-navy-tint/45 p-6 text-center">
              <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-navy shadow-sm">
                <CheckCircle2 className="h-7 w-7" strokeWidth={2.2} aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-navy sm:text-xl">
                {t('events.detail.doneTitle')}
              </h3>
              <p className="mx-auto mt-2 max-w-[46ch] text-sm leading-relaxed text-body">
                {t('events.detail.doneBody', { title: event.title[lang] })}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 inline-flex min-h-[46px] items-center justify-center rounded-xl bg-navy px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {t('events.detail.doneClose')}
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="space-y-4 rounded-3xl border border-navy/15 bg-navy-tint/30 p-4 sm:p-6"
            >
              <div>
                <h3 className="text-base font-bold text-navy sm:text-lg">
                  {t('events.detail.formTitle')}
                </h3>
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
                    htmlFor="evreg-fullname"
                    className="mb-1.5 block text-xs font-bold text-navy sm:text-sm"
                  >
                    {t('events.detail.fullName')} <span className="text-accent">*</span>
                  </label>
                  <input
                    id="evreg-fullname"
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
                    htmlFor="evreg-email"
                    className="mb-1.5 block text-xs font-bold text-navy sm:text-sm"
                  >
                    {t('events.detail.email')} <span className="text-accent">*</span>
                  </label>
                  <input
                    id="evreg-email"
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
                    htmlFor="evreg-phone"
                    className="mb-1.5 block text-xs font-bold text-navy sm:text-sm"
                  >
                    {t('events.detail.phone')} <span className="text-accent">*</span>
                  </label>
                  <input
                    id="evreg-phone"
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
                    htmlFor="evreg-faculty"
                    className="mb-1.5 block text-xs font-bold text-navy sm:text-sm"
                  >
                    {t('events.detail.faculty')} <span className="text-accent">*</span>
                  </label>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <select
                      id="evreg-faculty"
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
                      placeholder={t('registration.fields.facultySpeciality.customSpecialityPlaceholder')}
                      className="mt-2.5 min-h-[46px] w-full select-text rounded-xl border border-navy/15 bg-white px-4 py-2.5 text-sm text-navy placeholder:text-body/50 focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    />
                  ) : null}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="evreg-year"
                    className="mb-1.5 block text-xs font-bold text-navy sm:text-sm"
                  >
                    {t('events.detail.yearLevel')} <span className="text-accent">*</span>
                  </label>
                  <select
                    id="evreg-year"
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
                    htmlFor="evreg-notes"
                    className="mb-1.5 block text-xs font-bold text-navy sm:text-sm"
                  >
                    {t('events.detail.notes')}
                  </label>
                  <textarea
                    id="evreg-notes"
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
                disabled={submitting}
                className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-accent px-6 py-3 text-sm font-bold text-navy shadow-[0_8px_22px_rgba(240,156,65,0.32)] transition-colors hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:text-base"
              >
                <Send className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                <span>
                  {submitting ? t('events.detail.submitting') : t('events.detail.submit')}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
