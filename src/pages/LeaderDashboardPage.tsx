import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Lightbulb,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { HeroBackground } from '../components/HeroBackground';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import type { SupportedLanguage } from '../data/events';
import {
  formatFacultySpeciality,
  getFacultySpecialitySearchText,
} from '../data/mascaraUniversity';
import {
  GENDER_OPTIONS,
  ORGANIZE_INTEREST_OPTIONS,
  PREFERRED_ROLE_OPTIONS,
  YEAR_LEVEL_OPTIONS,
  YES_NO_OPTIONS,
  type FormChoiceOption,
  type SubmissionRecord,
} from '../data/registrationForm';
import {
  LeaderAuthError,
  fetchLeaderSubmissions,
  isAppsScriptConfigured,
} from '../services/registrationApi';

interface LeaderDashboardPageProps {
  onNavigateHome: () => void;
}

const LEADER_SESSION_KEY = 'ekc_leader_key';

const EMPTY_PROJECT_MARKERS = new Set([
  '',
  'none',
  'no',
  'n/a',
  'na',
  'nil',
  'nothing',
  'non',
  'aucun',
  'aucune',
  'rien',
  'لا',
  'لا يوجد',
  'لا شيئ',
  'لا شيء',
  'بدون',
  'مافيش',
  '-',
  '—',
]);

function hasMeaningfulProjectIdea(raw: string): boolean {
  const normalized = raw.trim().toLowerCase().replace(/[.!؟?،]+$/g, '');
  return !EMPTY_PROJECT_MARKERS.has(normalized);
}

function translateChoiceValue(
  value: string,
  options: FormChoiceOption[],
  lang: SupportedLanguage
): string {
  const match = options.find((opt) => opt.value.toLowerCase() === value.trim().toLowerCase());
  return match ? match.label[lang] : value;
}

