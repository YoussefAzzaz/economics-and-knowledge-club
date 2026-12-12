import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import writeXlsxFile, { type Row } from 'write-excel-file/browser';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  Film,
  Laptop,
  Lock,
  MapPin,
  Megaphone,
  Pencil,
  Plus,
  Presentation,
  QrCode,
  RefreshCw,
  Rocket,
  RotateCcw,
  Search,
  Ticket,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  DEFAULT_EVENT_LOCATION,
  formatEventDateLabel,
  type ClubEvent,
  type EventAccessType,
  type EventIconKey,
  type EventRegistrationRecord,
  type EventStatus,
  type SupportedLanguage,
} from '../data/events';
import { formatFacultySpeciality, getFacultySpecialitySearchText } from '../data/mascaraUniversity';
import {
  APPLICATION_STATUS_OPTIONS,
  YEAR_LEVEL_OPTIONS,
  type ApplicationStatus,
  type FormChoiceOption,
} from '../data/registrationForm';
import {
  EVENT_ICON_OPTIONS,
  deleteEventFromSheet,
  deleteEventRegistrationFromSheet,
  fetchEventRegistrations,
  normalizeClubEvent,
  saveEventToSheet,
  updateEventRegistrationStatus,
  type EventsSyncMode,
} from '../services/eventsApi';
import { LeaderAuthError } from '../services/registrationApi';
import { EventQrModal } from './EventQrModal';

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

const REG_STATUS_SORT_ORDER: Record<ApplicationStatus, number> = {
  'Awaiting Approval': 0,
  Accepted: 1,
  Refused: 2,
};

interface EventsManagerPanelProps {
  events: ClubEvent[];
  eventsMode: EventsSyncMode;
  refreshing: boolean;
  activeKey: string;
  lang: SupportedLanguage;
  onRefresh: () => void;
  onLock: () => void;
  onAuthExpired: () => void;
  onEventsUpdated: (nextEvents: ClubEvent[], nextMode: EventsSyncMode) => void;
}

interface EventDraft {
  id?: string;
  icon: EventIconKey;
  featured: boolean;
  accessType: EventAccessType;
  status: EventStatus;
  eventDate: string;
  maxPlacesInput: string;
  location: Record<SupportedLanguage, string>;
  keepTitleUntranslated: boolean;
  title: Record<SupportedLanguage, string>;
  description: Record<SupportedLanguage, string>;
}

interface TransactionToast {
  id: number;
  state: 'pending' | 'success' | 'error';
  message: string;
}

function createEmptyDraft(): EventDraft {
  return {
    icon: 'presentation',
    featured: false,
    accessType: 'open',
    status: 'upcoming',
    eventDate: '',
    maxPlacesInput: '',
    location: { ...DEFAULT_EVENT_LOCATION },
    keepTitleUntranslated: false,
    title: { ar: '', fr: '', en: '' },
    description: { ar: '', fr: '', en: '' },
  };
}

function eventToDraft(event: ClubEvent): EventDraft {
  return {
    id: event.id,
    icon: event.icon,
    featured: Boolean(event.featured),
    accessType: event.accessType,
    status: event.status,
    eventDate: event.eventDate || '',
    maxPlacesInput:
      typeof event.maxPlaces === 'number' && event.maxPlaces > 0 ? String(event.maxPlaces) : '',
    location: {
      ar: event.location?.ar || DEFAULT_EVENT_LOCATION.ar,
      fr: event.location?.fr || DEFAULT_EVENT_LOCATION.fr,
      en: event.location?.en || DEFAULT_EVENT_LOCATION.en,
    },
    keepTitleUntranslated: Boolean(event.keepTitleUntranslated),
    title: { ...event.title },
    description: { ...event.description },
  };
}

function translateChoiceValue(
  value: string,
  options: Array<{ value: string; label: Record<SupportedLanguage, string> }>,
  lang: SupportedLanguage
): string {
  const match = options.find((opt) => opt.value.toLowerCase() === value.trim().toLowerCase());
  return match ? match.label[lang] : value;
}

function formatYearLevel(value: string, lang: SupportedLanguage): string {
  if (value.startsWith('Other:')) {
    const detail = value.slice('Other:'.length).trim();
    const otherLabel = translateChoiceValue('Other', YEAR_LEVEL_OPTIONS as FormChoiceOption[], lang);
    return detail ? `${otherLabel}: ${detail}` : otherLabel;
  }
  return translateChoiceValue(value, YEAR_LEVEL_OPTIONS as FormChoiceOption[], lang);
}

function formatDateTime(iso: string, lang: SupportedLanguage): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  const locale = lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-FR' : 'en-GB';
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}

