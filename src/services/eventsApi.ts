import { SITE_CONFIG } from '../config';
import {
  DEFAULT_EVENT_LOCATION,
  UPCOMING_EVENTS,
  normalizeEventStatus,
  type ClubEvent,
  type EventAccessType,
  type EventIconKey,
  type EventRegistrationPayload,
  type EventRegistrationRecord,
  type SupportedLanguage,
} from '../data/events';
import { normalizeApplicationStatus, type ApplicationStatus } from '../data/registrationForm';
import { LeaderAuthError } from './registrationApi';

const EVENTS_CACHE_KEY = 'ekc_events_cache_v2';
const EVENT_REGISTRATIONS_CACHE_KEY = 'ekc_event_registrations_v1';

export type EventsSyncMode = 'live' | 'redeploy_required' | 'local';

export interface EventIconOption {
  value: EventIconKey;
  label: Record<SupportedLanguage, string>;
}

export const EVENT_ICON_OPTIONS: EventIconOption[] = [
  { value: 'briefcase', label: { ar: 'توظيف / مهنة', fr: 'Emploi / Carrière', en: 'Career / Job' } },
  { value: 'rocket', label: { ar: 'مقاولاتية', fr: 'Entrepreneuriat', en: 'Entrepreneurship' } },
  { value: 'film', label: { ar: 'فيديو / مونتاج', fr: 'Vidéo / Montage', en: 'Video / Editing' } },
  { value: 'camera', label: { ar: 'تصوير', fr: 'Photographie', en: 'Photography' } },
  { value: 'laptop', label: { ar: 'عمل حر / تقنية', fr: 'Freelance / Tech', en: 'Freelance / Tech' } },
  { value: 'megaphone', label: { ar: 'تسويق رقمي', fr: 'Marketing digital', en: 'Digital Marketing' } },
  { value: 'building', label: { ar: 'مؤسسات / خرجات', fr: 'Entreprises / Visites', en: 'Field Visits' } },
  { value: 'presentation', label: { ar: 'محاضرة / ندوة', fr: 'Conférence / Séminaire', en: 'Lecture / Seminar' } },
];

const VALID_ICON_SET = new Set<string>(EVENT_ICON_OPTIONS.map((item) => item.value));

function normalizeIcon(raw: unknown): EventIconKey {
  const val = String(raw || '').trim().toLowerCase();
  return VALID_ICON_SET.has(val) ? (val as EventIconKey) : 'presentation';
}

function normalizeAccessType(raw: unknown): EventAccessType {
  return String(raw || '').trim().toLowerCase() === 'open' ? 'open' : 'registration';
}

function normalizeIsoDate(raw: unknown): string {
  const str = String(raw || '').trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(str) ? str : '';
}

function normalizeMaxPlaces(raw: unknown, accessType: EventAccessType): number | null {
  if (accessType !== 'registration') return null;
  if (raw === null || raw === undefined || raw === '') return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : null;
}

