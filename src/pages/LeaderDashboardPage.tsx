import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import writeXlsxFile, { type Row } from 'write-excel-file/browser';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { SITE_CONFIG, toAppUrl } from '../config';
import { BrandLogo } from '../components/BrandLogo';
import { EventsManagerPanel } from '../components/EventsManagerPanel';
import { HeroBackground } from '../components/HeroBackground';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { useSubmissionToast } from '../components/SubmissionToast';
import type { ClubEvent, SupportedLanguage } from '../data/events';
import {
  fetchEventsFromSheet,
  getCachedEvents,
  type EventsSyncMode,
} from '../services/eventsApi';
import {
  formatFacultySpeciality,
  getFacultySpecialitySearchText,
} from '../data/mascaraUniversity';
import {
  APPLICATION_STATUS_OPTIONS,
  GENDER_OPTIONS,
  ORGANIZE_INTEREST_OPTIONS,
  PREFERRED_ROLE_OPTIONS,
  YEAR_LEVEL_OPTIONS,
  YES_NO_OPTIONS,
  type ApplicationStatus,
  type FormChoiceOption,
  type SubmissionRecord,
} from '../data/registrationForm';
import {
  LeaderAuthError,
  StatusScriptUpdateRequiredError,
  deleteSubmissionFromSheet,
  fetchLeaderSubmissions,
  isAppsScriptConfigured,
  updateSubmissionStatus,
} from '../services/registrationApi';

interface LeaderDashboardPageProps {
  onNavigateHome: () => void;
}

type StatusFilterValue = 'all' | ApplicationStatus;

const LEADER_SESSION_KEY = 'ekc_leader_key';
const PAGE_SIZE = 5;

const STATUS_SORT_ORDER: Record<ApplicationStatus, number> = {
  'Awaiting Approval': 0,
  Accepted: 1,
  Refused: 2,
};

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

function formatShortDate(iso: string, lang: SupportedLanguage): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  const locale = lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-FR' : 'en-GB';
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
}