export function EventsManagerPanel({
  events,
  eventsMode,
  refreshing,
  activeKey,
  lang,
  onRefresh,
  onLock,
  onAuthExpired,
  onEventsUpdated,
}: EventsManagerPanelProps) {
  const { t } = useTranslation();
  const isRtl = lang === 'ar';
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  const [statusFilter, setStatusFilter] = useState<'all' | EventStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [exporting, setExporting] = useState(false);

  // Floating non-blocking transaction loading bar & result toast
  const [toast, setToast] = useState<TransactionToast | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const toastCounterRef = useRef(0);

  const showToast = useCallback(
    (state: TransactionToast['state'], message: string, autoDismissMs?: number) => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
      const nextId = ++toastCounterRef.current;
      setToast({ id: nextId, state, message });

      if (autoDismissMs && autoDismissMs > 0) {
        toastTimerRef.current = window.setTimeout(() => {
          setToast((curr) => (curr && curr.id === nextId ? null : curr));
        }, autoDismissMs);
      }
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Add / Edit modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorLangTab, setEditorLangTab] = useState<SupportedLanguage>('ar');
  const [draft, setDraft] = useState<EventDraft>(createEmptyDraft);
  const [formError, setFormError] = useState<string | null>(null);

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<ClubEvent | null>(null);

  // Per-event QR code modal state
  const [qrTarget, setQrTarget] = useState<ClubEvent | null>(null);

  // Per-event registrations drill-down state
  const [activeRegsEventId, setActiveRegsEventId] = useState<string | null>(null);
  const [eventRegistrations, setEventRegistrations] = useState<EventRegistrationRecord[]>([]);
  const [regsLoading, setRegsLoading] = useState(false);
  const [regStatusFilter, setRegStatusFilter] = useState<'all' | ApplicationStatus>('all');
  const [regSearch, setRegSearch] = useState('');
  const [selectedRegistrant, setSelectedRegistrant] = useState<EventRegistrationRecord | null>(
    null
  );
  const [deleteRegTarget, setDeleteRegTarget] = useState<EventRegistrationRecord | null>(null);
  const [exportingRegs, setExportingRegs] = useState(false);

  const activeRegsEvent = useMemo(
    () => (activeRegsEventId ? events.find((e) => e.id === activeRegsEventId) ?? null : null),
    [activeRegsEventId, events]
  );

  const loadRegistrationsForEvent = useCallback(
    async (eventId: string) => {
      setRegsLoading(true);
      try {
        const res = await fetchEventRegistrations({
          passcode: activeKey,
          liveBackendReady: eventsMode === 'live',
          eventId,
        });
        setEventRegistrations(res.registrations);
      } catch (err) {
        if (err instanceof LeaderAuthError) {
          onAuthExpired();
          return;
        }
        setEventRegistrations([]);
      } finally {
        setRegsLoading(false);
      }
    },
    [activeKey, eventsMode, onAuthExpired]
  );

  const openEventRegistrations = (ev: ClubEvent) => {
    setActiveRegsEventId(ev.id);
    setRegStatusFilter('all');
    setRegSearch('');
    setSelectedRegistrant(null);
    void loadRegistrationsForEvent(ev.id);
  };

  const stats = useMemo(() => {
    let openForRegistration = 0;
    let upcoming = 0;
    let finished = 0;
    for (const ev of events) {
      if (ev.status === 'open_for_registration') openForRegistration += 1;
      else if (ev.status === 'finished') finished += 1;
      else upcoming += 1;
    }
    return { total: events.length, openForRegistration, upcoming, finished };
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (statusFilter !== 'all' && ev.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = [
        ev.title.ar,
        ev.title.fr,
        ev.title.en,
        ev.description.ar,
        ev.description.fr,
        ev.description.en,
        ev.location.ar,
        ev.location.fr,
        ev.location.en,
        ev.eventDate,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [events, statusFilter, searchQuery]);

  const regCounts = useMemo(() => {
    const counts: Record<ApplicationStatus, number> = {
      'Awaiting Approval': 0,
      Accepted: 0,
      Refused: 0,
    };
    for (const r of eventRegistrations) {
      counts[r.status] = (counts[r.status] || 0) + 1;
    }
    return counts;
  }, [eventRegistrations]);

  const filteredRegs = useMemo(() => {
    const q = regSearch.trim().toLowerCase();
    return eventRegistrations
      .filter((r) => {
        if (regStatusFilter !== 'all' && r.status !== regStatusFilter) return false;
        if (!q) return true;
        const hay = [
          r.fullName,
          r.email,
          r.phoneNumber,
          r.facultySpeciality,
          getFacultySpecialitySearchText(r.facultySpeciality),
          r.yearLevel,
          r.notes,
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => REG_STATUS_SORT_ORDER[a.status] - REG_STATUS_SORT_ORDER[b.status]);
  }, [eventRegistrations, regStatusFilter, regSearch]);

  const openAddModal = () => {
    setDraft(createEmptyDraft());
    setEditorLangTab('ar');
    setFormError(null);
    setEditorOpen(true);
  };

  const openEditModal = (ev: ClubEvent) => {
    setDraft(eventToDraft(ev));
    setEditorLangTab(lang);
    setFormError(null);
    setEditorOpen(true);
  };

  // Non-blocking optimistic Add / Edit with floating loading bar toast & rollback on failure
  const handleSaveSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.title.ar.trim()) {
      setEditorLangTab('ar');
      setFormError(t('dashboard.events.modal.titleRequiredError'));
      return;
    }
    if (!draft.description.ar.trim()) {
      setEditorLangTab('ar');
      setFormError(t('dashboard.events.modal.descriptionRequiredError'));
      return;
    }

    const isEditing = Boolean(draft.id);
    const parsedMax = parseInt(draft.maxPlacesInput.trim(), 10);
    const maxPlaces =
      draft.accessType === 'registration' && !Number.isNaN(parsedMax) && parsedMax > 0
        ? parsedMax
        : null;

    const prepared = normalizeClubEvent({
      id: draft.id,
      icon: draft.icon,
      featured: draft.featured,
      accessType: draft.accessType,
      status: draft.status,
      eventDate: draft.eventDate,
      maxPlaces,
      location: draft.location,
      keepTitleUntranslated: draft.keepTitleUntranslated,
      date: { ar: 'قريبًا', fr: 'Bientôt', en: 'Coming soon' },
      title: draft.title,
      description: draft.description,
    });

    // Preserve counts when editing optimistically
    const prevEvents = events;
    const existingItem = prevEvents.find((item) => item.id === prepared.id);
    const optimisticEvent: ClubEvent = existingItem
      ? {
          ...prepared,
          registeredCount: existingItem.registeredCount,
          acceptedCount: existingItem.acceptedCount,
        }
      : prepared;

    const optimisticList = isEditing
      ? prevEvents.map((item) => (item.id === optimisticEvent.id ? optimisticEvent : item))
      : [...prevEvents, optimisticEvent];

    // Close modal immediately — user does NOT wait blocked!
    setEditorOpen(false);
    setFormError(null);
    onEventsUpdated(optimisticList, eventsMode);
    showToast(
      'pending',
      isEditing ? t('dashboard.events.toast.editing') : t('dashboard.events.toast.adding')
    );

    void saveEventToSheet({
      passcode: activeKey,
      event: optimisticEvent,
      liveBackendReady: eventsMode === 'live',
    })
      .then((result) => {
        onEventsUpdated(result.events, result.mode);
        const msg =
          result.mode === 'live'
            ? isEditing
              ? t('dashboard.events.toast.editedSuccess')
              : t('dashboard.events.toast.addedSuccess')
            : isEditing
              ? t('dashboard.events.toast.editedLocal')
              : t('dashboard.events.toast.addedLocal');
        showToast('success', msg, 4500);
      })
      .catch((err) => {
        // Rollback optimistic change on failure
        onEventsUpdated(prevEvents, eventsMode);
        if (err instanceof LeaderAuthError) {
          setToast(null);
          onAuthExpired();
          return;
        }
        showToast(
          'error',
          isEditing ? t('dashboard.events.toast.editedFail') : t('dashboard.events.toast.addedFail'),
          7500
        );
      });
  };

  // Non-blocking optimistic Delete with floating loading bar toast & rollback on failure
  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    const prevEvents = events;
    const optimisticList = prevEvents.filter((item) => item.id !== target.id);

    setDeleteTarget(null);
    onEventsUpdated(optimisticList, eventsMode);
    showToast('pending', t('dashboard.events.toast.deleting'));

    void deleteEventFromSheet({
      passcode: activeKey,
      eventId: target.id,
      liveBackendReady: eventsMode === 'live',
    })
      .then((result) => {
        onEventsUpdated(result.events, result.mode);
        showToast(
          'success',
          result.mode === 'live'
            ? t('dashboard.events.toast.deletedSuccess')
            : t('dashboard.events.toast.deletedLocal'),
          4500
        );
      })
      .catch((err) => {
        onEventsUpdated(prevEvents, eventsMode);
        if (err instanceof LeaderAuthError) {
          setToast(null);
          onAuthExpired();
          return;
        }
        showToast('error', t('dashboard.events.toast.deletedFail'), 7500);
      });
  };

  // Non-blocking Accept / Refuse for an event registrant
  const handleUpdateRegStatus = (
    record: EventRegistrationRecord,
    nextStatus: ApplicationStatus
  ) => {
    if (record.status === nextStatus) return;

    const prevRegs = eventRegistrations;
    const prevEvents = events;
    const optimisticRegs = prevRegs.map((r) =>
      r.id === record.id ? { ...r, status: nextStatus } : r
    );
    const optimisticAccepted = optimisticRegs.filter((r) => r.status === 'Accepted').length;
    const optimisticEvents = prevEvents.map((ev) =>
      ev.id === record.eventId
        ? {
            ...ev,
            registeredCount: optimisticRegs.length,
            acceptedCount: optimisticAccepted,
          }
        : ev
    );

    setEventRegistrations(optimisticRegs);
    setSelectedRegistrant(null);
    onEventsUpdated(optimisticEvents, eventsMode);

    showToast('pending', t('dashboard.events.toast.updatingReg'));

    void updateEventRegistrationStatus({
      passcode: activeKey,
      record,
      nextStatus,
      liveBackendReady: eventsMode === 'live',
    })
      .then((res) => {
        if (res.events) {
          onEventsUpdated(res.events, eventsMode);
        }
        showToast('success', t('dashboard.events.toast.updatedRegSuccess'), 4000);
      })
      .catch((err) => {
        setEventRegistrations(prevRegs);
        onEventsUpdated(prevEvents, eventsMode);
        if (err instanceof LeaderAuthError) {
          setToast(null);
          onAuthExpired();
          return;
        }
        showToast('error', t('dashboard.events.toast.updatedRegFail'), 7500);
      });
  };

  // Non-blocking optimistic Delete for an Event Registrant with loading-bar toast & rollback
  const handleConfirmDeleteRegistration = () => {
    if (!deleteRegTarget) return;
    const target = deleteRegTarget;
    const prevRegs = eventRegistrations;
    const prevEvents = events;

    const optimisticRegs = prevRegs.filter((r) => r.id !== target.id);
    const optimisticAccepted = optimisticRegs.filter((r) => r.status === 'Accepted').length;
    const optimisticEvents = prevEvents.map((ev) =>
      ev.id === target.eventId
        ? {
            ...ev,
            registeredCount: optimisticRegs.length,
            acceptedCount: optimisticAccepted,
          }
        : ev
    );

    setDeleteRegTarget(null);
    if (selectedRegistrant?.id === target.id) {
      setSelectedRegistrant(null);
    }
    setEventRegistrations(optimisticRegs);
    onEventsUpdated(optimisticEvents, eventsMode);
    showToast('pending', t('dashboard.events.toast.deletingReg'));

    void deleteEventRegistrationFromSheet({
      passcode: activeKey,
      record: target,
      liveBackendReady: eventsMode === 'live',
    })
      .then((res) => {
        if (res.events) {
          onEventsUpdated(res.events, eventsMode);
        }
        showToast('success', t('dashboard.events.toast.deletedRegSuccess'), 4500);
      })
      .catch((err) => {
        setEventRegistrations(prevRegs);
        onEventsUpdated(prevEvents, eventsMode);
        if (err instanceof LeaderAuthError) {
          setToast(null);
          onAuthExpired();
          return;
        }
        showToast('error', t('dashboard.events.toast.deletedRegFail'), 7500);
      });
  };

  const handleExportEventsExcel = async () => {
    if (events.length === 0 || exporting) return;
    setExporting(true);
    try {
      const headers = [
        'ID',
        'Order',
        'Icon',
        'Featured',
        'Access Type',
        'Keep Title Untranslated',
        'Event Status',
        'Event Date',
        'Max Places',
        'Location (AR)',
        'Location (FR)',
        'Location (EN)',
        'Title (AR)',
        'Title (FR)',
        'Title (EN)',
        'Description (AR)',
        'Description (FR)',
        'Description (EN)',
        'Updated At',
      ];

      const headerRow: Row = headers.map((label) => ({
        value: label,
        type: String,
        fontWeight: 'bold' as const,
        color: '#FFFFFF',
        backgroundColor: '#0C3165',
      }));

      const nowIso = new Date().toISOString();
      const dataRows: Row[] = events.map((ev, idx) => [
        { value: ev.id, type: String },
        { value: idx + 1, type: Number },
        { value: ev.icon, type: String },
        { value: Boolean(ev.featured), type: Boolean },
        { value: ev.accessType, type: String },
        { value: Boolean(ev.keepTitleUntranslated), type: Boolean },
        { value: ev.status, type: String },
        { value: ev.eventDate || '', type: String },
        ev.maxPlaces != null ? { value: ev.maxPlaces, type: Number } : { value: '', type: String },
        { value: ev.location.ar, type: String },
        { value: ev.location.fr, type: String },
        { value: ev.location.en, type: String },
        { value: ev.title.ar, type: String },
        { value: ev.title.fr, type: String },
        { value: ev.title.en, type: String },
        { value: ev.description.ar, type: String },
        { value: ev.description.fr, type: String },
        { value: ev.description.en, type: String },
        { value: nowIso, type: String },
      ]);

      await writeXlsxFile([headerRow, ...dataRows], {
        sheet: 'Events',
        stickyRowsCount: 1,
        rightToLeft: isRtl,
        columns: [
          { width: 24 },
          { width: 8 },
          { width: 14 },
          { width: 10 },
          { width: 14 },
          { width: 20 },
          { width: 22 },
          { width: 14 },
          { width: 12 },
          { width: 38 },
          { width: 38 },
          { width: 38 },
          { width: 42 },
          { width: 38 },
          { width: 42 },
          { width: 52 },
          { width: 52 },
          { width: 52 },
          { width: 24 },
        ],
      }).toFile(`ekc-events-${new Date().toISOString().slice(0, 10)}.xlsx`);
    } finally {
      setExporting(false);
    }
  };

  const handleExportRegistrationsExcel = async () => {
    if (!activeRegsEvent || filteredRegs.length === 0 || exportingRegs) return;
    setExportingRegs(true);
    try {
      const headers = [
        'Status',
        'Timestamp',
        'Event',
        'Full Name',
        'Email',
        'Phone Number',
        'Faculty + Speciality',
        'University Year Level',
        'Notes',
      ];
      const headerRow: Row = headers.map((label) => ({
        value: label,
        type: String,
        fontWeight: 'bold' as const,
        color: '#FFFFFF',
        backgroundColor: '#0C3165',
      }));
      const dataRows: Row[] = filteredRegs.map((r) => [
        { value: translateChoiceValue(r.status, APPLICATION_STATUS_OPTIONS, lang), type: String },
        { value: formatDateTime(r.timestamp, lang), type: String },
        { value: activeRegsEvent.title[lang], type: String },
        { value: r.fullName, type: String },
        { value: r.email, type: String },
        { value: r.phoneNumber, type: String },
        { value: formatFacultySpeciality(r.facultySpeciality, lang), type: String },
        { value: formatYearLevel(r.yearLevel, lang), type: String },
        { value: r.notes || '', type: String },
      ]);
      await writeXlsxFile([headerRow, ...dataRows], {
        sheet: 'Registrations',
        stickyRowsCount: 1,
        rightToLeft: isRtl,
        columns: [
          { width: 18 },
          { width: 22 },
          { width: 34 },
          { width: 24 },
          { width: 28 },
          { width: 16 },
          { width: 40 },
          { width: 18 },
          { width: 36 },
        ],
      }).toFile(`ekc-event-registrations-${activeRegsEvent.id}.xlsx`);
    } finally {
      setExportingRegs(false);
    }
  };

  const eventStatusBadgeClass = (status: EventStatus) => {
    if (status === 'open_for_registration') {
      return 'bg-accent text-navy font-bold';
    }
    if (status === 'finished') {
      return 'bg-navy text-white font-semibold';
    }
    return 'border border-navy/15 bg-navy-tint text-navy font-semibold';
  };

  const eventStatusLabel = (status: EventStatus) => {
    if (status === 'open_for_registration') return t('events.badges.openForRegistration');
    if (status === 'finished') return t('events.badges.finished');
    return t('events.badges.upcoming');
  };

  const regStatusBadgeClass = (status: ApplicationStatus) => {
    if (status === 'Accepted') return 'bg-navy text-white font-bold';
    if (status === 'Refused') return 'border border-navy/20 bg-white text-body font-semibold';
    return 'bg-accent text-navy font-bold';
  };

  const renderToast = () => {
    if (!toast || typeof document === 'undefined') return null;
    return createPortal(
      <div
        role="status"
        aria-live="polite"
        className="fixed top-5 end-5 z-[95] w-[calc(100vw-2.5rem)] max-w-sm overflow-hidden rounded-2xl border border-navy/15 bg-white shadow-[0_18px_50px_rgba(12,49,101,0.24)]"
      >
        <div className="flex items-start gap-3 p-4">
          {toast.state === 'pending' ? (
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-tint text-navy">
              <RefreshCw className="h-4 w-4 animate-spin" strokeWidth={2.2} aria-hidden="true" />
            </span>
          ) : toast.state === 'success' ? (
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy text-white">
              <CheckCircle2 className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
            </span>
          ) : (
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-navy">
              <AlertCircle className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
            </span>
          )}

          <div className="min-w-0 flex-1 pt-0.5">
            <p className="text-sm font-bold leading-snug text-navy">{toast.message}</p>
          </div>

          {toast.state !== 'pending' ? (
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label={t('dashboard.modal.close')}
              className="inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-lg text-body hover:bg-navy-tint/60 hover:text-navy"
            >
              <X className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {/* Bottom loading / completion bar */}
        <div className="h-1.5 w-full overflow-hidden bg-navy-tint">
          {toast.state === 'pending' ? (
            <div className="ekc-progress-indeterminate h-full w-2/5 rounded-full bg-accent" />
          ) : toast.state === 'success' ? (
            <div className="h-full w-full bg-navy transition-all duration-300" />
          ) : (
            <div className="h-full w-full bg-accent transition-all duration-300" />
          )}
        </div>
      </div>,
      document.body
    );
  };

  // --- Per-Event Registrations Drill-Down View ---
  if (activeRegsEvent) {
    return (
      <div className="space-y-5">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-navy/10 bg-white px-4 py-4 shadow-[0_6px_22px_rgba(12,49,101,0.06)] sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveRegsEventId(null)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-navy/15 bg-navy-tint/60 px-3.5 py-2 text-sm font-bold text-navy transition-colors hover:bg-navy hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <BackIcon className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
              <span>{t('dashboard.events.registrations.backToEvents')}</span>
            </button>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-accent">
                {t('dashboard.events.registrations.title')}
              </p>
              <h2 className="break-words text-base font-bold text-navy sm:text-lg">
                {activeRegsEvent.title[lang]}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeRegsEvent.maxPlaces ? (
              <span className="inline-flex min-h-[38px] items-center rounded-xl bg-navy-tint px-3.5 py-1.5 text-xs font-bold text-navy tabular-nums">
                {t('dashboard.events.registrations.seatsSummary', {
                  accepted: regCounts.Accepted,
                  max: activeRegsEvent.maxPlaces,
                })}
              </span>
            ) : (
              <span className="inline-flex min-h-[38px] items-center rounded-xl bg-navy-tint px-3.5 py-1.5 text-xs font-bold text-navy tabular-nums">
                {t('dashboard.events.registrations.totalCount', {
                  count: eventRegistrations.length,
                })}
              </span>
            )}

            <button
              type="button"
              onClick={() => setQrTarget(activeRegsEvent)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-navy/15 bg-white px-3.5 py-2 text-xs font-bold text-navy transition-colors hover:bg-navy hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-sm"
            >
              <QrCode className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>{t('dashboard.events.qrBtn')}</span>
            </button>

            <button
              type="button"
              onClick={() => void loadRegistrationsForEvent(activeRegsEvent.id)}
              disabled={regsLoading}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-navy/15 bg-navy-tint/60 px-3.5 py-2 text-xs font-semibold text-navy hover:bg-navy-tint disabled:opacity-60 sm:text-sm"
            >
              <RefreshCw
                className={`h-4 w-4 ${regsLoading ? 'animate-spin' : ''}`}
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>{t('dashboard.actions.refresh')}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleExportRegistrationsExcel()}
              disabled={filteredRegs.length === 0 || exportingRegs}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-4 py-2 text-xs font-bold text-navy shadow-[0_4px_14px_rgba(240,156,65,0.28)] hover:bg-accent/90 disabled:opacity-50 sm:text-sm"
            >
              <Download className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
              <span>{t('dashboard.events.registrations.exportExcel')}</span>
            </button>
          </div>
        </div>

        {/* Future email placeholder note */}
        <div className="rounded-2xl border border-navy/10 bg-navy-tint/55 px-4 py-3 text-xs font-medium text-navy sm:text-sm">
          {t('dashboard.events.registrations.futureEmailNote')}
        </div>

        {/* Status filter pills + Search */}
        <div className="space-y-3 rounded-2xl border border-navy/10 bg-white p-4 shadow-[0_6px_22px_rgba(12,49,101,0.05)]">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { value: 'all', label: t('dashboard.status.all'), count: eventRegistrations.length },
                {
                  value: 'Awaiting Approval',
                  label: t('dashboard.status.awaiting'),
                  count: regCounts['Awaiting Approval'],
                },
                {
                  value: 'Accepted',
                  label: t('dashboard.status.accepted'),
                  count: regCounts.Accepted,
                },
                {
                  value: 'Refused',
                  label: t('dashboard.status.refused'),
                  count: regCounts.Refused,
                },
              ] as const
            ).map((tab) => {
              const active = regStatusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setRegStatusFilter(tab.value)}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                    active
                      ? 'border-navy bg-navy text-white'
                      : 'border-navy/15 bg-navy-tint/40 text-navy hover:bg-navy-tint'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-white text-navy'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-body/60"
              strokeWidth={2}
              aria-hidden="true"
            />
            <input
              type="search"
              value={regSearch}
              onChange={(e) => setRegSearch(e.target.value)}
              placeholder={t('dashboard.events.registrations.searchPlaceholder')}
              className="min-h-[44px] w-full select-text rounded-xl border border-navy/15 bg-white pe-4 ps-10 py-2.5 text-sm text-navy placeholder:text-body/55 focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            />
          </div>
        </div>

        {/* Registrants List */}
        {regsLoading ? (
          <div className="rounded-3xl border border-navy/10 bg-white px-6 py-14 text-center">
            <RefreshCw className="mx-auto h-6 w-6 animate-spin text-navy" />
          </div>
        ) : filteredRegs.length === 0 ? (
          <div className="rounded-3xl border border-navy/10 bg-white px-6 py-14 text-center shadow-[0_8px_28px_rgba(12,49,101,0.05)]">
            <p className="text-sm font-medium text-body sm:text-base">
              {t('dashboard.events.registrations.empty')}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-3xl border border-navy/10 bg-white shadow-[0_8px_28px_rgba(12,49,101,0.06)]">
            <div className="divide-y divide-navy-tint">
              {filteredRegs.map((reg) => (
                <div
                  key={reg.id}
                  className="flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-navy-tint/20 sm:flex-row sm:items-center sm:px-6"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-navy sm:text-base">{reg.fullName}</p>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] ${regStatusBadgeClass(
                          reg.status
                        )}`}
                      >
                        {translateChoiceValue(reg.status, APPLICATION_STATUS_OPTIONS, lang)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-body sm:text-sm">
                      {formatFacultySpeciality(reg.facultySpeciality, lang)} ·{' '}
                      {formatYearLevel(reg.yearLevel, lang)}
                    </p>
                    <p dir="ltr" className="mt-0.5 text-start text-xs text-body/80 tabular-nums">
                      {reg.email} · {reg.phoneNumber}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedRegistrant(reg)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-navy/15 bg-navy-tint/60 px-3.5 py-2 text-xs font-bold text-navy hover:bg-navy hover:text-white"
                    >
                      <Eye className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>{t('dashboard.table.view')}</span>
                    </button>

                    {reg.status !== 'Accepted' ? (
                      <button
                        type="button"
                        onClick={() => handleUpdateRegStatus(reg, 'Accepted')}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-navy px-3.5 py-2 text-xs font-bold text-white hover:bg-navy-light"
                      >
                        <Check className="h-4 w-4 shrink-0" strokeWidth={2.3} aria-hidden="true" />
                        <span>{t('dashboard.status.acceptBtn')}</span>
                      </button>
                    ) : null}

                    {reg.status !== 'Refused' ? (
                      <button
                        type="button"
                        onClick={() => handleUpdateRegStatus(reg, 'Refused')}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-navy/20 bg-white px-3.5 py-2 text-xs font-bold text-navy hover:border-accent hover:bg-accent/15"
                      >
                        <XCircle className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                        <span>{t('dashboard.status.refuseBtn')}</span>
                      </button>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => setDeleteRegTarget(reg)}
                      aria-label={t('dashboard.events.registrations.deleteBtn')}
                      title={t('dashboard.events.registrations.deleteBtn')}
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-navy/15 bg-white text-body transition-colors hover:border-accent hover:bg-accent/15 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <Trash2 className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Registrant Detail Modal */}
        {selectedRegistrant ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="evreg-detail-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4 backdrop-blur-sm"
            onClick={() => setSelectedRegistrant(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-navy/15 bg-white shadow-[0_24px_64px_rgba(12,49,101,0.3)]"
            >
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-navy-tint px-6 py-5">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-accent">{activeRegsEvent.title[lang]}</p>
                  <h2
                    id="evreg-detail-title"
                    className="mt-0.5 break-words text-lg font-bold text-navy"
                  >
                    {selectedRegistrant.fullName}
                  </h2>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs ${regStatusBadgeClass(
                    selectedRegistrant.status
                  )}`}
                >
                  {translateChoiceValue(
                    selectedRegistrant.status,
                    APPLICATION_STATUS_OPTIONS,
                    lang
                  )}
                </span>
              </div>

              <div className="ekc-scrollbar flex-1 space-y-3.5 overflow-y-auto p-6">
                <div className="rounded-2xl bg-navy-tint/45 p-3.5">
                  <p className="text-xs font-semibold text-body/80">
                    {t('dashboard.modal.submittedAt')}
                  </p>
                  <p className="mt-1 text-sm font-bold text-navy tabular-nums">
                    {formatDateTime(selectedRegistrant.timestamp, lang)}
                  </p>
                </div>
                <div className="rounded-2xl bg-navy-tint/45 p-3.5">
                  <p className="text-xs font-semibold text-body/80">{t('dashboard.modal.email')}</p>
                  <p dir="ltr" className="mt-1 break-all text-start text-sm font-bold text-navy">
                    {selectedRegistrant.email}
                  </p>
                </div>
                <div className="rounded-2xl bg-navy-tint/45 p-3.5">
                  <p className="text-xs font-semibold text-body/80">
                    {t('dashboard.modal.phoneNumber')}
                  </p>
                  <p dir="ltr" className="mt-1 text-start text-sm font-bold text-navy tabular-nums">
                    {selectedRegistrant.phoneNumber}
                  </p>
                </div>
                <div className="rounded-2xl bg-navy-tint/45 p-3.5">
                  <p className="text-xs font-semibold text-body/80">
                    {t('dashboard.modal.facultySpeciality')}
                  </p>
                  <p className="mt-1 text-sm font-bold text-navy">
                    {formatFacultySpeciality(selectedRegistrant.facultySpeciality, lang)}
                  </p>
                </div>
                <div className="rounded-2xl bg-navy-tint/45 p-3.5">
                  <p className="text-xs font-semibold text-body/80">
                    {t('dashboard.modal.yearLevel')}
                  </p>
                  <p className="mt-1 text-sm font-bold text-navy">
                    {formatYearLevel(selectedRegistrant.yearLevel, lang)}
                  </p>
                </div>
                {selectedRegistrant.notes ? (
                  <div className="rounded-2xl border border-navy/10 bg-white p-3.5">
                    <p className="text-xs font-semibold text-navy-light">
                      {t('dashboard.events.registrations.notes')}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-navy">
                      {selectedRegistrant.notes}
                    </p>
                  </div>
                ) : null}
              </div>

              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-navy-tint px-6 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  {selectedRegistrant.status !== 'Accepted' ? (
                    <button
                      type="button"
                      onClick={() => handleUpdateRegStatus(selectedRegistrant, 'Accepted')}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-navy-light"
                    >
                      <Check className="h-4 w-4" strokeWidth={2.3} aria-hidden="true" />
                      <span>{t('dashboard.status.acceptBtn')}</span>
                    </button>
                  ) : null}
                  {selectedRegistrant.status !== 'Refused' ? (
                    <button
                      type="button"
                      onClick={() => handleUpdateRegStatus(selectedRegistrant, 'Refused')}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-navy/20 bg-white px-4 py-2 text-xs font-bold text-navy hover:border-accent hover:bg-accent/15"
                    >
                      <XCircle className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                      <span>{t('dashboard.status.refuseBtn')}</span>
                    </button>
                  ) : null}
                  {selectedRegistrant.status !== 'Awaiting Approval' ? (
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateRegStatus(selectedRegistrant, 'Awaiting Approval')
                      }
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-navy/15 bg-navy-tint/60 px-3.5 py-2 text-xs font-semibold text-navy hover:bg-navy-tint"
                    >
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                      <span>{t('dashboard.status.resetBtn')}</span>
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setDeleteRegTarget(selectedRegistrant)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-navy/15 bg-white px-3.5 py-2 text-xs font-semibold text-body transition-colors hover:border-accent hover:bg-accent/15 hover:text-navy"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    <span>{t('dashboard.events.registrations.deleteBtn')}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedRegistrant(null)}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-navy px-5 py-2 text-xs font-bold text-white hover:bg-navy-light"
                >
                  {t('dashboard.modal.close')}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {/* Delete Event Registration Confirmation Modal */}
        {deleteRegTarget ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="evreg-delete-title"
            className="fixed inset-0 z-[60] flex items-center justify-center bg-navy/60 p-4 backdrop-blur-sm"
            onClick={() => setDeleteRegTarget(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-navy/15 bg-white p-6 shadow-[0_24px_64px_rgba(12,49,101,0.3)]"
            >
              <h2 id="evreg-delete-title" className="text-lg font-bold text-navy">
                {t('dashboard.events.registrations.confirmDeleteTitle')}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-body">
                {t('dashboard.events.registrations.confirmDeleteBody', {
                  name: deleteRegTarget.fullName,
                })}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setDeleteRegTarget(null)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-navy/20 bg-white px-5 py-2 text-sm font-semibold text-navy hover:bg-navy-tint/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {t('dashboard.events.cancelBtn')}
                </button>

                <button
                  type="button"
                  onClick={handleConfirmDeleteRegistration}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-navy px-5 py-2 text-sm font-bold text-white hover:bg-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Trash2 className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>{t('dashboard.events.registrations.confirmDeleteBtn')}</span>
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {qrTarget ? <EventQrModal event={qrTarget} onClose={() => setQrTarget(null)} /> : null}
        {renderToast()}
      </div>
    );
  }

  // --- Main Events Manager View ---
  return (
    <div className="space-y-5">
      {eventsMode !== 'live' ? (
        <div className="flex items-start gap-3 rounded-2xl border border-accent/60 bg-white px-5 py-4 text-sm font-medium text-navy shadow-[0_6px_20px_rgba(12,49,101,0.06)]">
          <FileSpreadsheet
            className="mt-0.5 h-5 w-5 shrink-0 text-accent"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>{t('dashboard.events.redeployBanner')}</span>
        </div>
      ) : null}

      {/* Events Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-navy/10 bg-white px-4 py-3.5 shadow-[0_6px_22px_rgba(12,49,101,0.06)] sm:px-6">
        <div>
          <h2 className="text-base font-bold text-navy sm:text-lg">
            {t('dashboard.events.sectionTitle')}
          </h2>
          <p className="mt-0.5 text-xs text-body sm:text-sm">
            {t('dashboard.events.sectionSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-bold text-navy shadow-[0_4px_14px_rgba(240,156,65,0.3)] transition-colors duration-150 hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4 shrink-0" strokeWidth={2.4} aria-hidden="true" />
            <span>{t('dashboard.events.addBtn')}</span>
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-navy/15 bg-navy-tint/60 px-4 py-2 text-sm font-semibold text-navy transition-colors duration-150 hover:bg-navy-tint disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <RefreshCw
              className={`h-4 w-4 shrink-0 ${refreshing ? 'animate-spin' : ''}`}
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>
              {refreshing ? t('dashboard.actions.refreshing') : t('dashboard.actions.refresh')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportEventsExcel()}
            disabled={events.length === 0 || exporting}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-navy/20 bg-white px-4 py-2 text-sm font-semibold text-navy transition-colors duration-150 hover:bg-navy-tint/60 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Download className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{t('dashboard.events.exportExcel')}</span>
          </button>

          <button
            type="button"
            onClick={onLock}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-navy/20 bg-white px-4 py-2 text-sm font-semibold text-navy transition-colors duration-150 hover:bg-navy-tint/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Lock className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{t('dashboard.actions.lock')}</span>
          </button>
        </div>
      </div>

      {/* Events KPI Cards (by Status) */}
      <section
        aria-label={t('dashboard.events.sectionTitle')}
        className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4"
      >
        <article className="rounded-3xl border border-navy/10 bg-white p-5 shadow-[0_8px_28px_rgba(12,49,101,0.06)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-body sm:text-sm">
              {t('dashboard.events.stats.total')}
            </span>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy text-white">
              <CalendarDays className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-navy tabular-nums sm:text-4xl">
            {stats.total}
          </p>
        </article>

        <article className="rounded-3xl border border-navy/10 bg-white p-5 shadow-[0_8px_28px_rgba(12,49,101,0.06)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-body sm:text-sm">
              {t('dashboard.events.stats.openForRegistration')}
            </span>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-navy">
              <Ticket className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-navy tabular-nums sm:text-4xl">
            {stats.openForRegistration}
          </p>
        </article>

        <article className="rounded-3xl border border-navy/10 bg-white p-5 shadow-[0_8px_28px_rgba(12,49,101,0.06)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-body sm:text-sm">
              {t('dashboard.events.stats.upcoming')}
            </span>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy-tint text-navy">
              <Clock className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-navy tabular-nums sm:text-4xl">
            {stats.upcoming}
          </p>
        </article>

        <article className="rounded-3xl border border-navy/10 bg-white p-5 shadow-[0_8px_28px_rgba(12,49,101,0.06)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-body sm:text-sm">
              {t('dashboard.events.stats.finished')}
            </span>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy-tint text-navy-light">
              <CheckCircle2 className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-navy tabular-nums sm:text-4xl">
            {stats.finished}
          </p>
        </article>
      </section>

      {/* Status Filter Tabs & Search */}
      <div className="space-y-3 rounded-2xl border border-navy/10 bg-white p-4 shadow-[0_6px_22px_rgba(12,49,101,0.05)]">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { value: 'all', label: t('dashboard.events.statusFilter.all'), count: stats.total },
              {
                value: 'open_for_registration',
                label: t('dashboard.events.statusFilter.open_for_registration'),
                count: stats.openForRegistration,
              },
              {
                value: 'upcoming',
                label: t('dashboard.events.statusFilter.upcoming'),
                count: stats.upcoming,
              },
              {
                value: 'finished',
                label: t('dashboard.events.statusFilter.finished'),
                count: stats.finished,
              },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                  active
                    ? 'border-navy bg-navy text-white'
                    : 'border-navy/15 bg-navy-tint/40 text-navy hover:bg-navy-tint'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-white text-navy'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-body/60"
              strokeWidth={2}
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('dashboard.events.searchPlaceholder')}
              className="min-h-[44px] w-full select-text rounded-xl border border-navy/15 bg-white pe-4 ps-10 py-2.5 text-sm text-navy placeholder:text-body/55 focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            />
          </div>

          <p className="text-xs font-semibold text-navy/80 tabular-nums sm:text-sm">
            {t('dashboard.events.showing', {
              count: filteredEvents.length,
              total: events.length,
            })}
          </p>
        </div>
      </div>

      {/* Events List */}
      {filteredEvents.length === 0 ? (
        <div className="rounded-3xl border border-navy/10 bg-white px-6 py-14 text-center shadow-[0_8px_28px_rgba(12,49,101,0.05)]">
          <p className="text-sm font-medium text-body sm:text-base">
            {t('dashboard.events.empty')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredEvents.map((ev) => {
            const IconComponent = EVENT_ICON_MAP[ev.icon] || Presentation;
            const dateLabel = formatEventDateLabel(ev, lang);
            const regCount = ev.registeredCount || 0;
            const showRegsButton = ev.status === 'open_for_registration' || regCount > 0;

            return (
              <article
                key={ev.id}
                className={`flex flex-col justify-between rounded-3xl border bg-white p-5 shadow-[0_8px_24px_rgba(12,49,101,0.06)] transition-[border-color,box-shadow] duration-200 hover:border-navy/25 hover:shadow-[0_12px_32px_rgba(12,49,101,0.1)] sm:p-6 ${
                  ev.status === 'finished' ? 'border-navy/15 opacity-85' : 'border-navy/10'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-navy-tint text-navy"
                      >
                        <IconComponent className="h-5 w-5" strokeWidth={1.85} />
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] ${eventStatusBadgeClass(
                            ev.status
                          )}`}
                        >
                          {eventStatusLabel(ev.status)}
                        </span>
                        {ev.featured ? (
                          <span className="inline-flex items-center rounded-full border border-accent bg-accent/20 px-2.5 py-0.5 text-[11px] font-bold text-navy">
                            {t('events.badges.featured')}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <span className="inline-flex items-center rounded-full border border-navy/15 bg-navy-tint/60 px-2.5 py-1 text-[11px] font-semibold text-navy">
                      {dateLabel}
                    </span>
                  </div>

                  <h3
                    translate={ev.keepTitleUntranslated ? 'no' : undefined}
                    className="mt-4 line-clamp-2 break-words text-base font-bold leading-snug text-navy sm:text-lg"
                  >
                    {ev.title[lang]}
                  </h3>

                  <p className="mt-2 line-clamp-3 break-words text-sm leading-relaxed text-body">
                    {ev.description[lang]}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-navy/80">
                    <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={2} aria-hidden="true" />
                      <span className="truncate">{ev.location[lang]}</span>
                    </span>
                    {ev.accessType === 'registration' && ev.maxPlaces ? (
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Ticket className="h-3.5 w-3.5 shrink-0 text-navy-light" strokeWidth={2} aria-hidden="true" />
                        <span>
                          {ev.acceptedCount || 0} / {ev.maxPlaces}
                        </span>
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-navy-tint pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {showRegsButton ? (
                      <button
                        type="button"
                        onClick={() => openEventRegistrations(ev)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-bold text-navy shadow-sm transition-colors hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-sm"
                      >
                        <Users className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                        <span>
                          {t('dashboard.events.registrationsBtn', { count: regCount })}
                        </span>
                      </button>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => setQrTarget(ev)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-navy/15 bg-white px-3.5 py-2 text-xs font-bold text-navy transition-colors hover:bg-navy hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-sm"
                    >
                      <QrCode className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>{t('dashboard.events.qrBtn')}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(ev)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-navy/15 bg-navy-tint/60 px-4 py-2 text-xs font-bold text-navy transition-colors hover:bg-navy hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-sm"
                    >
                      <Pencil className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>{t('dashboard.events.editBtn')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(ev)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-navy/15 bg-white px-4 py-2 text-xs font-semibold text-body transition-colors hover:border-accent hover:bg-accent/15 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-sm"
                    >
                      <Trash2 className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span>{t('dashboard.events.deleteBtn')}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Event Modal */}
      {editorOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-editor-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4 backdrop-blur-sm"
          onClick={() => setEditorOpen(false)}
        >
          <form
            onSubmit={handleSaveSubmit}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-navy/15 bg-white shadow-[0_24px_64px_rgba(12,49,101,0.32)]"
          >
            {/* Sticky Header */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-navy-tint bg-white px-6 py-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-accent">
                  {t('dashboard.tabs.events')}
                </p>
                <h2 id="event-editor-title" className="mt-0.5 text-xl font-bold text-navy">
                  {draft.id
                    ? t('dashboard.events.modal.editTitle')
                    : t('dashboard.events.modal.addTitle')}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label={t('dashboard.modal.close')}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-navy/15 bg-navy-tint/50 text-navy transition-colors hover:bg-navy-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="ekc-scrollbar flex-1 space-y-6 overflow-y-auto p-6">
              {formError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-accent bg-accent/15 px-4 py-3 text-sm font-semibold text-navy"
                >
                  {formError}
                </div>
              ) : null}

              {/* Event Status Selector (3 states) */}
              <div>
                <p className="mb-2 text-sm font-bold text-navy">
                  {t('dashboard.events.modal.statusLabel')}
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(
                    [
                      { value: 'upcoming', label: t('events.badges.upcoming') },
                      {
                        value: 'open_for_registration',
                        label: t('events.badges.openForRegistration'),
                      },
                      { value: 'finished', label: t('events.badges.finished') },
                    ] as const
                  ).map((st) => {
                    const active = draft.status === st.value;
                    return (
                      <button
                        key={st.value}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, status: st.value }))}
                        className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-sm ${
                          active
                            ? st.value === 'open_for_registration'
                              ? 'border-accent bg-accent text-navy'
                              : 'border-navy bg-navy text-white'
                            : 'border-navy/15 bg-white text-navy hover:bg-navy-tint/60'
                        }`}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>
                {draft.status === 'finished' ? (
                  <p className="mt-2 text-xs font-medium text-navy-light">
                    {t('dashboard.events.modal.statusFinishedHint')}
                  </p>
                ) : null}
              </div>

              {/* Icon Selector */}
              <div>
                <p className="mb-2 text-sm font-bold text-navy">
                  {t('dashboard.events.modal.iconLabel')}
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {EVENT_ICON_OPTIONS.map((opt) => {
                    const IconComp = EVENT_ICON_MAP[opt.value];
                    const selected = draft.icon === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, icon: opt.value }))}
                        className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-start text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                          selected
                            ? 'border-navy bg-navy text-white'
                            : 'border-navy/15 bg-navy-tint/40 text-navy hover:bg-navy-tint'
                        }`}
                      >
                        <IconComp className="h-4 w-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />
                        <span className="truncate">{opt.label[lang]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Access Type, Seat Capacity & Toggles */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-3">
                  <div>
                    <p className="mb-2 text-sm font-bold text-navy">
                      {t('dashboard.events.modal.accessLabel')}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {(['open', 'registration'] as const).map((access) => {
                        const active = draft.accessType === access;
                        return (
                          <button
                            key={access}
                            type="button"
                            onClick={() => setDraft((prev) => ({ ...prev, accessType: access }))}
                            className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                              active
                                ? 'border-navy bg-navy text-white'
                                : 'border-navy/15 bg-white text-navy hover:bg-navy-tint/60'
                            }`}
                          >
                            {access === 'open'
                              ? t('events.badges.open')
                              : t('events.badges.registration')}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {draft.accessType === 'registration' ? (
                    <div>
                      <label
                        htmlFor="event-max-places"
                        className="mb-1.5 block text-xs font-bold text-navy"
                      >
                        {t('dashboard.events.modal.maxPlacesLabel')}
                      </label>
                      <input
                        id="event-max-places"
                        type="number"
                        min={1}
                        max={2000}
                        value={draft.maxPlacesInput}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, maxPlacesInput: e.target.value }))
                        }
                        placeholder={t('dashboard.events.modal.maxPlacesPlaceholder')}
                        className="min-h-[44px] w-full select-text rounded-xl border border-navy/15 bg-white px-4 py-2 text-sm text-navy tabular-nums placeholder:text-body/50 focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      />
                    </div>
                  ) : null}
                </div>

                <div className="flex flex-col justify-center gap-2.5 pt-1">
                  <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 rounded-xl border border-navy/10 bg-navy-tint/35 px-3.5 py-2 text-xs font-semibold text-navy sm:text-sm">
                    <input
                      type="checkbox"
                      checked={draft.featured}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, featured: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-navy/30 accent-navy"
                    />
                    <span>{t('dashboard.events.modal.featuredLabel')}</span>
                  </label>

                  <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 rounded-xl border border-navy/10 bg-navy-tint/35 px-3.5 py-2 text-xs font-semibold text-navy sm:text-sm">
                    <input
                      type="checkbox"
                      checked={draft.keepTitleUntranslated}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          keepTitleUntranslated: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded border-navy/30 accent-navy"
                    />
                    <span>{t('dashboard.events.modal.keepUntranslatedLabel')}</span>
                  </label>
                </div>
              </div>

              {/* Trilingual Content Tabs (Title, Description, Location) */}
              <div className="rounded-2xl border border-navy/10 bg-navy-tint/30 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-xl border border-navy/10 bg-white p-1">
                    {(
                      [
                        { code: 'ar', label: 'العربية *' },
                        { code: 'fr', label: 'Français' },
                        { code: 'en', label: 'English' },
                      ] as const
                    ).map((tab) => {
                      const active = editorLangTab === tab.code;
                      return (
                        <button
                          key={tab.code}
                          type="button"
                          onClick={() => setEditorLangTab(tab.code)}
                          className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                            active
                              ? 'bg-navy text-white'
                              : 'text-navy hover:bg-navy-tint/70'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <p className="mt-2.5 text-xs text-body">
                  {t('dashboard.events.modal.langHint')}
                </p>

                <div
                  dir={editorLangTab === 'ar' ? 'rtl' : 'ltr'}
                  className="mt-4 space-y-4"
                >
                  <div>
                    <label
                      htmlFor="event-title-input"
                      className="mb-1.5 block text-xs font-bold text-navy sm:text-sm"
                    >
                      {t('dashboard.events.modal.titleLabel')}{' '}
                      <span className="text-body/70">({editorLangTab.toUpperCase()})</span>
                    </label>
                    <input
                      id="event-title-input"
                      type="text"
                      value={
                        draft.keepTitleUntranslated && editorLangTab !== 'ar'
                          ? draft.title.ar
                          : draft.title[editorLangTab]
                      }
                      disabled={draft.keepTitleUntranslated && editorLangTab !== 'ar'}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          title: { ...prev.title, [editorLangTab]: val },
                        }));
                        if (formError) setFormError(null);
                      }}
                      placeholder={
                        editorLangTab === 'ar'
                          ? t('dashboard.events.modal.titlePlaceholderAr')
                          : editorLangTab === 'fr'
                            ? t('dashboard.events.modal.titlePlaceholderFr')
                            : t('dashboard.events.modal.titlePlaceholderEn')
                      }
                      className="min-h-[46px] w-full select-text rounded-xl border border-navy/15 bg-white px-4 py-2.5 text-sm text-navy placeholder:text-body/50 disabled:bg-navy-tint/50 disabled:text-body focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="event-desc-input"
                      className="mb-1.5 block text-xs font-bold text-navy sm:text-sm"
                    >
                      {t('dashboard.events.modal.descriptionLabel')}{' '}
                      <span className="text-body/70">({editorLangTab.toUpperCase()})</span>
                    </label>
                    <textarea
                      id="event-desc-input"
                      rows={3}
                      value={draft.description[editorLangTab]}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          description: { ...prev.description, [editorLangTab]: val },
                        }));
                        if (formError) setFormError(null);
                      }}
                      placeholder={
                        editorLangTab === 'ar'
                          ? t('dashboard.events.modal.descriptionPlaceholderAr')
                          : editorLangTab === 'fr'
                            ? t('dashboard.events.modal.descriptionPlaceholderFr')
                            : t('dashboard.events.modal.descriptionPlaceholderEn')
                      }
                      className="w-full select-text rounded-xl border border-navy/15 bg-white px-4 py-3 text-sm text-navy placeholder:text-body/50 focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="event-location-input"
                      className="mb-1.5 block text-xs font-bold text-navy sm:text-sm"
                    >
                      {t('dashboard.events.modal.locationLabel')}{' '}
                      <span className="text-body/70">({editorLangTab.toUpperCase()})</span>
                    </label>
                    <input
                      id="event-location-input"
                      type="text"
                      value={draft.location[editorLangTab]}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          location: { ...prev.location, [editorLangTab]: val },
                        }));
                      }}
                      placeholder={
                        editorLangTab === 'ar'
                          ? t('dashboard.events.modal.locationPlaceholderAr')
                          : editorLangTab === 'fr'
                            ? t('dashboard.events.modal.locationPlaceholderFr')
                            : t('dashboard.events.modal.locationPlaceholderEn')
                      }
                      className="min-h-[46px] w-full select-text rounded-xl border border-navy/15 bg-white px-4 py-2.5 text-sm text-navy placeholder:text-body/50 focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    />
                  </div>
                </div>
              </div>

              {/* Last Field: Date Picker (optional — empty means upcoming / Coming soon) */}
              <div>
                <label
                  htmlFor="event-date-picker"
                  className="mb-1.5 block text-xs font-bold text-navy sm:text-sm"
                >
                  {t('dashboard.events.modal.dateFieldLabel')}
                </label>
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    id="event-date-picker"
                    type="date"
                    dir="ltr"
                    value={draft.eventDate}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, eventDate: e.target.value }))
                    }
                    className="min-h-[46px] flex-1 select-text rounded-xl border border-navy/15 bg-white px-4 py-2.5 text-sm text-navy tabular-nums focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  />
                  {draft.eventDate ? (
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, eventDate: '' }))}
                      className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-navy/15 bg-navy-tint/50 px-3.5 py-2 text-xs font-semibold text-navy hover:bg-navy-tint"
                    >
                      {t('dashboard.events.modal.clearDate')}
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-navy-tint bg-white px-6 py-4">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-navy/20 bg-white px-5 py-2.5 text-sm font-semibold text-navy transition-colors hover:bg-navy-tint/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {t('dashboard.events.cancelBtn')}
              </button>

              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-accent px-6 py-2.5 text-sm font-bold text-navy shadow-[0_6px_18px_rgba(240,156,65,0.3)] transition-colors hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                <Check className="h-4 w-4 shrink-0" strokeWidth={2.4} aria-hidden="true" />
                <span>{t('dashboard.events.modal.saveBtn')}</span>
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Delete Confirmation Modal */}
      {deleteTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-delete-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4 backdrop-blur-sm"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-navy/15 bg-white p-6 shadow-[0_24px_64px_rgba(12,49,101,0.3)]"
          >
            <h2 id="event-delete-title" className="text-lg font-bold text-navy">
              {t('dashboard.events.confirmDeleteTitle')}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-body">
              {t('dashboard.events.confirmDeleteBody', {
                title: deleteTarget.title[lang],
              })}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-navy/20 bg-white px-5 py-2 text-sm font-semibold text-navy hover:bg-navy-tint/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {t('dashboard.events.cancelBtn')}
              </button>

              <button
                type="button"
                onClick={handleConfirmDelete}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-navy px-5 py-2 text-sm font-bold text-white hover:bg-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Trash2 className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>{t('dashboard.events.confirmDeleteBtn')}</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {qrTarget ? <EventQrModal event={qrTarget} onClose={() => setQrTarget(null)} /> : null}
      {renderToast()}
    </div>
  );
}
