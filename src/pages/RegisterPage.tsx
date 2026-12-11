import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  RotateCcw,
  Send,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { HeroBackground } from '../components/HeroBackground';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import {
  MASCARA_FACULTIES,
  OTHER_OPTION_VALUE,
  serializeFacultySpeciality,
  type MascaraSpecialityOption,
} from '../data/mascaraUniversity';
import {
  GENDER_OPTIONS,
  ORGANIZE_INTEREST_OPTIONS,
  PREFERRED_ROLE_OPTIONS,
  YEAR_LEVEL_OPTIONS,
  YES_NO_OPTIONS,
  type RegistrationPayload,
} from '../data/registrationForm';
import type { SupportedLanguage } from '../data/events';
import { submitRegistrationInBackground } from '../services/registrationApi';

interface RegisterPageProps {
  onNavigateHome: () => void;
}

type FormErrors = Partial<
  Record<
    keyof RegistrationPayload | 'faculty' | 'speciality' | 'customFacultySpeciality' | 'form',
    string
  >
>;

const INITIAL_FORM: Omit<RegistrationPayload, 'language'> = {
  fullName: '',
  gender: '',
  dateOfBirth: '',
  phoneNumber: '',
  email: '',
  facultySpeciality: '',
  yearLevel: '',
  yearLevelOther: '',
  skills: '',
  projectIdea: '',
  previousClub: '',
  previousExperience: '',
  helpOrganize: '',
  preferredRoles: [],
  thoughts: '',
};

