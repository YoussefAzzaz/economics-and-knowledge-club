import { useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import writeXlsxFile, { type Row } from 'write-excel-file/browser';
import {
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Camera,
  Check,
  Download,
  FileSpreadsheet,
  Film,
  Laptop,
  Lock,
  Megaphone,
  Pencil,
  Plus,
  Presentation,
  RefreshCw,
  Rocket,
  Search,
  Star,
  Ticket,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { ClubEvent, EventAccessType, EventIconKey, SupportedLanguage } from '../data/events';
import {
  EVENT_ICON_OPTIONS,
  deleteEventFromSheet,
  saveEventToSheet,
  type EventsSyncMode,
} from '../services/eventsApi';
import { LeaderAuthError } from '../services/registrationApi';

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
  keepTitleUntranslated: boolean;
  date: Record<SupportedLanguage, string>;
  title: Record<SupportedLanguage, string>;
  description: Record<SupportedLanguage, string>;
}

function createEmptyDraft(): EventDraft {
  return {
    icon: 'presentation',
    featured: false,
    accessType: 'open',
    keepTitleUntranslated: false,
    date: { ar: 'قريبًا', fr: 'Bientôt', en: 'Coming soon' },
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
    keepTitleUntranslated: Boolean(event.keepTitleUntranslated),
    date: { ...event.date },
    title: { ...event.title },
    description: { ...event.description },
  };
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

  const [searchQuery, setSearchQuery] = useState('');
  const [notice, setNotice] = useState<{ kind: 'success' | 'warning'; text: string } | null>(null);
  const [exporting, setExporting] = useState(false);

  // Add / Edit modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorLangTab, setEditorLangTab] = useState<SupportedLanguage>('ar');
  const [draft, setDraft] = useState<EventDraft>(createEmptyDraft);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<ClubEvent | null>(null);
  const [deleting, setDeleting] = useState(false);

  const stats = useMemo(() => {
    let featured = 0;
    let open = 0;
    let registration = 0;
    for (const ev of events) {
      if (ev.featured) featured += 1;
      if (ev.accessType === 'open') open += 1;
      else registration += 1;
    }
    return { total: events.length, featured, open, registration };
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return events;
    return events.filter((ev) => {
      const haystack = [
        ev.title.ar,
        ev.title.fr,
        ev.title.en,
        ev.description.ar,
        ev.description.fr,
        ev.description.en,
        ev.date.ar,
        ev.date.fr,
        ev.date.en,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [events, searchQuery]);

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

  const handleSaveSubmit = async (e: FormEvent) => {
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

    setSaving(true);
    setFormError(null);
    setNotice(null);

    try {
      const result = await saveEventToSheet({
        passcode: activeKey,
        event: draft,
        liveBackendReady: eventsMode === 'live',
      });

      onEventsUpdated(result.events, result.mode);
      setEditorOpen(false);
      setNotice({
        kind: result.mode === 'live' ? 'success' : 'warning',
        text:
          result.mode === 'live'
            ? t('dashboard.events.savedLive')
            : t('dashboard.events.savedLocal'),
      });
    } catch (err) {
      if (err instanceof LeaderAuthError) {
        setEditorOpen(false);
        onAuthExpired();
        return;
      }
      setFormError(t('dashboard.events.saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setNotice(null);

    try {
      const result = await deleteEventFromSheet({
        passcode: activeKey,
        eventId: deleteTarget.id,
        liveBackendReady: eventsMode === 'live',
      });
      onEventsUpdated(result.events, result.mode);
      setDeleteTarget(null);
      setNotice({
        kind: result.mode === 'live' ? 'success' : 'warning',
        text:
          result.mode === 'live'
            ? t('dashboard.events.deletedLive')
            : t('dashboard.events.deletedLocal'),
      });
    } catch (err) {
      if (err instanceof LeaderAuthError) {
        setDeleteTarget(null);
        onAuthExpired();
        return;
      }
      setNotice({ kind: 'warning', text: t('dashboard.events.deleteFailed') });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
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
        'Date (AR)',
        'Date (FR)',
        'Date (EN)',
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
        { value: ev.date.ar, type: String },
        { value: ev.date.fr, type: String },
        { value: ev.date.en, type: String },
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
        columns: [
          { width: 26 },
          { width: 8 },
          { width: 14 },
          { width: 10 },
          { width: 14 },
          { width: 22 },
          { width: 14 },
          { width: 14 },
          { width: 14 },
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

      {notice ? (
        <div
          role="status"
          aria-live="polite"
          className={`flex items-start justify-between gap-3 rounded-2xl border px-5 py-4 text-sm font-semibold text-navy shadow-[0_6px_20px_rgba(12,49,101,0.06)] ${
            notice.kind === 'success'
              ? 'border-navy/20 bg-white'
              : 'border-accent bg-accent/15'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label={t('dashboard.modal.close')}
            className="inline-flex min-h-[28px] min-w-[28px] shrink-0 items-center justify-center rounded-lg text-navy hover:bg-navy-tint/60"
          >
            <X className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          </button>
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

      {/* Events KPI Cards */}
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
              {t('dashboard.events.stats.featured')}
            </span>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-navy">
              <Star className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-navy tabular-nums sm:text-4xl">
            {stats.featured}
          </p>
        </article>

        <article className="rounded-3xl border border-navy/10 bg-white p-5 shadow-[0_8px_28px_rgba(12,49,101,0.06)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-body sm:text-sm">
              {t('dashboard.events.stats.open')}
            </span>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy-tint text-navy">
              <Users className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-navy tabular-nums sm:text-4xl">
            {stats.open}
          </p>
        </article>

        <article className="rounded-3xl border border-navy/10 bg-white p-5 shadow-[0_8px_28px_rgba(12,49,101,0.06)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-body sm:text-sm">
              {t('dashboard.events.stats.registration')}
            </span>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy-tint text-navy-light">
              <Ticket className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-navy tabular-nums sm:text-4xl">
            {stats.registration}
          </p>
        </article>
      </section>

      {/* Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-navy/10 bg-white p-4 shadow-[0_6px_22px_rgba(12,49,101,0.05)]">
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
            const accessLabel =
              ev.accessType === 'open'
                ? t('events.badges.open')
                : t('events.badges.registration');

            return (
              <article
                key={ev.id}
                className="flex flex-col justify-between rounded-3xl border border-navy/10 bg-white p-5 shadow-[0_8px_24px_rgba(12,49,101,0.06)] transition-[border-color,box-shadow] duration-200 hover:border-navy/25 hover:shadow-[0_12px_32px_rgba(12,49,101,0.1)] sm:p-6"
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
                        {ev.featured ? (
                          <span className="inline-flex items-center rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-navy">
                            {t('events.badges.featured')}
                          </span>
                        ) : null}
                        <span className="inline-flex items-center rounded-full border border-navy/15 bg-navy-tint/60 px-2.5 py-0.5 text-[11px] font-semibold text-navy">
                          {ev.date[lang]}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        ev.accessType === 'open'
                          ? 'bg-navy text-white'
                          : 'border border-navy/20 bg-navy-tint/70 text-navy'
                      }`}
                    >
                      {accessLabel}
                    </span>
                  </div>

                  <h3
                    translate={ev.keepTitleUntranslated ? 'no' : undefined}
                    className="mt-4 text-base font-bold leading-snug text-navy sm:text-lg"
                  >
                    {ev.title[lang]}
                  </h3>

                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-body">
                    {ev.description[lang]}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-navy-tint pt-4">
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
          onClick={() => !saving && setEditorOpen(false)}
        >
          <form
            onSubmit={handleSaveSubmit}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-navy/15 bg-white shadow-[0_24px_64px_rgba(12,49,101,0.32)]"
          >
            {/* Sticky Header */}
            <div className="flex items-center justify-between gap-3 border-b border-navy-tint bg-white px-6 py-5">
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
                disabled={saving}
                onClick={() => setEditorOpen(false)}
                aria-label={t('dashboard.modal.close')}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-navy/15 bg-navy-tint/50 text-navy transition-colors hover:bg-navy-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              {formError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-accent bg-accent/15 px-4 py-3 text-sm font-semibold text-navy"
                >
                  {formError}
                </div>
              ) : null}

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

              {/* Access Type & Toggles */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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

              {/* Trilingual Content Tabs */}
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
                      htmlFor="event-date-input"
                      className="mb-1.5 block text-xs font-bold text-navy sm:text-sm"
                    >
                      {t('dashboard.events.modal.dateLabel')}{' '}
                      <span className="text-body/70">({editorLangTab.toUpperCase()})</span>
                    </label>
                    <input
                      id="event-date-input"
                      type="text"
                      value={draft.date[editorLangTab]}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          date: { ...prev.date, [editorLangTab]: val },
                        }));
                      }}
                      placeholder={
                        editorLangTab === 'ar'
                          ? t('dashboard.events.modal.datePlaceholderAr')
                          : editorLangTab === 'fr'
                            ? t('dashboard.events.modal.datePlaceholderFr')
                            : t('dashboard.events.modal.datePlaceholderEn')
                      }
                      className="min-h-[46px] w-full select-text rounded-xl border border-navy/15 bg-white px-4 py-2.5 text-sm text-navy placeholder:text-body/50 focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-navy-tint bg-white px-6 py-4">
              <button
                type="button"
                disabled={saving}
                onClick={() => setEditorOpen(false)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-navy/20 bg-white px-5 py-2.5 text-sm font-semibold text-navy transition-colors hover:bg-navy-tint/60 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {t('dashboard.events.cancelBtn')}
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-accent px-6 py-2.5 text-sm font-bold text-navy shadow-[0_6px_18px_rgba(240,156,65,0.3)] transition-colors hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                <Check className="h-4 w-4 shrink-0" strokeWidth={2.4} aria-hidden="true" />
                <span>
                  {saving
                    ? t('dashboard.events.modal.savingBtn')
                    : t('dashboard.events.modal.saveBtn')}
                </span>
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
          onClick={() => !deleting && setDeleteTarget(null)}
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
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-navy/20 bg-white px-5 py-2 text-sm font-semibold text-navy hover:bg-navy-tint/60 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {t('dashboard.events.cancelBtn')}
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-navy px-5 py-2 text-sm font-bold text-white hover:bg-navy-light disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Trash2 className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>{t('dashboard.events.confirmDeleteBtn')}</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