export function normalizeClubEvent(raw: Partial<ClubEvent> & { id?: string }): ClubEvent {
  const titleAr = String(raw.title?.ar || '').trim();
  const keepTitleUntranslated = Boolean(raw.keepTitleUntranslated);
  const titleFr = keepTitleUntranslated
    ? titleAr
    : String(raw.title?.fr || '').trim() || titleAr;
  const titleEn = keepTitleUntranslated
    ? titleAr
    : String(raw.title?.en || '').trim() || titleAr;

  const descAr = String(raw.description?.ar || '').trim();
  const descFr = String(raw.description?.fr || '').trim() || descAr;
  const descEn = String(raw.description?.en || '').trim() || descAr;

  const locAr = String(raw.location?.ar || '').trim() || DEFAULT_EVENT_LOCATION.ar;
  const locFr = String(raw.location?.fr || '').trim() || DEFAULT_EVENT_LOCATION.fr;
  const locEn = String(raw.location?.en || '').trim() || DEFAULT_EVENT_LOCATION.en;

  const dateAr = String(raw.date?.ar || '').trim() || 'قريبًا';
  const dateFr = String(raw.date?.fr || '').trim() || 'Bientôt';
  const dateEn = String(raw.date?.en || '').trim() || 'Coming soon';

  const accessType = normalizeAccessType(raw.accessType);

  return {
    id:
      String(raw.id || '').trim() ||
      `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    icon: normalizeIcon(raw.icon),
    featured: Boolean(raw.featured),
    accessType,
    status: normalizeEventStatus(raw.status),
    eventDate: normalizeIsoDate(raw.eventDate),
    location: { ar: locAr, fr: locFr, en: locEn },
    maxPlaces: normalizeMaxPlaces(raw.maxPlaces, accessType),
    registeredCount:
      typeof raw.registeredCount === 'number' && Number.isFinite(raw.registeredCount)
        ? Math.max(0, raw.registeredCount)
        : 0,
    acceptedCount:
      typeof raw.acceptedCount === 'number' && Number.isFinite(raw.acceptedCount)
        ? Math.max(0, raw.acceptedCount)
        : 0,
    keepTitleUntranslated,
    date: { ar: dateAr, fr: dateFr, en: dateEn },
    title: { ar: titleAr, fr: titleFr, en: titleEn },
    description: { ar: descAr, fr: descFr, en: descEn },
  };
}

function readLocalRegistrations(): EventRegistrationRecord[] {
  try {
    const raw = localStorage.getItem(EVENT_REGISTRATIONS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((row) => ({
      ...row,
      status: normalizeApplicationStatus(row?.status),
    }));
  } catch {
    return [];
  }
}

function writeLocalRegistrations(rows: EventRegistrationRecord[]): void {
  try {
    localStorage.setItem(EVENT_REGISTRATIONS_CACHE_KEY, JSON.stringify(rows));
  } catch {
    // Ignore storage quota errors
  }
}

function enrichEventsWithLocalCounts(events: ClubEvent[]): ClubEvent[] {
  const regs = readLocalRegistrations();
  if (regs.length === 0) return events;
  const counts = new Map<string, { total: number; accepted: number }>();
  for (const r of regs) {
    const entry = counts.get(r.eventId) ?? { total: 0, accepted: 0 };
    entry.total += 1;
    if (r.status === 'Accepted') entry.accepted += 1;
    counts.set(r.eventId, entry);
  }
  return events.map((ev) => {
    const localCount = counts.get(ev.id);
    if (!localCount) return ev;
    return {
      ...ev,
      registeredCount: Math.max(ev.registeredCount || 0, localCount.total),
      acceptedCount: Math.max(ev.acceptedCount || 0, localCount.accepted),
    };
  });
}

export function getCachedEvents(): ClubEvent[] {
  try {
    const raw = localStorage.getItem(EVENTS_CACHE_KEY);
    if (!raw) return enrichEventsWithLocalCounts(UPCOMING_EVENTS);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return enrichEventsWithLocalCounts(UPCOMING_EVENTS);
    }
    const normalized = parsed
      .map((item) => normalizeClubEvent(item as Partial<ClubEvent>))
      .filter((item) => item.title.ar.length > 0);
    return normalized.length > 0
      ? enrichEventsWithLocalCounts(normalized)
      : enrichEventsWithLocalCounts(UPCOMING_EVENTS);
  } catch {
    return enrichEventsWithLocalCounts(UPCOMING_EVENTS);
  }
}

export function writeCachedEvents(events: ClubEvent[]): void {
  try {
    localStorage.setItem(EVENTS_CACHE_KEY, JSON.stringify(events));
  } catch {
    // Ignore storage quota errors
  }
}

export interface EventsFetchResult {
  mode: EventsSyncMode;
  events: ClubEvent[];
}

export async function fetchEventsFromSheet(): Promise<EventsFetchResult> {
  const endpoint = SITE_CONFIG.googleSheets.appsScriptUrl.trim();
  if (!endpoint) {
    return {
      mode: 'local',
      events: getCachedEvents(),
    };
  }

  try {
    const url = `${endpoint}?action=getEvents&_=${Date.now()}`;
    const response = await fetch(url, { method: 'GET' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = (await response.json()) as {
      ok?: boolean;
      error?: string;
      events?: Partial<ClubEvent>[];
    };

    if (!data.ok || !Array.isArray(data.events)) {
      return {
        mode: 'redeploy_required',
        events: getCachedEvents(),
      };
    }

    const normalized = data.events
      .map((item) => normalizeClubEvent(item))
      .filter((item) => item.title.ar.length > 0);

    const resolved = normalized.length > 0 ? normalized : UPCOMING_EVENTS;
    writeCachedEvents(resolved);

    return {
      mode: 'live',
      events: resolved,
    };
  } catch {
    return {
      mode: 'redeploy_required',
      events: getCachedEvents(),
    };
  }
}

export async function saveEventToSheet(params: {
  passcode: string;
  event: Partial<ClubEvent>;
  liveBackendReady: boolean;
}): Promise<EventsFetchResult> {
  const { passcode, event, liveBackendReady } = params;
  const endpoint = SITE_CONFIG.googleSheets.appsScriptUrl.trim();
  const normalized = normalizeClubEvent(event);

  if (!normalized.title.ar) {
    throw new Error('MISSING_ARABIC_TITLE');
  }

  // Never send event POST payloads to an older Code.gs deployment
  if (!endpoint || !liveBackendReady) {
    const current = getCachedEvents();
    const exists = current.some((item) => item.id === normalized.id);
    const nextEvents = exists
      ? current.map((item) => (item.id === normalized.id ? normalized : item))
      : [...current, normalized];
    writeCachedEvents(nextEvents);
    return {
      mode: endpoint ? 'redeploy_required' : 'local',
      events: enrichEventsWithLocalCounts(nextEvents),
    };
  }

  const cleanKey = passcode.trim();
  if (!cleanKey) {
    throw new LeaderAuthError();
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action: 'saveEvent',
      key: cleanKey,
      event: normalized,
    }),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = (await response.json()) as {
    ok?: boolean;
    error?: string;
    events?: Partial<ClubEvent>[];
  };

  if (!data.ok) {
    if (data.error === 'UNAUTHORIZED') {
      throw new LeaderAuthError();
    }
    throw new Error(data.error || 'SAVE_EVENT_FAILED');
  }

  const synced = Array.isArray(data.events)
    ? data.events.map((item) => normalizeClubEvent(item)).filter((item) => item.title.ar.length > 0)
    : getCachedEvents();
  writeCachedEvents(synced);

  return {
    mode: 'live',
    events: synced,
  };
}

export async function deleteEventFromSheet(params: {
  passcode: string;
  eventId: string;
  liveBackendReady: boolean;
}): Promise<EventsFetchResult> {
  const { passcode, eventId, liveBackendReady } = params;
  const endpoint = SITE_CONFIG.googleSheets.appsScriptUrl.trim();

  if (!endpoint || !liveBackendReady) {
    const current = getCachedEvents();
    const nextEvents = current.filter((item) => item.id !== eventId);
    writeCachedEvents(nextEvents);
    return {
      mode: endpoint ? 'redeploy_required' : 'local',
      events: enrichEventsWithLocalCounts(nextEvents),
    };
  }

  const cleanKey = passcode.trim();
  if (!cleanKey) {
    throw new LeaderAuthError();
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action: 'deleteEvent',
      key: cleanKey,
      eventId,
    }),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = (await response.json()) as {
    ok?: boolean;
    error?: string;
    events?: Partial<ClubEvent>[];
  };

  if (!data.ok) {
    if (data.error === 'UNAUTHORIZED') {
      throw new LeaderAuthError();
    }
    throw new Error(data.error || 'DELETE_EVENT_FAILED');
  }

  const synced = Array.isArray(data.events)
    ? data.events.map((item) => normalizeClubEvent(item)).filter((item) => item.title.ar.length > 0)
    : [];
  writeCachedEvents(synced);

  return {
    mode: 'live',
    events: synced,
  };
}

export async function submitEventRegistration(params: {
  payload: EventRegistrationPayload;
  liveBackendReady: boolean;
}): Promise<EventsFetchResult> {
  const { payload, liveBackendReady } = params;
  const endpoint = SITE_CONFIG.googleSheets.appsScriptUrl.trim();

  const resolvedYear =
    payload.yearLevel === 'Other' && payload.yearLevelOther.trim()
      ? `Other: ${payload.yearLevelOther.trim()}`
      : payload.yearLevel;

  const existingLocal = readLocalRegistrations();
  const localRecord: EventRegistrationRecord = {
    id: `local-evreg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    rowNumber: existingLocal.length + 2,
    timestamp: new Date().toISOString(),
    eventId: payload.eventId,
    eventTitle: payload.eventTitle,
    status: 'Awaiting Approval',
    fullName: payload.fullName.trim(),
    email: payload.email.trim(),
    phoneNumber: payload.phoneNumber.trim(),
    facultySpeciality: payload.facultySpeciality.trim(),
    yearLevel: resolvedYear,
    notes: payload.notes.trim(),
    language: payload.language,
  };

  if (!endpoint || !liveBackendReady) {
    writeLocalRegistrations([localRecord, ...existingLocal]);
    const nextEvents = enrichEventsWithLocalCounts(getCachedEvents());
    writeCachedEvents(nextEvents);
    return {
      mode: endpoint ? 'redeploy_required' : 'local',
      events: nextEvents,
    };
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    keepalive: true,
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action: 'submitEventRegistration',
      ...payload,
    }),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = (await response.json()) as {
    ok?: boolean;
    error?: string;
    events?: Partial<ClubEvent>[];
  };

  if (!data.ok) {
    throw new Error(data.error || 'EVENT_REGISTRATION_FAILED');
  }

  const synced = Array.isArray(data.events)
    ? data.events.map((item) => normalizeClubEvent(item)).filter((item) => item.title.ar.length > 0)
    : getCachedEvents();
  writeCachedEvents(synced);

  return {
    mode: 'live',
    events: synced,
  };
}