function formatYearLevel(value: string, lang: SupportedLanguage): string {
  if (value.startsWith('Other:')) {
    const detail = value.slice('Other:'.length).trim();
    const otherLabel = translateChoiceValue('Other', YEAR_LEVEL_OPTIONS, lang);
    return detail ? `${otherLabel}: ${detail}` : otherLabel;
  }
  return translateChoiceValue(value, YEAR_LEVEL_OPTIONS, lang);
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

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export function LeaderDashboardPage({ onNavigateHome }: LeaderDashboardPageProps) {
  const { t, i18n } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const lang = ((i18n.resolvedLanguage as SupportedLanguage) || 'ar') as SupportedLanguage;
  const isRtl = lang === 'ar';
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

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
  const [authError, setAuthError] = useState<string | null>(null);
  const [dataMode, setDataMode] = useState<'live' | 'local'>(
    isAppsScriptConfigured() ? 'live' : 'local'
  );
  const [totalCount, setTotalCount] = useState(0);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [organizeFilter, setOrganizeFilter] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<SubmissionRecord | null>(null);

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

      try {
        const result = await fetchLeaderSubmissions(keyToUse);
        setDataMode(result.mode);
        setTotalCount(result.total);
        setSubmissions(result.submissions);
        setActiveKey(keyToUse);
        setUnlocked(true);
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
    [t]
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
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setYearFilter('');
    setRoleFilter('');
    setOrganizeFilter('');
  };

  const hasActiveFilters = Boolean(
    searchQuery.trim() || yearFilter || roleFilter || organizeFilter
  );

  const filteredSubmissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return submissions.filter((row) => {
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
          if (
            row.yearLevel !== 'Other' &&
            !row.yearLevel.startsWith('Other:')
          ) {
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
  }, [submissions, searchQuery, yearFilter, roleFilter, organizeFilter]);

  const organizersCount = useMemo(
    () => submissions.filter((row) => row.helpOrganize === 'Yes').length,
    [submissions]
  );

  const projectIdeasCount = useMemo(
    () => submissions.filter((row) => hasMeaningfulProjectIdea(row.projectIdea)).length,
    [submissions]
  );

  const latestTimestamp = submissions[0]?.timestamp ?? '';

  const handleExportCsv = () => {
    const sourceRows = filteredSubmissions;
    const headers = [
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

    const lines = [
      headers.map(csvCell).join(','),
      ...sourceRows.map((r) =>
        [
          r.timestamp,
          r.fullName,
          r.gender,
          r.dateOfBirth,
          r.phoneNumber,
          r.email,
          r.facultySpeciality,
          r.yearLevel,
          r.skills,
          r.projectIdea,
          r.previousClub,
          r.previousExperience,
          r.helpOrganize,
          r.preferredRoles.join('; '),
          r.thoughts,
          r.language,
        ]
          .map((v) => csvCell(String(v ?? '')))
          .join(',')
      ),
    ];

    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `ekc-submissions-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const organizeBadgeClass = (value: string) => {
    if (value === 'Yes') {
      return 'bg-accent text-navy font-bold';
    }
    if (value === 'Maybe') {
      return 'border border-navy/15 bg-navy-tint text-navy font-semibold';
    }
    return 'border border-navy/15 bg-white text-body font-medium';
  };

  return (
    <div className="min-h-screen bg-navy-tint text-body">
      {/* Header */}
      <header className="relative overflow-hidden bg-gradient-to-br from-navy via-navy to-navy-light pb-14 pt-6 text-white sm:pb-20 sm:pt-8">
        <HeroBackground />

        <div className="relative z-10 mx-auto max-w-content px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-3">
            <a
              href="/"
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
          <div className="space-y-6">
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
                  onClick={handleExportCsv}
                  disabled={filteredSubmissions.length === 0}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-bold text-navy shadow-[0_4px_14px_rgba(240,156,65,0.28)] transition-colors duration-150 hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                >
                  <Download className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                  <span>{t('dashboard.actions.exportCsv')}</span>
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
                    {t('dashboard.stats.organizers')}
                  </span>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-navy">
                    <CalendarCheck className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-bold text-navy tabular-nums sm:text-4xl">
                  {organizersCount}
                </p>
              </article>

              <article className="rounded-3xl border border-navy/10 bg-white p-5 shadow-[0_8px_28px_rgba(12,49,101,0.06)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-body sm:text-sm">
                    {t('dashboard.stats.projectIdeas')}
                  </span>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy-tint text-navy">
                    <Lightbulb className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-bold text-navy tabular-nums sm:text-4xl">
                  {projectIdeasCount}
                </p>
              </article>

              <article className="rounded-3xl border border-navy/10 bg-white p-5 shadow-[0_8px_28px_rgba(12,49,101,0.06)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-body sm:text-sm">
                    {t('dashboard.stats.latest')}
                  </span>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy-tint text-navy-light">
                    <Clock className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-sm font-bold leading-snug text-navy tabular-nums sm:text-lg">
                  {latestTimestamp ? formatShortDate(latestTimestamp, lang) : '—'}
                </p>
              </article>
            </section>

            {/* Filter Toolbar */}
            <section className="rounded-3xl border border-navy/10 bg-white p-4 shadow-[0_8px_28px_rgba(12,49,101,0.06)] sm:p-5">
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
                <div className="mt-3 flex justify-end">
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

            {/* Empty State or Submissions Table/Cards */}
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
              <>
                {/* Mobile & Tablet Stacked Cards */}
                <div className="space-y-3.5 lg:hidden">
                  {filteredSubmissions.map((row) => (
                    <article
                      key={row.id}
                      className="rounded-3xl border border-navy/10 bg-white p-5 shadow-[0_8px_24px_rgba(12,49,101,0.06)]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-base font-bold text-navy">{row.fullName}</h3>
                          <p className="mt-0.5 text-xs font-medium text-body">
                            {formatFacultySpeciality(row.facultySpeciality, lang)} ·{' '}
                            {formatYearLevel(row.yearLevel, lang)}
                          </p>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs ${organizeBadgeClass(
                            row.helpOrganize
                          )}`}
                        >
                          {translateChoiceValue(row.helpOrganize, ORGANIZE_INTEREST_OPTIONS, lang)}
                        </span>
                      </div>

                      <div className="mt-3 space-y-1 text-xs text-body">
                        <p dir="ltr" className="text-start font-medium text-navy-light tabular-nums">
                          {row.phoneNumber}
                        </p>
                        <p dir="ltr" className="truncate text-start">
                          {row.email}
                        </p>
                      </div>

                      {row.preferredRoles.length > 0 ? (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {row.preferredRoles.slice(0, 3).map((role) => (
                            <span
                              key={role}
                              className="inline-flex rounded-full bg-navy-tint px-2.5 py-1 text-[11px] font-semibold text-navy"
                            >
                              {translateChoiceValue(role, PREFERRED_ROLE_OPTIONS, lang)}
                            </span>
                          ))}
                          {row.preferredRoles.length > 3 ? (
                            <span className="inline-flex rounded-full bg-navy-tint px-2.5 py-1 text-[11px] font-semibold text-navy tabular-nums">
                              +{row.preferredRoles.length - 3}
                            </span>
                          ) : null}
                        </div>
                      ) : null}

                      <div className="mt-4 flex items-center justify-between border-t border-navy-tint pt-3">
                        <span className="text-xs text-body/80 tabular-nums">
                          {formatShortDate(row.timestamp, lang)}
                        </span>

                        <button
                          type="button"
                          onClick={() => setSelectedRecord(row)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-navy px-4 py-2 text-xs font-bold text-white transition-colors duration-150 hover:bg-navy-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          <Eye className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                          <span>{t('dashboard.table.view')}</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>

                {/* Desktop Data Table */}
                <section className="hidden overflow-hidden rounded-3xl border border-navy/10 bg-white shadow-[0_10px_32px_rgba(12,49,101,0.06)] lg:block">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-start text-sm">
                      <thead>
                        <tr className="border-b border-navy/10 bg-navy-tint/60 text-xs font-bold text-navy">
                          <th scope="col" className="px-5 py-4 text-start">
                            {t('dashboard.table.applicant')}
                          </th>
                          <th scope="col" className="px-4 py-4 text-start">
                            {t('dashboard.table.academic')}
                          </th>
                          <th scope="col" className="px-4 py-4 text-start">
                            {t('dashboard.table.contact')}
                          </th>
                          <th scope="col" className="px-4 py-4 text-start">
                            {t('dashboard.table.roles')}
                          </th>
                          <th scope="col" className="px-4 py-4 text-start">
                            {t('dashboard.table.organize')}
                          </th>
                          <th scope="col" className="px-4 py-4 text-start">
                            {t('dashboard.table.date')}
                          </th>
                          <th scope="col" className="px-5 py-4 text-end">
                            {t('dashboard.table.details')}
                          </th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-navy-tint">
                        {filteredSubmissions.map((row) => (
                          <tr
                            key={row.id}
                            className="transition-colors duration-150 hover:bg-navy-tint/35"
                          >
                            <td className="px-5 py-4 align-top">
                              <p className="font-bold text-navy">{row.fullName}</p>
                              <p className="mt-0.5 text-xs text-body/80">
                                {translateChoiceValue(row.gender, GENDER_OPTIONS, lang)}
                              </p>
                            </td>

                            <td className="px-4 py-4 align-top">
                              <p className="max-w-[230px] font-medium text-navy">
                                {formatFacultySpeciality(row.facultySpeciality, lang)}
                              </p>
                              <p className="mt-0.5 text-xs text-body">
                                {formatYearLevel(row.yearLevel, lang)}
                              </p>
                            </td>

                            <td className="px-4 py-4 align-top">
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

                            <td className="px-4 py-4 align-top">
                              <div className="flex max-w-[230px] flex-wrap gap-1.5">
                                {row.preferredRoles.slice(0, 2).map((role) => (
                                  <span
                                    key={role}
                                    className="inline-flex rounded-full bg-navy-tint px-2.5 py-0.5 text-xs font-semibold text-navy"
                                  >
                                    {translateChoiceValue(role, PREFERRED_ROLE_OPTIONS, lang)}
                                  </span>
                                ))}
                                {row.preferredRoles.length > 2 ? (
                                  <span className="inline-flex rounded-full bg-navy-tint px-2 py-0.5 text-xs font-semibold text-navy tabular-nums">
                                    +{row.preferredRoles.length - 2}
                                  </span>
                                ) : null}
                              </div>
                            </td>

                            <td className="px-4 py-4 align-top">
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

                            <td className="whitespace-nowrap px-4 py-4 align-top text-xs text-body tabular-nums">
                              {formatShortDate(row.timestamp, lang)}
                            </td>

                            <td className="px-5 py-4 text-end align-top">
                              <button
                                type="button"
                                onClick={() => setSelectedRecord(row)}
                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-navy/15 bg-navy-tint/60 px-3.5 py-1.5 text-xs font-bold text-navy transition-colors duration-150 hover:bg-navy hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                              >
                                <Eye className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                                <span>{t('dashboard.table.view')}</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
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
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-navy/15 bg-white shadow-[0_24px_64px_rgba(12,49,101,0.3)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-navy-tint bg-white px-6 py-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-accent">
                  {t('dashboard.modal.title')}
                </p>
                <h2 id="applicant-modal-title" className="mt-0.5 text-xl font-bold text-navy">
                  {selectedRecord.fullName}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label={t('dashboard.modal.close')}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-navy/15 bg-navy-tint/60 text-navy transition-colors hover:bg-navy-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-6 p-6">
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
                    <p className="mt-1 text-sm font-bold text-navy">
                      {translateChoiceValue(
                        selectedRecord.helpOrganize,
                        ORGANIZE_INTEREST_OPTIONS,
                        lang
                      )}
                    </p>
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

            <div className="flex justify-end border-t border-navy-tint bg-navy-tint/30 px-6 py-4">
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
    </div>
  );
}
