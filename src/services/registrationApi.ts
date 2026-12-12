import { SITE_CONFIG } from '../config';
import {
  normalizeApplicationStatus,
  type ApplicationStatus,
  type RegistrationPayload,
  type SubmissionRecord,
} from '../data/registrationForm';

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
    if (!Array.isArray(parsed)) return [];
    return parsed.map((row) => ({
      ...row,
      status: normalizeApplicationStatus(row?.status),
    }));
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
    status: 'Awaiting Approval',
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
 * Sends the club membership registration to Google Apps Script in the background
 * without blocking the UI (`keepalive: true`) and resolves/rejects so callers can
 * update a non-blocking floating status toast.
 */
export async function submitRegistrationInBackground(
  payload: RegistrationPayload
): Promise<'live' | 'local'> {
  const existingLocal = readLocalList(LOCAL_SUBMISSIONS_KEY);
  const record = toLocalRecord(payload, existingLocal.length);
  writeLocalList(LOCAL_SUBMISSIONS_KEY, [record, ...existingLocal]);

  const endpoint = SITE_CONFIG.googleSheets.appsScriptUrl.trim();
  if (!endpoint) {
    return 'local';
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 25000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      keepalive: true,
      signal: controller.signal,
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`HTTP_${response.status}`);
    }

    // Parse JSON response if readable (Google Apps Script returns { ok: true })
    try {
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (data && data.ok === false) {
        throw new Error(data.error || 'SUBMISSION_FAILED');
      }
    } catch (parseErr) {
      if (parseErr instanceof Error && parseErr.message !== 'Unexpected end of JSON input') {
        if (!parseErr.message.includes('JSON')) {
          throw parseErr;
        }
      }
    }

    return 'live';
  } catch (err) {
    const pending = readLocalList(PENDING_SYNC_KEY);
    writeLocalList(PENDING_SYNC_KEY, [record, ...pending]);
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }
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

  const submissions = (Array.isArray(data.submissions) ? data.submissions : []).map((row) => ({
    ...row,
    status: normalizeApplicationStatus(row?.status),
  }));
  return {
    mode: 'live',
    total: typeof data.total === 'number' ? data.total : submissions.length,
    submissions,
  };
}

export class StatusScriptUpdateRequiredError extends Error {
  constructor() {
    super('SCRIPT_REDEPLOY_REQUIRED');
    this.name = 'StatusScriptUpdateRequiredError';
  }
}

export async function updateSubmissionStatus(params: {
  passcode: string;
  record: SubmissionRecord;
  nextStatus: ApplicationStatus;
}): Promise<ApplicationStatus> {
  const { passcode, record, nextStatus } = params;
  const endpoint = SITE_CONFIG.googleSheets.appsScriptUrl.trim();
  const cleanKey = passcode.trim();

  if (!endpoint) {
    const localRows = readLocalList(LOCAL_SUBMISSIONS_KEY);
    const updated = localRows.map((row) =>
      row.id === record.id ? { ...row, status: nextStatus } : row
    );
    writeLocalList(LOCAL_SUBMISSIONS_KEY, updated);
    return nextStatus;
  }

  if (!cleanKey) {
    throw new LeaderAuthError();
  }

  const query = new URLSearchParams({
    action: 'updateStatus',
    key: cleanKey,
    rowNumber: String(record.rowNumber),
    email: record.email,
    status: nextStatus,
    _: String(Date.now()),
  });

  const response = await fetch(`${endpoint}?${query.toString()}`, {
    method: 'GET',
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = (await response.json()) as {
    ok?: boolean;
    error?: string;
    status?: string;
    submissions?: unknown[];
  };

  // Detect older Code.gs deployment that ignored ?action=updateStatus and returned { total, submissions }
  if (Array.isArray(data.submissions)) {
    throw new StatusScriptUpdateRequiredError();
  }

  if (!data.ok) {
    if (data.error === 'UNAUTHORIZED') {
      throw new LeaderAuthError();
    }
    throw new Error(data.error || 'STATUS_UPDATE_FAILED');
  }

  return normalizeApplicationStatus(data.status || nextStatus);
}

export async function deleteSubmissionFromSheet(params: {
  passcode: string;
  record: SubmissionRecord;
}): Promise<void> {
  const { passcode, record } = params;
  const endpoint = SITE_CONFIG.googleSheets.appsScriptUrl.trim();
  const cleanKey = passcode.trim();

  if (!endpoint) {
    const localRows = readLocalList(LOCAL_SUBMISSIONS_KEY).filter((row) => row.id !== record.id);
    writeLocalList(LOCAL_SUBMISSIONS_KEY, localRows);
    return;
  }

  if (!cleanKey) {
    throw new LeaderAuthError();
  }

  const query = new URLSearchParams({
    action: 'deleteSubmission',
    key: cleanKey,
    rowNumber: String(record.rowNumber),
    email: record.email,
    _: String(Date.now()),
  });

  const response = await fetch(`${endpoint}?${query.toString()}`, {
    method: 'GET',
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = (await response.json()) as {
    ok?: boolean;
    error?: string;
    submissions?: unknown[];
  };

  // Detect older Code.gs deployment that ignored ?action=deleteSubmission and returned { submissions }
  if (Array.isArray(data.submissions)) {
    throw new StatusScriptUpdateRequiredError();
  }

  if (!data.ok) {
    if (data.error === 'UNAUTHORIZED') {
      throw new LeaderAuthError();
    }
    throw new Error(data.error || 'DELETE_SUBMISSION_FAILED');
  }
}
