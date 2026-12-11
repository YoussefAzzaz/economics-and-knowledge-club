import { SITE_CONFIG } from '../config';
import type { RegistrationPayload, SubmissionRecord } from '../data/registrationForm';

const LOCAL_SUBMISSIONS_KEY = 'ekc_local_submissions_v1';
const PENDING_SYNC_KEY = 'ekc_pending_sync_v1';

export function isAppsScriptConfigured(): boolean {
  return Boolean(SITE_CONFIG.googleSheets.appsScriptUrl.trim());
}

function readLocalList(key: string): SubmissionRecord[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalList(key: string, rows: SubmissionRecord[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(rows));
  } catch {
    // Ignore storage quota errors
  }
}

function toLocalRecord(payload: RegistrationPayload, existingCount: number): SubmissionRecord {
  const resolvedYear =
    payload.yearLevel === 'Other' && payload.yearLevelOther.trim()
      ? `Other: ${payload.yearLevelOther.trim()}`
      : payload.yearLevel;

  return {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    rowNumber: existingCount + 2,
    timestamp: new Date().toISOString(),
    fullName: payload.fullName.trim(),
    gender: payload.gender,
    dateOfBirth: payload.dateOfBirth,
    phoneNumber: payload.phoneNumber.trim(),
    email: payload.email.trim(),
    facultySpeciality: payload.facultySpeciality.trim(),
    yearLevel: resolvedYear,
    skills: payload.skills.trim(),
    projectIdea: payload.projectIdea.trim(),
    previousClub: payload.previousClub,
    previousExperience: payload.previousExperience.trim(),
    helpOrganize: payload.helpOrganize,
    preferredRoles: payload.preferredRoles,
    thoughts: payload.thoughts.trim(),
    language: payload.language,
  };
}

/**
 * Fires the Google Apps Script write in the background without blocking the Done UI
 * or navigation back to the main site (`keepalive: true` + `mode: 'no-cors'`).
 */
export function submitRegistrationInBackground(payload: RegistrationPayload): void {
  const existingLocal = readLocalList(LOCAL_SUBMISSIONS_KEY);
  const record = toLocalRecord(payload, existingLocal.length);
  writeLocalList(LOCAL_SUBMISSIONS_KEY, [record, ...existingLocal]);

  const endpoint = SITE_CONFIG.googleSheets.appsScriptUrl.trim();
  if (!endpoint) {
    return;
  }

  void fetch(endpoint, {
    method: 'POST',
    mode: 'no-cors',
    keepalive: true,
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  }).catch(() => {
    const pending = readLocalList(PENDING_SYNC_KEY);
    writeLocalList(PENDING_SYNC_KEY, [record, ...pending]);
  });
}

export interface LeaderFetchResult {
  mode: 'live' | 'local';
  total: number;
  submissions: SubmissionRecord[];
}

export class LeaderAuthError extends Error {
  constructor() {
    super('UNAUTHORIZED');
    this.name = 'LeaderAuthError';
  }
}

export async function fetchLeaderSubmissions(passcode: string): Promise<LeaderFetchResult> {
  const endpoint = SITE_CONFIG.googleSheets.appsScriptUrl.trim();
  const cleanKey = passcode.trim();

  if (!cleanKey) {
    throw new LeaderAuthError();
  }

  if (!endpoint) {
    // Local preview mode before Apps Script URL is configured in src/config.ts
    const localRows = readLocalList(LOCAL_SUBMISSIONS_KEY);
    return {
      mode: 'local',
      total: localRows.length,
      submissions: localRows,
    };
  }

  const url = `${endpoint}?key=${encodeURIComponent(cleanKey)}&_=${Date.now()}`;
  const response = await fetch(url, {
    method: 'GET',
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = (await response.json()) as {
    ok?: boolean;
    error?: string;
    total?: number;
    submissions?: SubmissionRecord[];
  };

  if (!data.ok) {
    if (data.error === 'UNAUTHORIZED') {
      throw new LeaderAuthError();
    }
    throw new Error(data.error || 'REQUEST_FAILED');
  }

  const submissions = Array.isArray(data.submissions) ? data.submissions : [];
  return {
    mode: 'live',
    total: typeof data.total === 'number' ? data.total : submissions.length,
    submissions,
  };
}