export function LeaderDashboardPage({ onNavigateHome }: LeaderDashboardPageProps) {
  const { t, i18n } = useTranslation();
  const { showToast, updateToast, dismissToast } = useSubmissionToast();
  const prefersReducedMotion = useReducedMotion();
  const lang = ((i18n.resolvedLanguage as SupportedLanguage) || 'ar') as SupportedLanguage;
  const isRtl = lang === 'ar';
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;
  const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;

  const [passcodeInput, setPasscodeInput] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [activeKey, setActiveKey] = useState<string>(() => {
    try {
      return sessionStorage.getItem(LEADER_SESSION_KEY) || '';
    } catch {
      return '';
    }
  });

  const [unlocked, setUnlocked] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [savingRowId, setSavingRowId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [dataMode, setDataMode] = useState<'live' | 'local'>(
    isAppsScriptConfigured() ? 'live' : 'local'
  );
  const [totalCount, setTotalCount] = useState(0);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);

  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [organizeFilter, setOrganizeFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRecord, setSelectedRecord] = useState<SubmissionRecord | null>(null);
  const [deleteSubmissionTarget, setDeleteSubmissionTarget] = useState<SubmissionRecord | null>(
    null
  );

  const [activeSection, setActiveSection] = useState<'applications' | 'events'>('applications');
  const [eventsList, setEventsList] = useState<ClubEvent[]>(() => getCachedEvents());
  const [eventsMode, setEventsMode] = useState<EventsSyncMode>(
    isAppsScriptConfigured() ? 'redeploy_required' : 'local'
  );
  const [eventsRefreshing, setEventsRefreshing] = useState(false);

  const loadEvents = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setEventsRefreshing(true);
    }
    try {
      const result = await fetchEventsFromSheet();
      setEventsList(result.events);
      setEventsMode(result.mode);
    } finally {
      if (isRefresh) {
        setEventsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    document.title = t('dashboard.pageTitle');
  }, [t, lang]);

  const loadSubmissions = useCallback(
    async (keyToUse: string, isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setVerifying(true);
      }
      setAuthError(null);
      setActionNotice(null);

      try {
        const result = await fetchLeaderSubmissions(keyToUse);
        setDataMode(result.mode);
        setTotalCount(result.total);
        setSubmissions(result.submissions);
        setActiveKey(keyToUse);
        setUnlocked(true);
        void loadEvents(false);
        try {
          sessionStorage.setItem(LEADER_SESSION_KEY, keyToUse);
        } catch {
          // Ignore storage limitations
        }
      } catch (err) {
        try {
          sessionStorage.removeItem(LEADER_SESSION_KEY);
        } catch {
          // Ignore
        }
        setUnlocked(false);
        setActiveKey('');
        if (err instanceof LeaderAuthError) {
          setAuthError(t('dashboard.login.invalidPasscode'));
        } else {
          setAuthError(t('dashboard.login.networkError'));
        }
      } finally {
        setVerifying(false);
        setRefreshing(false);
      }
    },
    [t, loadEvents]
  );

  // Restore unlocked dashboard cleanly on reload within the same tab session
  useEffect(() => {
    if (activeKey && !unlocked && !verifying) {
      void loadSubmissions(activeKey, false);
    }
    // Run only once on mount for stored session key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedRecord) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedRecord(null);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selectedRecord]);

  // Reset pagination when any filter or tab changes
  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, searchQuery, yearFilter, roleFilter, organizeFilter]);

  const handleUnlockSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = passcodeInput.trim();
    if (!trimmed) {
      setAuthError(t('dashboard.login.invalidPasscode'));
      return;
    }
    void loadSubmissions(trimmed, false);
  };

  const handleLock = () => {
    try {
      sessionStorage.removeItem(LEADER_SESSION_KEY);
    } catch {
      // Ignore
    }
    setActiveKey('');
    setPasscodeInput('');
    setUnlocked(false);
    setSubmissions([]);
    setSelectedRecord(null);
    setAuthError(null);
    setActionNotice(null);
  };

  const handleClearFilters = () => {
    setStatusFilter('all');
    setSearchQuery('');
    setYearFilter('');
    setRoleFilter('');
    setOrganizeFilter('');
  };

  const hasActiveFilters = Boolean(
    statusFilter !== 'all' || searchQuery.trim() || yearFilter || roleFilter || organizeFilter
  );

  const statusCounts = useMemo(() => {
    const counts: Record<ApplicationStatus, number> = {
      'Awaiting Approval': 0,
      Accepted: 0,
      Refused: 0,
    };
    for (const row of submissions) {
      counts[row.status] += 1;
    }
    return counts;
  }, [submissions]);

  const filteredSubmissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matching = submissions.filter((row) => {
      if (statusFilter !== 'all' && row.status !== statusFilter) {
        return false;
      }

      if (q) {
        const haystack = [
          row.fullName,
          row.email,
          row.phoneNumber,
          getFacultySpecialitySearchText(row.facultySpeciality),
          row.skills,
          row.projectIdea,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (yearFilter) {
        if (yearFilter === 'Other') {
          if (row.yearLevel !== 'Other' && !row.yearLevel.startsWith('Other:')) {
            return false;
          }
        } else if (row.yearLevel !== yearFilter) {
          return false;
        }
      }

      if (roleFilter) {
        const hasRole = row.preferredRoles.some(
          (r) => r.trim().toLowerCase() === roleFilter.toLowerCase()
        );
        if (!hasRole) return false;
      }

      if (organizeFilter && row.helpOrganize !== organizeFilter) {
        return false;
      }

      return true;
    });

    // Always place Awaiting Approval first in the list, preserving newest-first order within each status
    return [...matching].sort(
      (a, b) => STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status]
    );
  }, [submissions, statusFilter, searchQuery, yearFilter, roleFilter, organizeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredSubmissions.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedSubmissions = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredSubmissions.slice(start, start + PAGE_SIZE);
  }, [filteredSubmissions, safePage]);

  const rangeStart = filteredSubmissions.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(safePage * PAGE_SIZE, filteredSubmissions.length);

  const handleChangeStatus = async (record: SubmissionRecord, nextStatus: ApplicationStatus) => {
    if (savingRowId || record.status === nextStatus) return;

    setSavingRowId(record.id);
    setActionNotice(null);

    const prevStatus = record.status;
    // Optimistically update local view
    setSubmissions((prev) =>
      prev.map((row) => (row.id === record.id ? { ...row, status: nextStatus } : row))
    );
    setSelectedRecord((prev) =>
      prev && prev.id === record.id ? { ...prev, status: nextStatus } : prev
    );

    try {
      const confirmedStatus = await updateSubmissionStatus({
        passcode: activeKey,
        record,
        nextStatus,
      });

      setSubmissions((prev) =>
        prev.map((row) => (row.id === record.id ? { ...row, status: confirmedStatus } : row))
      );
      setSelectedRecord((prev) =>
        prev && prev.id === record.id ? { ...prev, status: confirmedStatus } : prev
      );
    } catch (err) {
      // Revert optimistic state on error
      setSubmissions((prev) =>
        prev.map((row) => (row.id === record.id ? { ...row, status: prevStatus } : row))
      );
      setSelectedRecord((prev) =>
        prev && prev.id === record.id ? { ...prev, status: prevStatus } : prev
      );

      if (err instanceof LeaderAuthError) {
        setAuthError(t('dashboard.login.invalidPasscode'));
        setUnlocked(false);
      } else if (err instanceof StatusScriptUpdateRequiredError) {
        setActionNotice(t('dashboard.status.redeployRequired'));
      } else {
        setActionNotice(t('dashboard.status.updateFailed'));
      }
    } finally {
      setSavingRowId(null);
    }
  };

  const handleExportExcel = async () => {
    if (filteredSubmissions.length === 0 || exporting) return;
    setExporting(true);

    try {
      const headerTitles = [
        'Status',
        'Timestamp',
        'Full Name',
        'Gender',
        'Date of Birth',
        'Phone Number',
        'Email',
        'Faculty + Speciality',
        'University Year Level',
        'Skills / Talents',
        'Project Idea',
        'Previous Club Membership',
        'Previous Experience',
        'Help Organize Events',
        'Preferred Roles',
        'Thoughts / Questions',
        'Language',
      ];

      const headerRow: Row = headerTitles.map((title) => ({
        value: title,
        type: String,
        fontWeight: 'bold' as const,
        backgroundColor: '#0C3165',
        color: '#FFFFFF',
      }));

      const dataRows: Row[] = filteredSubmissions.map((r) => {
        const localizedStatus = translateChoiceValue(r.status, APPLICATION_STATUS_OPTIONS, lang);
        const localizedFaculty = formatFacultySpeciality(r.facultySpeciality, lang);
        const localizedYear = formatYearLevel(r.yearLevel, lang);
        const localizedRoles = r.preferredRoles
          .map((role) => translateChoiceValue(role, PREFERRED_ROLE_OPTIONS, lang))
          .join(', ');

        const cells = [
          localizedStatus,
          formatDateTime(r.timestamp, lang),
          r.fullName,
          translateChoiceValue(r.gender, GENDER_OPTIONS, lang),
          r.dateOfBirth,
          r.phoneNumber,
          r.email,
          localizedFaculty,
          localizedYear,
          r.skills,
          r.projectIdea,
          translateChoiceValue(r.previousClub, YES_NO_OPTIONS, lang),
          r.previousExperience,
          translateChoiceValue(r.helpOrganize, ORGANIZE_INTEREST_OPTIONS, lang),
          localizedRoles,
          r.thoughts,
          r.language,
        ];

        return cells.map((val) => ({
          value: String(val ?? ''),
          type: String,
        }));
      });

      const columns = [
        { width: 20 }, // Status
        { width: 22 }, // Timestamp
        { width: 24 }, // Full Name
        { width: 12 }, // Gender
        { width: 14 }, // DOB
        { width: 16 }, // Phone
        { width: 28 }, // Email
        { width: 40 }, // Faculty + Speciality
        { width: 20 }, // Year Level
        { width: 32 }, // Skills
        { width: 34 }, // Project Idea
        { width: 16 }, // Previous Club
        { width: 28 }, // Previous Experience
        { width: 16 }, // Help Organize
        { width: 34 }, // Preferred Roles
        { width: 30 }, // Thoughts
        { width: 12 }, // Language
      ];

      const dateStamp = new Date().toISOString().slice(0, 10);
      await writeXlsxFile([headerRow, ...dataRows], {
        sheet: 'EKC Submissions',
        columns,
        stickyRowsCount: 1,
        rightToLeft: isRtl,
      }).toFile(`ekc-submissions-${dateStamp}.xlsx`);
    } catch {
      setActionNotice(t('dashboard.status.updateFailed'));
    } finally {
      setExporting(false);
    }
  };

  const organizeBadgeClass = (value: string) => {
    if (value === 'Yes') {
      return 'bg-accent/25 text-navy font-bold';
    }
    if (value === 'Maybe') {
      return 'border border-navy/15 bg-navy-tint text-navy font-semibold';
    }
    return 'border border-navy/15 bg-white text-body font-medium';
  };

  const statusBadgeClass = (status: ApplicationStatus) => {
    if (status === 'Awaiting Approval') {
      return 'bg-accent text-navy font-bold';
    }
    if (status === 'Accepted') {
      return 'bg-navy text-white font-bold';
    }
    return 'border border-navy/25 bg-navy-tint/80 text-body font-semibold';
  };

  const statusTabCounts: Record<StatusFilterValue, number> = {
    all: submissions.length,
    'Awaiting Approval': statusCounts['Awaiting Approval'],
    Accepted: statusCounts.Accepted,
    Refused: statusCounts.Refused,
  };

  const statusTabItems: Array<{ value: StatusFilterValue; label: string }> = [
    { value: 'all', label: t('dashboard.status.all') },
    { value: 'Awaiting Approval', label: t('dashboard.status.awaiting') },
    { value: 'Accepted', label: t('dashboard.status.accepted') },
    { value: 'Refused', label: t('dashboard.status.refused') },
  ];

  const renderStatusActions = (record: SubmissionRecord) => {
    const busy = savingRowId === record.id;

    return (
      <div className="flex flex-wrap items-center gap-2">
        {record.status !== 'Accepted' ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleChangeStatus(record, 'Accepted')}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-navy px-4 py-2 text-sm font-bold text-white transition-colors duration-150 hover:bg-navy-light disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Check className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
            <span>{busy ? t('dashboard.status.saving') : t('dashboard.status.acceptBtn')}</span>
          </button>
        ) : null}

        {record.status !== 'Refused' ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleChangeStatus(record, 'Refused')}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-navy/20 bg-white px-4 py-2 text-sm font-semibold text-body transition-colors duration-150 hover:bg-navy-tint disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <X className="h-4 w-4 shrink-0" strokeWidth={2.3} aria-hidden="true" />
            <span>{t('dashboard.status.refuseBtn')}</span>
          </button>
        ) : null}

        {record.status !== 'Awaiting Approval' ? (
          <button
            type="button"
            disabled={busy}
            title={t('dashboard.status.resetBtn')}
            aria-label={t('dashboard.status.resetBtn')}
            onClick={() => void handleChangeStatus(record, 'Awaiting Approval')}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-accent/50 bg-accent/15 px-4 py-2 text-sm font-semibold text-navy transition-colors duration-150 hover:bg-accent/25 disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
            <span>{t('dashboard.status.resetBtn')}</span>
          </button>
        ) : null}

        <button
          type="button"
          disabled={busy}
          onClick={() => setDeleteSubmissionTarget(record)}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-navy/15 bg-white px-3.5 py-2 text-sm font-semibold text-body transition-colors duration-150 hover:border-accent hover:bg-accent/15 hover:text-navy disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Trash2 className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{t('dashboard.modal.deleteBtn')}</span>
        </button>
      </div>
    );
  };

  // Non-blocking optimistic Delete for a Club Membership Submission with loading-bar toast & rollback
  const handleConfirmDeleteSubmission = () => {
    if (!deleteSubmissionTarget) return;
    const target = deleteSubmissionTarget;
    const prevList = submissions;
    const prevTotal = totalCount;

    setDeleteSubmissionTarget(null);
    if (selectedRecord?.id === target.id) {
      setSelectedRecord(null);
    }

    setSubmissions((prev) => prev.filter((item) => item.id !== target.id));
    setTotalCount((prev) => Math.max(0, prev - 1));
    setActionNotice(null);

    const toastId = showToast('pending', t('dashboard.modal.deleting'));

    void deleteSubmissionFromSheet({
      passcode: activeKey,
      record: target,
    })
      .then(() => {
        updateToast(toastId, 'success', t('dashboard.modal.deletedSuccess'), 4500);
      })
      .catch((err) => {
        setSubmissions(prevList);
        setTotalCount(prevTotal);
        if (err instanceof LeaderAuthError) {
          dismissToast(toastId);
          handleLock();
          setAuthError(t('dashboard.login.invalidPasscode'));
          return;
        }
        if (err instanceof StatusScriptUpdateRequiredError) {
          updateToast(toastId, 'error', t('dashboard.modal.redeployDeleteRequired'), 8500);
          return;
        }
        updateToast(toastId, 'error', t('dashboard.modal.deletedFail'), 7500);
      });
  };

  return (
    <div className="min-h-screen bg-navy-tint text-body">
      {/* Header */}
      <header className="relative overflow-hidden bg-gradient-to-br from-navy via-navy to-navy-light pb-14 pt-6 text-white sm:pb-20 sm:pt-8">
        <HeroBackground />

        <div className="relative z-10 mx-auto max-w-content px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-3">
            <a
              href={toAppUrl(SITE_CONFIG.routes.home)}
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <BackIcon className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>{t('dashboard.backToHome')}</span>
            </a>

            <LanguageSwitcher isScrolled={false} />
          </div>

          <div className="mx-auto mt-8 flex max-w-3xl flex-col items-center text-center sm:mt-10">
            <BrandLogo alt={t('meta.logoAlt')} size="md" surface="onDark" priority />

            <span className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-1 text-xs font-bold text-navy">
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden="true" />
              <span>{t('dashboard.badge')}</span>
            </span>

            <h1 className="mt-4 text-balance text-2xl font-bold tracking-tight text-white sm:text-4xl">
              {t('dashboard.title')}
            </h1>

            <p className="mt-3 max-w-[64ch] text-pretty text-sm text-white/85 sm:text-base">
              {t('dashboard.subtitle')}
            </p>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto -mt-8 max-w-content px-4 pb-20 sm:-mt-10 sm:px-6 lg:px-8">
        {!unlocked ? (
          <motion.section
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto max-w-lg rounded-3xl border border-navy/10 bg-white p-7 shadow-[0_18px_50px_rgba(12,49,101,0.12)] sm:p-10"
          >
            <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-tint text-navy">
              <KeyRound className="h-7 w-7 text-navy" strokeWidth={1.8} aria-hidden="true" />
            </div>

            <h2 className="mt-5 text-xl font-bold text-navy sm:text-2xl">
              {t('dashboard.login.title')}
            </h2>

            <p className="mt-2 text-sm text-body sm:text-base">
              {t('dashboard.login.description')}
            </p>

            {dataMode === 'local' ? (
              <div className="mt-4 rounded-2xl border border-navy/15 bg-navy-tint/60 px-4 py-3 text-xs font-medium text-navy sm:text-sm">
                {t('dashboard.localModeBanner')}
              </div>
            ) : null}

            <form onSubmit={handleUnlockSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="leader-passcode"
                  className="mb-1.5 block text-sm font-semibold text-navy"
                >
                  {t('dashboard.login.passcodeLabel')}
                </label>

                <div className="relative">
                  <input
                    id="leader-passcode"
                    name="passcode"
                    type={showPasscode ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={passcodeInput}
                    onChange={(e) => {
                      setPasscodeInput(e.target.value);
                      if (authError) setAuthError(null);
                    }}
                    placeholder={t('dashboard.login.passcodePlaceholder')}
                    className="min-h-[48px] w-full select-text rounded-xl border border-navy/15 bg-white pe-12 ps-4 py-3 text-base text-navy placeholder:text-body/55 transition-colors duration-150 focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPasscode((prev) => !prev)}
                    aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                    className="absolute inset-y-0 end-0 inline-flex min-w-[44px] items-center justify-center rounded-e-xl text-body/75 transition-colors hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    {showPasscode ? (
                      <EyeOff className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {authError ? (
                <div
                  role="alert"
                  aria-live="polite"
                  className="rounded-xl border border-accent bg-accent/15 px-4 py-3 text-sm font-semibold text-navy"
                >
                  {authError}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={verifying}
                className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-accent px-6 py-3.5 text-base font-bold text-navy shadow-[0_8px_24px_rgba(240,156,65,0.3)] transition-[transform,background-color,opacity] duration-200 hover:-translate-y-0.5 hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                <Lock className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                <span>
                  {verifying ? t('dashboard.login.verifying') : t('dashboard.login.unlock')}
                </span>
              </button>
            </form>
          </motion.section>
        ) : (
          <div className="space-y-5">
            {/* Admin Section Switcher: Applications vs Upcoming Events */}
            <nav
              aria-label={t('dashboard.title')}
              className="inline-flex w-full flex-wrap items-center gap-2 rounded-2xl border border-navy/10 bg-white p-2 shadow-[0_6px_22px_rgba(12,49,101,0.06)] sm:w-auto"
            >
              <button
                type="button"
                onClick={() => setActiveSection('applications')}
                className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:flex-initial sm:px-5 ${
                  activeSection === 'applications'
                    ? 'bg-navy text-white shadow-sm'
                    : 'text-navy hover:bg-navy-tint/70'
                }`}
              >
                <Users className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>{t('dashboard.tabs.applications')}</span>
                <span
                  className={`inline-flex min-w-[24px] items-center justify-center rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                    activeSection === 'applications'
                      ? 'bg-white/20 text-white'
                      : 'bg-navy-tint text-navy'
                  }`}
                >
                  {totalCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSection('events')}
                className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:flex-initial sm:px-5 ${
                  activeSection === 'events'
                    ? 'bg-navy text-white shadow-sm'
                    : 'text-navy hover:bg-navy-tint/70'
                }`}
              >
                <CalendarDays className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>{t('dashboard.tabs.events')}</span>
                <span
                  className={`inline-flex min-w-[24px] items-center justify-center rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                    activeSection === 'events'
                      ? 'bg-accent text-navy'
                      : 'bg-navy-tint text-navy'
                  }`}
                >
                  {eventsList.length}
                </span>
              </button>
            </nav>

            {activeSection === 'events' ? (
              <EventsManagerPanel
                events={eventsList}
                eventsMode={eventsMode}
                refreshing={eventsRefreshing}
                activeKey={activeKey}
                lang={lang}
                onRefresh={() => void loadEvents(true)}
                onLock={handleLock}
                onAuthExpired={() => {
                  handleLock();
                  setAuthError(t('dashboard.login.invalidPasscode'));
                }}
                onEventsUpdated={(nextEvents, nextMode) => {
                  setEventsList(nextEvents);
                  setEventsMode(nextMode);
                }}
              />
            ) : (
              <>
            {dataMode === 'local' ? (
              <div className="flex items-start gap-3 rounded-2xl border border-accent/50 bg-white px-5 py-4 text-sm font-medium text-navy shadow-[0_6px_20px_rgba(12,49,101,0.06)]">
                <FileSpreadsheet
                  className="mt-0.5 h-5 w-5 shrink-0 text-accent"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>{t('dashboard.localModeBanner')}</span>
              </div>
            ) : null}

            {actionNotice ? (
              <div
                role="alert"
                className="flex items-start justify-between gap-3 rounded-2xl border border-accent bg-accent/15 px-5 py-4 text-sm font-semibold text-navy shadow-[0_6px_20px_rgba(12,49,101,0.06)]"
              >
                <span>{actionNotice}</span>
                <button
                  type="button"
                  onClick={() => setActionNotice(null)}
                  aria-label={t('dashboard.modal.close')}
                  className="inline-flex min-h-[28px] min-w-[28px] shrink-0 items-center justify-center rounded-lg text-navy hover:bg-white/60"
                >
                  <X className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                </button>
              </div>
            ) : null}

            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-navy/10 bg-white px-4 py-3.5 shadow-[0_6px_22px_rgba(12,49,101,0.06)] sm:px-6">
              <p className="text-sm font-semibold text-navy tabular-nums">
                {t('dashboard.filters.showing', {
                  count: filteredSubmissions.length,
                  total: totalCount,
                })}
              </p>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void loadSubmissions(activeKey, true)}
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
                  onClick={() => void handleExportExcel()}
                  disabled={filteredSubmissions.length === 0 || exporting}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-bold text-navy shadow-[0_4px_14px_rgba(240,156,65,0.28)] transition-colors duration-150 hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                >
                  <Download className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                  <span>{t('dashboard.actions.exportExcel')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleLock}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-navy/20 bg-white px-4 py-2 text-sm font-semibold text-navy transition-colors duration-150 hover:bg-navy-tint/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Lock className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>{t('dashboard.actions.lock')}</span>
                </button>
              </div>
            </div>

            {/* KPI Summary Cards */}
            <section
              aria-label={t('dashboard.title')}
              className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4"
            >
              <article className="rounded-3xl border border-navy/10 bg-white p-5 shadow-[0_8px_28px_rgba(12,49,101,0.06)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-body sm:text-sm">
                    {t('dashboard.stats.total')}
                  </span>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy text-white">
                    <Users className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-bold text-navy tabular-nums sm:text-4xl">
                  {totalCount}
                </p>
              </article>

              <article className="rounded-3xl border border-navy/10 bg-white p-5 shadow-[0_8px_28px_rgba(12,49,101,0.06)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-body sm:text-sm">
                    {t('dashboard.stats.awaiting')}
                  </span>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-navy">
                    <Clock className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-bold text-navy tabular-nums sm:text-4xl">
                  {statusCounts['Awaiting Approval']}
                </p>
              </article>

              <article className="rounded-3xl border border-navy/10 bg-white p-5 shadow-[0_8px_28px_rgba(12,49,101,0.06)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-body sm:text-sm">
                    {t('dashboard.stats.accepted')}
                  </span>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy-tint text-navy">
                    <CheckCircle2 className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-bold text-navy tabular-nums sm:text-4xl">
                  {statusCounts.Accepted}
                </p>
              </article>

              <article className="rounded-3xl border border-navy/10 bg-white p-5 shadow-[0_8px_28px_rgba(12,49,101,0.06)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-body sm:text-sm">
                    {t('dashboard.stats.refused')}
                  </span>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy-tint text-body">
                    <XCircle className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-bold text-navy tabular-nums sm:text-4xl">
                  {statusCounts.Refused}
                </p>
              </article>
            </section>

            {/* Filter Toolbar + Approval Status Filter Tabs */}
            <section className="space-y-4 rounded-3xl border border-navy/10 bg-white p-4 shadow-[0_8px_28px_rgba(12,49,101,0.06)] sm:p-5">
              {/* Approval Status Filter Tabs */}
              <div
                role="tablist"
                aria-label={t('dashboard.table.status')}
                className="flex flex-wrap items-center gap-2 border-b border-navy-tint pb-4"
              >
                {statusTabItems.map((tab) => {
                  const active = statusFilter === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setStatusFilter(tab.value)}
                      className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-sm ${
                        active
                          ? tab.value === 'Awaiting Approval'
                            ? 'border-accent bg-accent text-navy'
                            : 'border-navy bg-navy text-white'
                          : 'border-navy/15 bg-navy-tint/40 text-navy hover:bg-navy-tint'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                          active
                            ? tab.value === 'Awaiting Approval'
                              ? 'bg-navy text-white'
                              : 'bg-white/20 text-white'
                            : 'bg-white text-navy'
                        }`}
                      >
                        {statusTabCounts[tab.value]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:flex lg:items-center">
                <div className="relative sm:col-span-3 lg:flex-1">
                  <label htmlFor="dashboard-search" className="sr-only">
                    {t('dashboard.filters.searchPlaceholder')}
                  </label>
                  <Search
                    className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-body/60"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <input
                    id="dashboard-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('dashboard.filters.searchPlaceholder')}
                    className="h-[44px] w-full select-text rounded-xl border border-navy/15 bg-white pe-4 ps-10 py-2 text-sm text-navy placeholder:text-body/55 transition-colors duration-150 focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  />
                </div>

                <div className="lg:shrink-0">
                  <label htmlFor="dashboard-filter-year" className="sr-only">
                    {t('dashboard.filters.allYears')}
                  </label>
                  <select
                    id="dashboard-filter-year"
                    value={yearFilter}
                    onChange={(e) => setYearFilter(e.target.value)}
                    className="h-[44px] w-full rounded-xl border border-navy/15 bg-white px-3 py-2 text-sm font-medium text-navy transition-colors duration-150 focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:w-auto lg:min-w-[165px]"
                  >
                    <option value="">{t('dashboard.filters.allYears')}</option>
                    {YEAR_LEVEL_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label[lang]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:shrink-0">
                  <label htmlFor="dashboard-filter-role" className="sr-only">
                    {t('dashboard.filters.allRoles')}
                  </label>
                  <select
                    id="dashboard-filter-role"
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="h-[44px] w-full rounded-xl border border-navy/15 bg-white px-3 py-2 text-sm font-medium text-navy transition-colors duration-150 focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:w-auto lg:min-w-[175px]"
                  >
                    <option value="">{t('dashboard.filters.allRoles')}</option>
                    {PREFERRED_ROLE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label[lang]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:shrink-0">
                  <label htmlFor="dashboard-filter-organize" className="sr-only">
                    {t('dashboard.filters.allOrganize')}
                  </label>
                  <select
                    id="dashboard-filter-organize"
                    value={organizeFilter}
                    onChange={(e) => setOrganizeFilter(e.target.value)}
                    className="h-[44px] w-full rounded-xl border border-navy/15 bg-white px-3 py-2 text-sm font-medium text-navy transition-colors duration-150 focus:border-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:w-auto lg:min-w-[155px]"
                  >
                    <option value="">{t('dashboard.filters.allOrganize')}</option>
                    {ORGANIZE_INTEREST_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label[lang]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {hasActiveFilters ? (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-navy-light transition-colors hover:bg-navy-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                    <span>{t('dashboard.filters.clearFilters')}</span>
                  </button>
                </div>
              ) : null}
            </section>

            {/* Empty State or Bounded Scroll Pane (Max 5 per Page) + Pagination */}
            {filteredSubmissions.length === 0 ? (
              <section className="rounded-3xl border border-navy/10 bg-white px-6 py-14 text-center shadow-[0_8px_28px_rgba(12,49,101,0.06)]">
                <p className="text-base font-semibold text-navy">{t('dashboard.table.empty')}</p>
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-navy-tint px-5 py-2.5 text-sm font-semibold text-navy transition-colors hover:bg-navy-tint/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    {t('dashboard.filters.clearFilters')}
                  </button>
                ) : null}
              </section>
            ) : (
              <section className="overflow-hidden rounded-3xl border border-navy/10 bg-white shadow-[0_10px_32px_rgba(12,49,101,0.06)]">
                {/* Mobile & Tablet Bounded Scroll Pane (max 5 cards per page) */}
                <div className="ekc-scrollbar max-h-[480px] space-y-3 overflow-y-auto p-3.5 lg:hidden">
                  {paginatedSubmissions.map((row) => (
                    <article
                      key={row.id}
                      className="rounded-2xl border border-navy/10 bg-navy-tint/20 p-4 shadow-[0_4px_14px_rgba(12,49,101,0.04)]"
                    >
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-bold text-navy">{row.fullName}</h3>
                        <p className="mt-0.5 text-xs font-medium text-body">
                          {formatFacultySpeciality(row.facultySpeciality, lang)} ·{' '}
                          {formatYearLevel(row.yearLevel, lang)}
                        </p>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-body">
                        <span dir="ltr" className="font-medium text-navy-light tabular-nums">
                          {row.phoneNumber}
                        </span>
                        <span dir="ltr" className="truncate">
                          {row.email}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-3">
                        <span className="text-xs text-body/80 tabular-nums">
                          {formatShortDate(row.timestamp, lang)}
                        </span>

                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex whitespace-nowrap items-center rounded-full px-2.5 py-1 text-[11px] ${statusBadgeClass(
                              row.status
                            )}`}
                          >
                            {translateChoiceValue(row.status, APPLICATION_STATUS_OPTIONS, lang)}
                          </span>

                          <button
                            type="button"
                            onClick={() => setSelectedRecord(row)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-white px-3.5 py-1.5 text-xs font-bold text-navy transition-colors duration-150 hover:bg-navy hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                          >
                            <Eye className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                            <span>{t('dashboard.table.view')}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteSubmissionTarget(row)}
                            aria-label={t('dashboard.modal.deleteBtn')}
                            title={t('dashboard.modal.deleteBtn')}
                            className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-navy/15 bg-white text-body transition-colors duration-150 hover:border-accent hover:bg-accent/15 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>

                {/* Desktop Bounded Scroll Pane (max 5 rows per page + sticky header) */}
                <div className="ekc-scrollbar hidden max-h-[430px] overflow-auto lg:block">
                  <table className="w-full border-collapse text-start text-sm">
                    <thead className="sticky top-0 z-10 bg-navy-tint shadow-[0_1px_0_rgba(12,49,101,0.1)]">
                      <tr className="text-xs font-bold text-navy">
                        <th scope="col" className="px-5 py-3.5 text-start">
                          {t('dashboard.table.applicant')}
                        </th>
                        <th scope="col" className="px-4 py-3.5 text-start">
                          {t('dashboard.table.academic')}
                        </th>
                        <th scope="col" className="px-4 py-3.5 text-start">
                          {t('dashboard.table.contact')}
                        </th>
                        <th scope="col" className="px-4 py-3.5 text-start">
                          {t('dashboard.table.roles')}
                        </th>
                        <th scope="col" className="px-4 py-3.5 text-start">
                          {t('dashboard.table.organize')}
                        </th>
                        <th scope="col" className="px-4 py-3.5 text-start">
                          {t('dashboard.table.date')}
                        </th>
                        <th scope="col" className="px-5 py-3.5 text-end">
                          {t('dashboard.table.details')}
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-navy-tint">
                      {paginatedSubmissions.map((row) => (
                        <tr
                          key={row.id}
                          className="transition-colors duration-150 hover:bg-navy-tint/35"
                        >
                          <td className="px-5 py-3.5 align-top">
                            <p className="font-bold text-navy">{row.fullName}</p>
                            <p className="mt-0.5 text-xs text-body/80">
                              {translateChoiceValue(row.gender, GENDER_OPTIONS, lang)}
                            </p>
                          </td>

                          <td className="px-4 py-3.5 align-top">
                            <p className="max-w-[230px] font-medium text-navy">
                              {formatFacultySpeciality(row.facultySpeciality, lang)}
                            </p>
                            <p className="mt-0.5 text-xs text-body">
                              {formatYearLevel(row.yearLevel, lang)}
                            </p>
                          </td>

                          <td className="px-4 py-3.5 align-top">
                            <p
                              dir="ltr"
                              className="text-start text-xs font-semibold text-navy-light tabular-nums"
                            >
                              {row.phoneNumber}
                            </p>
                            <p dir="ltr" className="mt-0.5 max-w-[190px] truncate text-start text-xs text-body">
                              {row.email}
                            </p>
                          </td>

                          <td className="px-4 py-3.5 align-top">
                            <div className="flex max-w-[220px] flex-wrap gap-1">
                              {row.preferredRoles.slice(0, 2).map((role) => (
                                <span
                                  key={role}
                                  className="inline-flex rounded-full bg-navy-tint px-2 py-0.5 text-[11px] font-semibold text-navy"
                                >
                                  {translateChoiceValue(role, PREFERRED_ROLE_OPTIONS, lang)}
                                </span>
                              ))}
                              {row.preferredRoles.length > 2 ? (
                                <span className="inline-flex rounded-full bg-navy-tint px-2 py-0.5 text-[11px] font-semibold text-navy tabular-nums">
                                  +{row.preferredRoles.length - 2}
                                </span>
                              ) : null}
                            </div>
                          </td>

                          <td className="px-4 py-3.5 align-top">
                            <span
                              className={`inline-flex items-center rounded-full px-3 py-1 text-xs ${organizeBadgeClass(
                                row.helpOrganize
                              )}`}
                            >
                              {translateChoiceValue(
                                row.helpOrganize,
                                ORGANIZE_INTEREST_OPTIONS,
                                lang
                              )}
                            </span>
                          </td>

                          <td className="whitespace-nowrap px-4 py-3.5 align-top text-xs text-body tabular-nums">
                            {formatShortDate(row.timestamp, lang)}
                          </td>

                          <td className="px-5 py-3.5 text-end align-top">
                            <div className="inline-flex items-center justify-end gap-2">
                              <span
                                className={`inline-flex whitespace-nowrap items-center rounded-full px-2.5 py-1 text-xs ${statusBadgeClass(
                                  row.status
                                )}`}
                              >
                                {translateChoiceValue(row.status, APPLICATION_STATUS_OPTIONS, lang)}
                              </span>

                              <button
                                type="button"
                                onClick={() => setSelectedRecord(row)}
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-navy-tint/60 px-3 py-1.5 text-xs font-bold text-navy transition-colors duration-150 hover:bg-navy hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                              >
                                <Eye className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                                <span>{t('dashboard.table.view')}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setDeleteSubmissionTarget(row)}
                                aria-label={t('dashboard.modal.deleteBtn')}
                                title={t('dashboard.modal.deleteBtn')}
                                className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-navy/15 bg-white text-body transition-colors duration-150 hover:border-accent hover:bg-accent/15 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                              >
                                <Trash2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-navy-tint bg-navy-tint/25 px-4 py-3.5 sm:px-6">
                  <p className="text-xs font-semibold text-navy tabular-nums sm:text-sm">
                    {t('dashboard.pagination.range', {
                      start: rangeStart,
                      end: rangeEnd,
                      total: filteredSubmissions.length,
                    })}
                  </p>

                  <nav
                    aria-label={t('dashboard.pagination.pageOf', {
                      page: safePage,
                      totalPages,
                    })}
                    className="flex items-center gap-1.5"
                  >
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-navy/15 bg-white px-3 py-1.5 text-xs font-semibold text-navy transition-colors hover:bg-navy-tint disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <PrevIcon className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                      <span className="hidden sm:inline">{t('dashboard.pagination.previous')}</span>
                    </button>

                    {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => {
                      const isCurrent = pageNum === safePage;
                      return (
                        <button
                          key={pageNum}
                          type="button"
                          aria-current={isCurrent ? 'page' : undefined}
                          onClick={() => setCurrentPage(pageNum)}
                          className={`inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border text-xs font-bold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                            isCurrent
                              ? 'border-navy bg-navy text-white'
                              : 'border-navy/15 bg-white text-navy hover:bg-navy-tint'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-navy/15 bg-white px-3 py-1.5 text-xs font-semibold text-navy transition-colors hover:bg-navy-tint disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <span className="hidden sm:inline">{t('dashboard.pagination.next')}</span>
                      <NextIcon className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                    </button>
                  </nav>
                </div>
              </section>
            )}
              </>
            )}
          </div>
        )}
      </main>

      {/* Submission Details Modal */}
      {selectedRecord ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="applicant-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4 backdrop-blur-sm"
          onClick={() => setSelectedRecord(null)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-navy/15 bg-white shadow-[0_24px_64px_rgba(12,49,101,0.3)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-navy-tint bg-white px-6 py-5">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wide text-accent">
                  {t('dashboard.modal.title')}
                </p>
                <h2
                  id="applicant-modal-title"
                  className="mt-0.5 break-words text-xl font-bold text-navy"
                >
                  {selectedRecord.fullName}
                </h2>
              </div>

              <span
                className={`inline-flex shrink-0 items-center rounded-full px-3.5 py-1 text-xs ${statusBadgeClass(
                  selectedRecord.status
                )}`}
              >
                {translateChoiceValue(
                  selectedRecord.status,
                  APPLICATION_STATUS_OPTIONS,
                  lang
                )}
              </span>
            </div>

            <div className="ekc-scrollbar flex-1 space-y-6 overflow-y-auto p-6">

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-navy-tint/45 p-4">
                  <p className="text-xs font-semibold text-body/80">
                    {t('dashboard.modal.submittedAt')}
                  </p>
                  <p className="mt-1 text-sm font-bold text-navy tabular-nums">
                    {formatDateTime(selectedRecord.timestamp, lang)}
                  </p>
                </div>

                <div className="rounded-2xl bg-navy-tint/45 p-4">
                  <p className="text-xs font-semibold text-body/80">
                    {t('dashboard.modal.gender')}
                  </p>
                  <p className="mt-1 text-sm font-bold text-navy">
                    {translateChoiceValue(selectedRecord.gender, GENDER_OPTIONS, lang)}
                  </p>
                </div>

                <div className="rounded-2xl bg-navy-tint/45 p-4">
                  <p className="text-xs font-semibold text-body/80">
                    {t('dashboard.modal.dateOfBirth')}
                  </p>
                  <p dir="ltr" className="mt-1 text-start text-sm font-bold text-navy tabular-nums">
                    {selectedRecord.dateOfBirth || t('dashboard.modal.none')}
                  </p>
                </div>

                <div className="rounded-2xl bg-navy-tint/45 p-4">
                  <p className="text-xs font-semibold text-body/80">
                    {t('dashboard.modal.phoneNumber')}
                  </p>
                  <p dir="ltr" className="mt-1 text-start text-sm font-bold text-navy tabular-nums">
                    {selectedRecord.phoneNumber}
                  </p>
                </div>

                <div className="rounded-2xl bg-navy-tint/45 p-4 sm:col-span-2">
                  <p className="text-xs font-semibold text-body/80">
                    {t('dashboard.modal.email')}
                  </p>
                  <p dir="ltr" className="mt-1 break-all text-start text-sm font-bold text-navy">
                    {selectedRecord.email}
                  </p>
                </div>

                <div className="rounded-2xl bg-navy-tint/45 p-4">
                  <p className="text-xs font-semibold text-body/80">
                    {t('dashboard.modal.facultySpeciality')}
                  </p>
                  <p className="mt-1 text-sm font-bold text-navy">
                    {formatFacultySpeciality(selectedRecord.facultySpeciality, lang)}
                  </p>
                </div>

                <div className="rounded-2xl bg-navy-tint/45 p-4">
                  <p className="text-xs font-semibold text-body/80">
                    {t('dashboard.modal.yearLevel')}
                  </p>
                  <p className="mt-1 text-sm font-bold text-navy">
                    {formatYearLevel(selectedRecord.yearLevel, lang)}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-bold text-navy-light">
                    {t('dashboard.modal.skills')}
                  </h3>
                  <p className="mt-1.5 whitespace-pre-wrap rounded-2xl border border-navy/10 bg-white p-4 text-sm text-navy">
                    {selectedRecord.skills || t('dashboard.modal.none')}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-navy-light">
                    {t('dashboard.modal.projectIdea')}
                  </h3>
                  <p className="mt-1.5 whitespace-pre-wrap rounded-2xl border border-navy/10 bg-white p-4 text-sm text-navy">
                    {selectedRecord.projectIdea || t('dashboard.modal.none')}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-navy/10 bg-white p-4">
                    <h3 className="text-xs font-bold text-navy-light">
                      {t('dashboard.modal.previousClub')}
                    </h3>
                    <p className="mt-1 text-sm font-bold text-navy">
                      {translateChoiceValue(selectedRecord.previousClub, YES_NO_OPTIONS, lang)}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-navy/10 bg-white p-4">
                    <h3 className="text-xs font-bold text-navy-light">
                      {t('dashboard.modal.helpOrganize')}
                    </h3>
                    <span
                      className={`mt-1.5 inline-flex items-center rounded-full px-3 py-0.5 text-xs ${organizeBadgeClass(
                        selectedRecord.helpOrganize
                      )}`}
                    >
                      {translateChoiceValue(
                        selectedRecord.helpOrganize,
                        ORGANIZE_INTEREST_OPTIONS,
                        lang
                      )}
                    </span>
                  </div>
                </div>

                {selectedRecord.previousExperience ? (
                  <div>
                    <h3 className="text-xs font-bold text-navy-light">
                      {t('dashboard.modal.previousExperience')}
                    </h3>
                    <p className="mt-1.5 whitespace-pre-wrap rounded-2xl border border-navy/10 bg-white p-4 text-sm text-navy">
                      {selectedRecord.previousExperience}
                    </p>
                  </div>
                ) : null}

                <div>
                  <h3 className="text-xs font-bold text-navy-light">
                    {t('dashboard.modal.preferredRoles')}
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {selectedRecord.preferredRoles.length > 0 ? (
                      selectedRecord.preferredRoles.map((role) => (
                        <span
                          key={role}
                          className="inline-flex rounded-full bg-accent px-3.5 py-1 text-xs font-bold text-navy"
                        >
                          {translateChoiceValue(role, PREFERRED_ROLE_OPTIONS, lang)}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-body">{t('dashboard.modal.none')}</span>
                    )}
                  </div>
                </div>

                {selectedRecord.thoughts ? (
                  <div>
                    <h3 className="text-xs font-bold text-navy-light">
                      {t('dashboard.modal.thoughts')}
                    </h3>
                    <p className="mt-1.5 whitespace-pre-wrap rounded-2xl border border-navy/10 bg-white p-4 text-sm text-navy">
                      {selectedRecord.thoughts}
                    </p>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-navy-tint bg-white px-6 py-4">
              {renderStatusActions(selectedRecord)}

              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-navy px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {t('dashboard.modal.close')}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Delete Club Membership Submission Confirmation Modal */}
      {deleteSubmissionTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="submission-delete-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-navy/60 p-4 backdrop-blur-sm"
          onClick={() => setDeleteSubmissionTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-navy/15 bg-white p-6 shadow-[0_24px_64px_rgba(12,49,101,0.3)]"
          >
            <h2 id="submission-delete-title" className="text-lg font-bold text-navy">
              {t('dashboard.modal.confirmDeleteTitle')}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-body">
              {t('dashboard.modal.confirmDeleteBody', {
                name: deleteSubmissionTarget.fullName,
              })}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteSubmissionTarget(null)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-navy/20 bg-white px-5 py-2 text-sm font-semibold text-navy hover:bg-navy-tint/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {t('dashboard.events.cancelBtn')}
              </button>

              <button
                type="button"
                onClick={handleConfirmDeleteSubmission}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-navy px-5 py-2 text-sm font-bold text-white hover:bg-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Trash2 className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>{t('dashboard.modal.confirmDeleteBtn')}</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