export interface EventRegistrationsFetchResult {
  mode: EventsSyncMode;
  registrations: EventRegistrationRecord[];
}

export async function fetchEventRegistrations(params: {
  passcode: string;
  liveBackendReady: boolean;
  eventId?: string;
}): Promise<EventRegistrationsFetchResult> {
  const { passcode, liveBackendReady, eventId } = params;
  const endpoint = SITE_CONFIG.googleSheets.appsScriptUrl.trim();

  const filterLocal = (rows: EventRegistrationRecord[]) =>
    eventId ? rows.filter((r) => r.eventId === eventId) : rows;

  if (!endpoint || !liveBackendReady) {
    return {
      mode: endpoint ? 'redeploy_required' : 'local',
      registrations: filterLocal(readLocalRegistrations()),
    };
  }

  const cleanKey = passcode.trim();
  if (!cleanKey) {
    throw new LeaderAuthError();
  }

  const query = new URLSearchParams({
    action: 'getEventRegistrations',
    key: cleanKey,
    _: String(Date.now()),
  });
  if (eventId) {
    query.set('eventId', eventId);
  }

  const response = await fetch(`${endpoint}?${query.toString()}`, { method: 'GET' });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = (await response.json()) as {
    ok?: boolean;
    error?: string;
    registrations?: EventRegistrationRecord[];
  };

  if (!data.ok) {
    if (data.error === 'UNAUTHORIZED') {
      throw new LeaderAuthError();
    }
    throw new Error(data.error || 'FETCH_EVENT_REGISTRATIONS_FAILED');
  }

  const records = (Array.isArray(data.registrations) ? data.registrations : []).map((row) => ({
    ...row,
    status: normalizeApplicationStatus(row?.status),
  }));

  return {
    mode: 'live',
    registrations: records,
  };
}

