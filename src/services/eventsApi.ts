import { SITE_CONFIG } from '../config';
import {
  UPCOMING_EVENTS,
  type ClubEvent,
  type EventAccessType,
  type EventIconKey,
  type SupportedLanguage,
} from '../data/events';
import { LeaderAuthError } from './registrationApi';

const EVENTS_CACHE_KEY = 'ekc_events_cache_v1';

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

  const dateAr = String(raw.date?.ar || '').trim() || 'قريبًا';
  const dateFr = String(raw.date?.fr || '').trim() || 'Bientôt';
  const dateEn = String(raw.date?.en || '').trim() || 'Coming soon';

  return {
    id:
      String(raw.id || '').trim() ||
      `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    icon: normalizeIcon(raw.icon),
    featured: Boolean(raw.featured),
    accessType: normalizeAccessType(raw.accessType),
    keepTitleUntranslated,
    date: { ar: dateAr, fr: dateFr, en: dateEn },
    title: { ar: titleAr, fr: titleFr, en: titleEn },
    description: { ar: descAr, fr: descFr, en: descEn },
  };
}

export function getCachedEvents(): ClubEvent[] {
  try {
    const raw = localStorage.getItem(EVENTS_CACHE_KEY);
    if (!raw) return UPCOMING_EVENTS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return UPCOMING_EVENTS;
    const normalized = parsed
      .map((item) => normalizeClubEvent(item as Partial<ClubEvent>))
      .filter((item) => item.title.ar.length > 0);
    return normalized.length > 0 ? normalized : UPCOMING_EVENTS;
  } catch {
    return UPCOMING_EVENTS;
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

    // Older Apps Script deployments reject ?action=getEvents without ?key=... as UNAUTHORIZED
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

  // Never send event POST payloads to an older Code.gs deployment (which only handles registrations)
  if (!endpoint || !liveBackendReady) {
    const current = getCachedEvents();
    const exists = current.some((item) => item.id === normalized.id);
    const nextEvents = exists
      ? current.map((item) => (item.id === normalized.id ? normalized : item))
      : [...current, normalized];
    writeCachedEvents(nextEvents);
    return {
      mode: endpoint ? 'redeploy_required' : 'local',
      events: nextEvents,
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
      events: nextEvents,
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