export function RegisterPage({ onNavigateHome }: RegisterPageProps) {
  const { t, i18n } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const lang = ((i18n.resolvedLanguage as SupportedLanguage) || 'ar') as SupportedLanguage;
  const isRtl = lang === 'ar';
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  const [form, setForm] = useState(INITIAL_FORM);
  const [selectedFacultyId, setSelectedFacultyId] = useState('');
  const [selectedSpeciality, setSelectedSpeciality] = useState('');
  const [customFacultySpeciality, setCustomFacultySpeciality] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);

  const selectedFaculty = useMemo(
    () => MASCARA_FACULTIES.find((faculty) => faculty.id === selectedFacultyId) ?? null,
    [selectedFacultyId]
  );

  const groupedSpecialties = useMemo(() => {
    if (!selectedFaculty) {
      return {
        ungrouped: [] as MascaraSpecialityOption[],
        groups: [] as Array<{ groupName: string; items: MascaraSpecialityOption[] }>,
      };
    }

    const ungrouped: MascaraSpecialityOption[] = [];
    const groups: Array<{ groupName: string; items: MascaraSpecialityOption[] }> = [];
    const groupMap = new Map<string, MascaraSpecialityOption[]>();

    for (const item of selectedFaculty.specialties) {
      const groupName = item.group?.[lang];
      if (!groupName) {
        ungrouped.push(item);
      } else {
        let bucket = groupMap.get(groupName);
        if (!bucket) {
          bucket = [];
          groupMap.set(groupName, bucket);
          groups.push({ groupName, items: bucket });
        }
        bucket.push(item);
      }
    }

    return { ungrouped, groups };
  }, [selectedFaculty, lang]);

  useEffect(() => {
    document.title = t('registration.pageTitle');
  }, [t, lang]);

  const setField = <K extends keyof typeof INITIAL_FORM>(
    field: K,
    value: (typeof INITIAL_FORM)[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field] || errors.form) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        delete next.form;
        return next;
      });
    }
  };

  const toggleRole = (roleValue: string) => {
    setForm((prev) => {
      const exists = prev.preferredRoles.includes(roleValue);
      const preferredRoles = exists
        ? prev.preferredRoles.filter((r) => r !== roleValue)
        : [...prev.preferredRoles, roleValue];
      return { ...prev, preferredRoles };
    });
    if (errors.preferredRoles || errors.form) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.preferredRoles;
        delete next.form;
        return next;
      });
    }
  };

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    const reqMsg = t('registration.errors.required');

    if (!form.fullName.trim()) next.fullName = reqMsg;
    if (!form.gender) next.gender = reqMsg;
    if (!form.dateOfBirth) next.dateOfBirth = reqMsg;
    if (!form.phoneNumber.trim()) next.phoneNumber = reqMsg;

    const emailTrimmed = form.email.trim();
    if (!emailTrimmed) {
      next.email = reqMsg;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      next.email = t('registration.errors.invalidEmail');
    }

    if (!selectedFacultyId) {
      next.faculty = reqMsg;
    } else if (selectedFacultyId === 'other') {
      if (!customFacultySpeciality.trim()) {
        next.customFacultySpeciality = reqMsg;
      }
    } else if (!selectedSpeciality) {
      next.speciality = reqMsg;
    } else if (
      selectedSpeciality === OTHER_OPTION_VALUE &&
      !customFacultySpeciality.trim()
    ) {
      next.customFacultySpeciality = reqMsg;
    }

    if (!form.yearLevel) {
      next.yearLevel = reqMsg;
    } else if (form.yearLevel === 'Other' && !form.yearLevelOther.trim()) {
      next.yearLevelOther = reqMsg;
    }

    if (!form.skills.trim()) next.skills = reqMsg;
    if (!form.projectIdea.trim()) next.projectIdea = reqMsg;
    if (!form.previousClub) next.previousClub = reqMsg;
    if (!form.helpOrganize) next.helpOrganize = reqMsg;
    if (form.preferredRoles.length === 0) {
      next.preferredRoles = t('registration.errors.selectOne');
    }

    return next;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validate();

    if (Object.keys(validationErrors).length > 0) {
      setErrors({
        ...validationErrors,
        form: t('registration.errors.fixBeforeSubmit'),
      });
      // Focus the first invalid control smoothly
      const firstKey = Object.keys(validationErrors)[0];
      const targetEl = formRef.current?.querySelector<HTMLElement>(
        `[data-field="${firstKey}"]`
      );
      targetEl?.focus();
      targetEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const resolvedFacultySpeciality =
      selectedFacultyId === 'other'
        ? customFacultySpeciality.trim()
        : selectedFaculty
          ? serializeFacultySpeciality(
              selectedFaculty,
              selectedSpeciality,
              customFacultySpeciality
            )
          : form.facultySpeciality.trim();

    // Fire Google Sheet background submission in parallel without blocking the UI
    submitRegistrationInBackground({
      ...form,
      facultySpeciality: resolvedFacultySpeciality,
      language: lang,
    });

    setSubmitted(true);
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  const handleClear = () => {
    setForm(INITIAL_FORM);
    setSelectedFacultyId('');
    setSelectedSpeciality('');
    setCustomFacultySpeciality('');
    setErrors({});
  };

  const clearAcademicErrors = () => {
    setErrors((prev) => {
      if (
        !prev.faculty &&
        !prev.speciality &&
        !prev.customFacultySpeciality &&
        !prev.facultySpeciality &&
        !prev.form
      ) {
        return prev;
      }
      const next = { ...prev };
      delete next.faculty;
      delete next.speciality;
      delete next.customFacultySpeciality;
      delete next.facultySpeciality;
      delete next.form;
      return next;
    });
  };

  const inputClass = (hasError: boolean) =>
    `w-full rounded-xl border bg-white px-4 py-3 text-sm text-navy placeholder:text-body/55 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-base ${
      hasError
        ? 'border-accent ring-1 ring-accent'
        : 'border-navy/15 hover:border-navy-light/40 focus:border-navy-light'
    }`;

  return (
    <div className="min-h-screen bg-navy-tint text-body">
      {/* Top Hero Header */}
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
              <span>{t('registration.backToHome')}</span>
            </a>

            <LanguageSwitcher isScrolled={false} />
          </div>

          <div className="mx-auto mt-8 flex max-w-3xl flex-col items-center text-center sm:mt-10">
            <BrandLogo alt={t('meta.logoAlt')} size="md" surface="onDark" priority />

            <span className="mt-5 inline-flex items-center rounded-full bg-accent px-4 py-1 text-xs font-bold text-navy">
              {t('registration.badge')}
            </span>

            <h1 className="mt-4 text-balance text-2xl font-bold tracking-tight text-white sm:text-4xl">
              {t('registration.title')}
            </h1>

            <p className="mt-4 max-w-[64ch] text-pretty text-sm text-white/85 sm:text-base">
              {t('registration.intro')}
            </p>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto -mt-8 max-w-[840px] px-4 pb-20 sm:-mt-10 sm:px-6">
        {submitted ? (
          <motion.section
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            aria-live="polite"
            className="rounded-3xl border border-navy/10 bg-white p-7 text-center shadow-[0_18px_50px_rgba(12,49,101,0.12)] sm:p-12"
          >
            <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/20 text-navy ring-1 ring-accent/40">
              <CheckCircle2 className="h-9 w-9 text-accent" strokeWidth={2} aria-hidden="true" />
            </div>

            <h2 className="mt-6 text-balance text-2xl font-bold text-navy sm:text-3xl">
              {t('registration.done.title')}
            </h2>

            <p className="mx-auto mt-3 max-w-[52ch] text-pretty text-base text-body sm:text-lg">
              {t('registration.done.message')}
            </p>

            <div className="mt-8">
              <button
                type="button"
                onClick={onNavigateHome}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-accent px-8 py-3.5 text-base font-bold text-navy shadow-[0_8px_24px_rgba(240,156,65,0.3)] transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                <BackIcon className="h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden="true" />
                <span>{t('registration.done.returnNow')}</span>
              </button>
            </div>
          </motion.section>
        ) : (
          <form
            ref={formRef}
            onSubmit={handleSubmit}
            noValidate
            className="space-y-6"
          >
            {/* Card 1: Personal Information */}
            <section className="rounded-3xl border border-navy/10 bg-white p-5 shadow-[0_8px_30px_rgba(12,49,101,0.06)] sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-tint pb-4">
                <h2 className="text-lg font-bold text-navy sm:text-xl">
                  {t('registration.groups.personal')}
                </h2>
                <span className="text-xs font-semibold text-navy-light">
                  {t('registration.requiredNote')}
                </span>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                {/* 1. Full Name */}
                <div className="sm:col-span-2">
                  <label
                    htmlFor="reg-fullName"
                    className="mb-1.5 block text-sm font-semibold text-navy"
                  >
                    {t('registration.fields.fullName.label')}{' '}
                    <span className="text-accent">*</span>
                  </label>
                  <input
                    id="reg-fullName"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    required
                    data-field="fullName"
                    value={form.fullName}
                    onChange={(e) => setField('fullName', e.target.value)}
                    placeholder={t('registration.fields.fullName.placeholder')}
                    className={inputClass(Boolean(errors.fullName))}
                  />
                  {errors.fullName ? (
                    <p className="mt-1.5 text-xs font-semibold text-navy">{errors.fullName}</p>
                  ) : null}
                </div>

                {/* 2. Gender */}
                <div>
                  <span className="mb-1.5 block text-sm font-semibold text-navy">
                    {t('registration.fields.gender.label')}{' '}
                    <span className="text-accent">*</span>
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    {GENDER_OPTIONS.map((opt, idx) => {
                      const active = form.gender === opt.value;
                      return (
                        <label
                          key={opt.value}
                          className={`flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors duration-150 focus-within:ring-2 focus-within:ring-accent ${
                            active
                              ? 'border-navy bg-navy text-white'
                              : 'border-navy/15 bg-navy-tint/35 text-navy hover:border-navy-light/40 hover:bg-navy-tint/60'
                          }`}
                        >
                          <input
                            type="radio"
                            name="gender"
                            value={opt.value}
                            data-field={idx === 0 ? 'gender' : undefined}
                            checked={active}
                            onChange={(e) => setField('gender', e.target.value)}
                            className="sr-only"
                          />
                          <span>{opt.label[lang]}</span>
                        </label>
                      );
                    })}
                  </div>
                  {errors.gender ? (
                    <p className="mt-1.5 text-xs font-semibold text-navy">{errors.gender}</p>
                  ) : null}
                </div>

                {/* 3. Date of birth */}
                <div>
                  <label
                    htmlFor="reg-dateOfBirth"
                    className="mb-1.5 block text-sm font-semibold text-navy"
                  >
                    {t('registration.fields.dateOfBirth.label')}{' '}
                    <span className="text-accent">*</span>
                  </label>
                  <input
                    id="reg-dateOfBirth"
                    name="dateOfBirth"
                    type="date"
                    autoComplete="bday"
                    required
                    data-field="dateOfBirth"
                    value={form.dateOfBirth}
                    onChange={(e) => setField('dateOfBirth', e.target.value)}
                    className={inputClass(Boolean(errors.dateOfBirth))}
                  />
                  {errors.dateOfBirth ? (
                    <p className="mt-1.5 text-xs font-semibold text-navy">
                      {errors.dateOfBirth}
                    </p>
                  ) : null}
                </div>

                {/* 4. Phone Number */}
                <div>
                  <label
                    htmlFor="reg-phoneNumber"
                    className="mb-1.5 block text-sm font-semibold text-navy"
                  >
                    {t('registration.fields.phoneNumber.label')}{' '}
                    <span className="text-accent">*</span>
                  </label>
                  <input
                    id="reg-phoneNumber"
                    name="phoneNumber"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    spellCheck={false}
                    required
                    data-field="phoneNumber"
                    value={form.phoneNumber}
                    onChange={(e) => setField('phoneNumber', e.target.value)}
                    placeholder={t('registration.fields.phoneNumber.placeholder')}
                    className={inputClass(Boolean(errors.phoneNumber))}
                  />
                  {errors.phoneNumber ? (
                    <p className="mt-1.5 text-xs font-semibold text-navy">
                      {errors.phoneNumber}
                    </p>
                  ) : null}
                </div>

                {/* 5. Email */}
                <div>
                  <label
                    htmlFor="reg-email"
                    className="mb-1.5 block text-sm font-semibold text-navy"
                  >
                    {t('registration.fields.email.label')}{' '}
                    <span className="text-accent">*</span>
                  </label>
                  <input
                    id="reg-email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    spellCheck={false}
                    required
                    data-field="email"
                    value={form.email}
                    onChange={(e) => setField('email', e.target.value)}
                    placeholder={t('registration.fields.email.placeholder')}
                    className={inputClass(Boolean(errors.email))}
                  />
                  {errors.email ? (
                    <p className="mt-1.5 text-xs font-semibold text-navy">{errors.email}</p>
                  ) : null}
                </div>
              </div>
            </section>

            {/* Card 2: Academic Background */}
            <section className="rounded-3xl border border-navy/10 bg-white p-5 shadow-[0_8px_30px_rgba(12,49,101,0.06)] sm:p-8">
              <h2 className="border-b border-navy-tint pb-4 text-lg font-bold text-navy sm:text-xl">
                {t('registration.groups.academic')}
              </h2>

              <div className="mt-6 space-y-5">
                {/* 6. Faculty + Speciality (Mascara Cascading Dropdowns) */}
                <div>
                  <span className="mb-2 block text-sm font-semibold text-navy">
                    {t('registration.fields.facultySpeciality.label')}{' '}
                    <span className="text-accent">*</span>
                  </span>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {/* Faculty Select */}
                    <div>
                      <label
                        htmlFor="reg-faculty"
                        className="mb-1.5 block text-xs font-semibold text-navy-light"
                      >
                        {t('registration.fields.facultySpeciality.facultyLabel')}
                      </label>
                      <select
                        id="reg-faculty"
                        name="faculty"
                        required
                        data-field="faculty"
                        value={selectedFacultyId}
                        onChange={(e) => {
                          const nextFacultyId = e.target.value;
                          setSelectedFacultyId(nextFacultyId);
                          setSelectedSpeciality('');
                          setCustomFacultySpeciality('');
                          setForm((prev) => ({ ...prev, facultySpeciality: '' }));
                          clearAcademicErrors();
                        }}
                        className={`min-h-[48px] w-full rounded-xl border bg-white px-4 py-3 text-sm font-medium text-navy transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-base ${
                          errors.faculty
                            ? 'border-accent ring-1 ring-accent'
                            : 'border-navy/15 hover:border-navy-light/40 focus:border-navy-light'
                        }`}
                      >
                        <option value="">
                          {t('registration.fields.facultySpeciality.facultyPlaceholder')}
                        </option>
                        {MASCARA_FACULTIES.map((faculty) => (
                          <option key={faculty.id} value={faculty.id}>
                            {faculty.label[lang]}
                          </option>
                        ))}
                        <option value="other">
                          {t('registration.fields.facultySpeciality.otherFacultyOption')}
                        </option>
                      </select>
                      {errors.faculty ? (
                        <p className="mt-1.5 text-xs font-semibold text-navy">
                          {errors.faculty}
                        </p>
                      ) : null}
                    </div>

                    {/* Speciality Select (hidden when Faculty = "other") */}
                    {selectedFacultyId !== 'other' ? (
                      <div>
                        <label
                          htmlFor="reg-speciality"
                          className="mb-1.5 block text-xs font-semibold text-navy-light"
                        >
                          {t('registration.fields.facultySpeciality.specialityLabel')}
                        </label>
                        <select
                          id="reg-speciality"
                          name="speciality"
                          required
                          disabled={!selectedFaculty}
                          data-field="speciality"
                          value={selectedSpeciality}
                          onChange={(e) => {
                            const nextSpec = e.target.value;
                            setSelectedSpeciality(nextSpec);
                            if (nextSpec !== OTHER_OPTION_VALUE) {
                              setCustomFacultySpeciality('');
                            }
                            if (selectedFaculty) {
                              setField(
                                'facultySpeciality',
                                serializeFacultySpeciality(
                                  selectedFaculty,
                                  nextSpec,
                                  nextSpec === OTHER_OPTION_VALUE ? customFacultySpeciality : ''
                                )
                              );
                            }
                            clearAcademicErrors();
                          }}
                          className={`min-h-[48px] w-full rounded-xl border px-4 py-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-base ${
                            !selectedFaculty
                              ? 'cursor-not-allowed border-navy/10 bg-navy-tint/40 text-body/65'
                              : errors.speciality
                                ? 'border-accent bg-white text-navy ring-1 ring-accent'
                                : 'border-navy/15 bg-white text-navy hover:border-navy-light/40 focus:border-navy-light'
                          }`}
                        >
                          <option value="">
                            {selectedFaculty
                              ? t('registration.fields.facultySpeciality.specialityPlaceholder')
                              : t('registration.fields.facultySpeciality.selectFacultyFirst')}
                          </option>

                          {groupedSpecialties.ungrouped.map((spec) => (
                            <option key={spec.value} value={spec.value}>
                              {spec.label[lang]}
                            </option>
                          ))}

                          {groupedSpecialties.groups.map((grp) => (
                            <optgroup key={grp.groupName} label={grp.groupName}>
                              {grp.items.map((spec) => (
                                <option key={spec.value} value={spec.value}>
                                  {spec.label[lang]}
                                </option>
                              ))}
                            </optgroup>
                          ))}

                          {selectedFaculty ? (
                            <option value={OTHER_OPTION_VALUE}>
                              {t('registration.fields.facultySpeciality.otherSpecialityOption')}
                            </option>
                          ) : null}
                        </select>
                        {errors.speciality ? (
                          <p className="mt-1.5 text-xs font-semibold text-navy">
                            {errors.speciality}
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  {/* Custom text input if Faculty = "other" OR Speciality = "Other" */}
                  {selectedFacultyId === 'other' || selectedSpeciality === OTHER_OPTION_VALUE ? (
                    <div className="mt-3">
                      <label htmlFor="reg-custom-faculty" className="sr-only">
                        {t('registration.fields.facultySpeciality.label')}
                      </label>
                      <input
                        id="reg-custom-faculty"
                        type="text"
                        required
                        data-field="customFacultySpeciality"
                        value={customFacultySpeciality}
                        onChange={(e) => {
                          const nextCustom = e.target.value;
                          setCustomFacultySpeciality(nextCustom);
                          if (selectedFacultyId === 'other') {
                            setField('facultySpeciality', nextCustom);
                          } else if (selectedFaculty) {
                            setField(
                              'facultySpeciality',
                              serializeFacultySpeciality(
                                selectedFaculty,
                                OTHER_OPTION_VALUE,
                                nextCustom
                              )
                            );
                          }
                          clearAcademicErrors();
                        }}
                        placeholder={
                          selectedFacultyId === 'other'
                            ? t('registration.fields.facultySpeciality.customFacultyPlaceholder')
                            : t('registration.fields.facultySpeciality.customSpecialityPlaceholder')
                        }
                        className={inputClass(Boolean(errors.customFacultySpeciality))}
                      />
                      {errors.customFacultySpeciality ? (
                        <p className="mt-1.5 text-xs font-semibold text-navy">
                          {errors.customFacultySpeciality}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                {/* 7. University year level */}
                <div>
                  <span className="mb-2 block text-sm font-semibold text-navy">
                    {t('registration.fields.yearLevel.label')}{' '}
                    <span className="text-accent">*</span>
                  </span>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {YEAR_LEVEL_OPTIONS.map((opt, idx) => {
                      const active = form.yearLevel === opt.value;
                      return (
                        <label
                          key={opt.value}
                          className={`flex min-h-[46px] cursor-pointer items-center justify-center rounded-xl border px-3.5 py-2.5 text-center text-sm font-semibold transition-colors duration-150 focus-within:ring-2 focus-within:ring-accent ${
                            active
                              ? 'border-navy bg-navy text-white'
                              : 'border-navy/15 bg-navy-tint/35 text-navy hover:border-navy-light/40 hover:bg-navy-tint/60'
                          }`}
                        >
                          <input
                            type="radio"
                            name="yearLevel"
                            value={opt.value}
                            data-field={idx === 0 ? 'yearLevel' : undefined}
                            checked={active}
                            onChange={(e) => setField('yearLevel', e.target.value)}
                            className="sr-only"
                          />
                          <span>{opt.label[lang]}</span>
                        </label>
                      );
                    })}
                  </div>

                  {form.yearLevel === 'Other' ? (
                    <div className="mt-3">
                      <label htmlFor="reg-yearLevelOther" className="sr-only">
                        {t('registration.fields.yearLevel.otherPlaceholder')}
                      </label>
                      <input
                        id="reg-yearLevelOther"
                        name="yearLevelOther"
                        type="text"
                        required
                        data-field="yearLevelOther"
                        value={form.yearLevelOther}
                        onChange={(e) => setField('yearLevelOther', e.target.value)}
                        placeholder={t('registration.fields.yearLevel.otherPlaceholder')}
                        className={inputClass(Boolean(errors.yearLevelOther))}
                      />
                      {errors.yearLevelOther ? (
                        <p className="mt-1.5 text-xs font-semibold text-navy">
                          {errors.yearLevelOther}
                        </p>
                      ) : null}
                    </div>
                  ) : null}

                  {errors.yearLevel ? (
                    <p className="mt-1.5 text-xs font-semibold text-navy">{errors.yearLevel}</p>
                  ) : null}
                </div>
              </div>
            </section>

            {/* Card 3: Skills & Project Ideas */}
            <section className="rounded-3xl border border-navy/10 bg-white p-5 shadow-[0_8px_30px_rgba(12,49,101,0.06)] sm:p-8">
              <h2 className="border-b border-navy-tint pb-4 text-lg font-bold text-navy sm:text-xl">
                {t('registration.groups.skills')}
              </h2>

              <div className="mt-6 space-y-5">
                {/* 8. Skills / Talents */}
                <div>
                  <label
                    htmlFor="reg-skills"
                    className="mb-1.5 block text-sm font-semibold text-navy"
                  >
                    {t('registration.fields.skills.label')}{' '}
                    <span className="text-accent">*</span>
                  </label>
                  <textarea
                    id="reg-skills"
                    name="skills"
                    rows={3}
                    required
                    data-field="skills"
                    value={form.skills}
                    onChange={(e) => setField('skills', e.target.value)}
                    placeholder={t('registration.fields.skills.placeholder')}
                    className={inputClass(Boolean(errors.skills))}
                  />
                  {errors.skills ? (
                    <p className="mt-1.5 text-xs font-semibold text-navy">{errors.skills}</p>
                  ) : null}
                </div>

                {/* 9. Project Idea */}
                <div>
                  <label
                    htmlFor="reg-projectIdea"
                    className="mb-1.5 block text-sm font-semibold text-navy"
                  >
                    {t('registration.fields.projectIdea.label')}{' '}
                    <span className="text-accent">*</span>
                  </label>
                  <textarea
                    id="reg-projectIdea"
                    name="projectIdea"
                    rows={3}
                    required
                    data-field="projectIdea"
                    value={form.projectIdea}
                    onChange={(e) => setField('projectIdea', e.target.value)}
                    placeholder={t('registration.fields.projectIdea.placeholder')}
                    className={inputClass(Boolean(errors.projectIdea))}
                  />
                  {errors.projectIdea ? (
                    <p className="mt-1.5 text-xs font-semibold text-navy">
                      {errors.projectIdea}
                    </p>
                  ) : null}
                </div>
              </div>
            </section>

            {/* Card 4: Experience & Preferred Roles */}
            <section className="rounded-3xl border border-navy/10 bg-white p-5 shadow-[0_8px_30px_rgba(12,49,101,0.06)] sm:p-8">
              <h2 className="border-b border-navy-tint pb-4 text-lg font-bold text-navy sm:text-xl">
                {t('registration.groups.involvement')}
              </h2>

              <div className="mt-6 space-y-6">
                {/* 10. Previously joined a student club */}
                <div>
                  <span className="mb-2 block text-sm font-semibold text-navy">
                    {t('registration.fields.previousClub.label')}{' '}
                    <span className="text-accent">*</span>
                  </span>
                  <div className="grid max-w-xs grid-cols-2 gap-2.5">
                    {YES_NO_OPTIONS.map((opt, idx) => {
                      const active = form.previousClub === opt.value;
                      return (
                        <label
                          key={opt.value}
                          className={`flex min-h-[46px] cursor-pointer items-center justify-center rounded-xl border px-4 py-2 text-sm font-semibold transition-colors duration-150 focus-within:ring-2 focus-within:ring-accent ${
                            active
                              ? 'border-navy bg-navy text-white'
                              : 'border-navy/15 bg-navy-tint/35 text-navy hover:border-navy-light/40 hover:bg-navy-tint/60'
                          }`}
                        >
                          <input
                            type="radio"
                            name="previousClub"
                            value={opt.value}
                            data-field={idx === 0 ? 'previousClub' : undefined}
                            checked={active}
                            onChange={(e) => setField('previousClub', e.target.value)}
                            className="sr-only"
                          />
                          <span>{opt.label[lang]}</span>
                        </label>
                      );
                    })}
                  </div>
                  {errors.previousClub ? (
                    <p className="mt-1.5 text-xs font-semibold text-navy">
                      {errors.previousClub}
                    </p>
                  ) : null}
                </div>

                {/* 11. Experience (Optional) */}
                <div>
                  <label
                    htmlFor="reg-previousExperience"
                    className="mb-1.5 block text-sm font-semibold text-navy"
                  >
                    {t('registration.fields.previousExperience.label')}{' '}
                    <span className="text-xs font-medium text-body/75">
                      {t('registration.fields.previousExperience.optional')}
                    </span>
                  </label>
                  <textarea
                    id="reg-previousExperience"
                    name="previousExperience"
                    rows={2}
                    value={form.previousExperience}
                    onChange={(e) => setField('previousExperience', e.target.value)}
                    placeholder={t('registration.fields.previousExperience.placeholder')}
                    className={inputClass(false)}
                  />
                </div>

                {/* 12. Interested in organizing */}
                <div>
                  <span className="mb-2 block text-sm font-semibold text-navy">
                    {t('registration.fields.helpOrganize.label')}{' '}
                    <span className="text-accent">*</span>
                  </span>
                  <div className="grid max-w-md grid-cols-3 gap-2.5">
                    {ORGANIZE_INTEREST_OPTIONS.map((opt, idx) => {
                      const active = form.helpOrganize === opt.value;
                      return (
                        <label
                          key={opt.value}
                          className={`flex min-h-[46px] cursor-pointer items-center justify-center rounded-xl border px-3 py-2 text-sm font-semibold transition-colors duration-150 focus-within:ring-2 focus-within:ring-accent ${
                            active
                              ? 'border-navy bg-navy text-white'
                              : 'border-navy/15 bg-navy-tint/35 text-navy hover:border-navy-light/40 hover:bg-navy-tint/60'
                          }`}
                        >
                          <input
                            type="radio"
                            name="helpOrganize"
                            value={opt.value}
                            data-field={idx === 0 ? 'helpOrganize' : undefined}
                            checked={active}
                            onChange={(e) => setField('helpOrganize', e.target.value)}
                            className="sr-only"
                          />
                          <span>{opt.label[lang]}</span>
                        </label>
                      );
                    })}
                  </div>
                  {errors.helpOrganize ? (
                    <p className="mt-1.5 text-xs font-semibold text-navy">
                      {errors.helpOrganize}
                    </p>
                  ) : null}
                </div>

                {/* 13. Preferred Roles (Checkboxes) */}
                <div>
                  <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-navy">
                      {t('registration.fields.preferredRoles.label')}{' '}
                      <span className="text-accent">*</span>
                    </span>
                    <span className="text-xs font-medium text-body/75">
                      {t('registration.fields.preferredRoles.hint')}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {PREFERRED_ROLE_OPTIONS.map((opt, idx) => {
                      const checked = form.preferredRoles.includes(opt.value);
                      return (
                        <label
                          key={opt.value}
                          className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors duration-150 focus-within:ring-2 focus-within:ring-accent ${
                            checked
                              ? 'border-accent bg-accent/15 text-navy'
                              : 'border-navy/15 bg-navy-tint/35 text-navy hover:border-navy-light/40 hover:bg-navy-tint/60'
                          }`}
                        >
                          <input
                            type="checkbox"
                            name="preferredRoles"
                            value={opt.value}
                            data-field={idx === 0 ? 'preferredRoles' : undefined}
                            checked={checked}
                            onChange={() => toggleRole(opt.value)}
                            className="sr-only"
                          />
                          <span
                            aria-hidden="true"
                            className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                              checked
                                ? 'border-accent bg-accent text-navy'
                                : 'border-navy/30 bg-white'
                            }`}
                          >
                            {checked ? <Check className="h-3.5 w-3.5" strokeWidth={2.75} /> : null}
                          </span>
                          <span>{opt.label[lang]}</span>
                        </label>
                      );
                    })}
                  </div>
                  {errors.preferredRoles ? (
                    <p className="mt-1.5 text-xs font-semibold text-navy">
                      {errors.preferredRoles}
                    </p>
                  ) : null}
                </div>

                {/* 14. Thoughts, ideas, or questions (Optional) */}
                <div>
                  <label
                    htmlFor="reg-thoughts"
                    className="mb-1.5 block text-sm font-semibold text-navy"
                  >
                    {t('registration.fields.thoughts.label')}{' '}
                    <span className="text-xs font-medium text-body/75">
                      {t('registration.fields.thoughts.optional')}
                    </span>
                  </label>
                  <textarea
                    id="reg-thoughts"
                    name="thoughts"
                    rows={3}
                    value={form.thoughts}
                    onChange={(e) => setField('thoughts', e.target.value)}
                    placeholder={t('registration.fields.thoughts.placeholder')}
                    className={inputClass(false)}
                  />
                </div>
              </div>
            </section>

            {/* Validation summary + Submit & Clear */}
            {errors.form ? (
              <div
                role="alert"
                aria-live="polite"
                className="rounded-2xl border border-accent bg-accent/15 px-5 py-3.5 text-sm font-semibold text-navy"
              >
                {errors.form}
              </div>
            ) : null}

            <div className="flex flex-col-reverse items-stretch justify-between gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-navy/20 bg-white px-5 py-3 text-sm font-semibold text-navy transition-colors duration-150 hover:bg-navy-tint/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>{t('registration.clear')}</span>
              </button>

              <button
                type="submit"
                className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-2xl bg-accent px-9 py-3.5 text-base font-bold text-navy shadow-[0_8px_24px_rgba(240,156,65,0.34)] transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                <span>{t('registration.submit')}</span>
                <Send className="h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden="true" />
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