export async function updateEventRegistrationStatus(params: {
  passcode: string;
  record: EventRegistrationRecord;
  nextStatus: ApplicationStatus;
  liveBackendReady: boolean;
}): Promise<{ status: ApplicationStatus; events?: ClubEvent[] }> {
  const { passcode, record, nextStatus, liveBackendReady } = params;
  const endpoint = SITE_CONFIG.googleSheets.appsScriptUrl.trim();

  if (!endpoint || !liveBackendReady) {
    const localRows = readLocalRegistrations();
    const updated = localRows.map((r) =>
      r.id === record.id ? { ...r, status: nextStatus } : r
    );
    writeLocalRegistrations(updated);

    // Recompute exact local counts for every event
    const counts = new Map<string, { total: number; accepted: number }>();
    for (const r of updated) {
      const entry = counts.get(r.eventId) ?? { total: 0, accepted: 0 };
      entry.total += 1;
      if (r.status === 'Accepted') entry.accepted += 1;
      counts.set(r.eventId, entry);
    }
    const nextEvents = getCachedEvents().map((ev) => {
      const c = counts.get(ev.id) ?? { total: 0, accepted: 0 };
      return { ...ev, registeredCount: c.total, acceptedCount: c.accepted };
    });
    writeCachedEvents(nextEvents);
    return { status: nextStatus, events: nextEvents };
  }

  const cleanKey = passcode.trim();
  if (!cleanKey) {
    throw new LeaderAuthError();
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action: 'updateEventRegistrationStatus',
      key: cleanKey,
      rowNumber: record.rowNumber,
      email: record.email,
      status: nextStatus,
    }),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = (await response.json()) as {
    ok?: boolean;
    error?: string;
    status?: string;
    events?: Partial<ClubEvent>[];
  };

  if (!data.ok) {
    if (data.error === 'UNAUTHORIZED') {
      throw new LeaderAuthError();
    }
    throw new Error(data.error || 'UPDATE_EVENT_REG_STATUS_FAILED');
  }

  const syncedEvents = Array.isArray(data.events)
    ? data.events.map((item) => normalizeClubEvent(item)).filter((item) => item.title.ar.length > 0)
    : undefined;
  if (syncedEvents) {
    writeCachedEvents(syncedEvents);
  }

  return {
    status: normalizeApplicationStatus(data.status || nextStatus),
    events: syncedEvents,
  };
}

export async function deleteEventRegistrationFromSheet(params: {
  passcode: string;
  record: EventRegistrationRecord;
  liveBackendReady: boolean;
}): Promise<{ events?: ClubEvent[] }> {
  const { passcode, record, liveBackendReady } = params;
  const endpoint = SITE_CONFIG.googleSheets.appsScriptUrl.trim();

  if (!endpoint || !liveBackendReady) {
    const remaining = readLocalRegistrations().filter((row) => row.id !== record.id);
    writeLocalRegistrations(remaining);
    const counts = new Map<string, { total: number; accepted: number }>();
    for (const r of remaining) {
      const entry = counts.get(r.eventId) ?? { total: 0, accepted: 0 };
      entry.total += 1;
      if (r.status === 'Accepted') entry.accepted += 1;
      counts.set(r.eventId, entry);
    }
    const nextEvents = getCachedEvents().map((ev) => {
      const c = counts.get(ev.id) ?? { total: 0, accepted: 0 };
      return { ...ev, registeredCount: c.total, acceptedCount: c.accepted };
    });
    writeCachedEvents(nextEvents);
    return { events: nextEvents };
  }

  const cleanKey = passcode.trim();
  if (!cleanKey) {
    throw new LeaderAuthError();
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action: 'deleteEventRegistration',
      key: cleanKey,
      rowNumber: record.rowNumber,
      email: record.email,
      eventId: record.eventId,
    }),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = (await response.json()) as {
    ok?: boolean;
    error?: string;
    events?: Partial<ClubEvent>[];
  };

  if (!data.ok) {
    if (data.error === 'UNAUTHORIZED') {
      throw new LeaderAuthError();
    }
    throw new Error(data.error || 'DELETE_EVENT_REG_FAILED');
  }

  const syncedEvents = Array.isArray(data.events)
    ? data.events.map((item) => normalizeClubEvent(item)).filter((item) => item.title.ar.length > 0)
    : undefined;
  if (syncedEvents) {
    writeCachedEvents(syncedEvents);
  }

  return { events: syncedEvents };
}
