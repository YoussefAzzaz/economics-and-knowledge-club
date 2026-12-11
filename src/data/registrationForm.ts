import type { SupportedLanguage } from './events';

export interface FormChoiceOption {
  value: string;
  label: Record<SupportedLanguage, string>;
  shortCode?: string;
  shortLabel?: Record<SupportedLanguage, string>;
}

export type ApplicationStatus = 'Awaiting Approval' | 'Accepted' | 'Refused';

export const APPLICATION_STATUS_OPTIONS: Array<{
  value: ApplicationStatus;
  label: Record<SupportedLanguage, string>;
}> = [
  {
    value: 'Awaiting Approval',
    label: {
      ar: 'قيد الانتظار',
      fr: 'En attente',
      en: 'Awaiting Approval',
    },
  },
  {
    value: 'Accepted',
    label: {
      ar: 'مقبول',
      fr: 'Accepté',
      en: 'Accepted',
    },
  },
  {
    value: 'Refused',
    label: {
      ar: 'مرفوض',
      fr: 'Refusé',
      en: 'Refused',
    },
  },
];

export function normalizeApplicationStatus(raw: unknown): ApplicationStatus {
  const s = String(raw || '')
    .trim()
    .toLowerCase();
  if (s === 'accepted' || s === 'approved' || s === 'مقبول' || s === 'accepté') {
    return 'Accepted';
  }
  if (s === 'refused' || s === 'rejected' || s === 'مرفوض' || s === 'refusé') {
    return 'Refused';
  }
  return 'Awaiting Approval';
}

export const GENDER_OPTIONS: FormChoiceOption[] = [
  {
    value: 'Female',
    label: { ar: 'أنثى', fr: 'Femme', en: 'Female' },
  },
  {
    value: 'Male',
    label: { ar: 'ذكر', fr: 'Homme', en: 'Male' },
  },
];

export const YEAR_LEVEL_OPTIONS: FormChoiceOption[] = [
  {
    value: '1ST year',
    shortCode: 'L1',
    shortLabel: { ar: 'سنة 1', fr: '1re ann.', en: '1st Yr' },
    label: { ar: 'السنة الأولى ليسانس (L1)', fr: '1re année Licence (L1)', en: '1st Year (L1)' },
  },
  {
    value: '2ND year',
    shortCode: 'L2',
    shortLabel: { ar: 'سنة 2', fr: '2e ann.', en: '2nd Yr' },
    label: { ar: 'السنة الثانية ليسانس (L2)', fr: '2e année Licence (L2)', en: '2nd Year (L2)' },
  },
  {
    value: '3RD year',
    shortCode: 'L3',
    shortLabel: { ar: 'سنة 3', fr: '3e ann.', en: '3rd Yr' },
    label: { ar: 'السنة الثالثة ليسانس (L3)', fr: '3e année Licence (L3)', en: '3rd Year (L3)' },
  },
  {
    value: 'M1',
    shortCode: 'M1',
    shortLabel: { ar: 'ماستر 1', fr: 'Master 1', en: 'Master 1' },
    label: { ar: 'ماستر 1 (M1)', fr: 'Master 1 (M1)', en: 'Master 1 (M1)' },
  },
  {
    value: 'M2',
    shortCode: 'M2',
    shortLabel: { ar: 'ماستر 2', fr: 'Master 2', en: 'Master 2' },
    label: { ar: 'ماستر 2 (M2)', fr: 'Master 2 (M2)', en: 'Master 2 (M2)' },
  },
  {
    value: 'Other',
    shortCode: '+',
    shortLabel: { ar: 'آخر', fr: 'Autre', en: 'Other' },
    label: { ar: 'تخصص أو مستوى آخر', fr: 'Autre', en: 'Other' },
  },
];

export const YES_NO_OPTIONS: FormChoiceOption[] = [
  {
    value: 'Yes',
    label: { ar: 'نعم', fr: 'Oui', en: 'Yes' },
  },
  {
    value: 'No',
    label: { ar: 'لا', fr: 'Non', en: 'No' },
  },
];

export const ORGANIZE_INTEREST_OPTIONS: FormChoiceOption[] = [
  {
    value: 'Yes',
    label: { ar: 'نعم', fr: 'Oui', en: 'Yes' },
  },
  {
    value: 'No',
    label: { ar: 'لا', fr: 'Non', en: 'No' },
  },
  {
    value: 'Maybe',
    label: { ar: 'ربما', fr: 'Peut-être', en: 'Maybe' },
  },
];

export const PREFERRED_ROLE_OPTIONS: FormChoiceOption[] = [
  {
    value: 'Active Member',
    label: { ar: 'عضو نشط', fr: 'Membre actif', en: 'Active Member' },
  },
  {
    value: 'Event Organization',
    label: { ar: 'تنظيم الفعاليات', fr: 'Organisation d’événements', en: 'Event Organization' },
  },
  {
    value: 'Marketing and Communication',
    label: { ar: 'التسويق والتواصل', fr: 'Marketing et communication', en: 'Marketing and Communication' },
  },
  {
    value: 'Volunteering',
    label: { ar: 'العمل التطوعي', fr: 'Bénévolat', en: 'Volunteering' },
  },
  {
    value: 'RH member',
    label: { ar: 'عضو الموارد البشرية (RH)', fr: 'Membre Ressources Humaines (RH)', en: 'HR Member' },
  },
  {
    value: 'External relations member',
    label: { ar: 'عضو العلاقات الخارجية', fr: 'Membre Relations Externes', en: 'External Relations Member' },
  },
];

export interface RegistrationPayload {
  fullName: string;
  gender: string;
  dateOfBirth: string;
  phoneNumber: string;
  email: string;
  facultySpeciality: string;
  yearLevel: string;
  yearLevelOther: string;
  skills: string;
  projectIdea: string;
  previousClub: string;
  previousExperience: string;
  helpOrganize: string;
  preferredRoles: string[];
  thoughts: string;
  language: SupportedLanguage;
}

export interface SubmissionRecord {
  id: string;
  rowNumber: number;
  timestamp: string;
  status: ApplicationStatus;
  fullName: string;
  gender: string;
  dateOfBirth: string;
  phoneNumber: string;
  email: string;
  facultySpeciality: string;
  yearLevel: string;
  skills: string;
  projectIdea: string;
  previousClub: string;
  previousExperience: string;
  helpOrganize: string;
  preferredRoles: string[];
  thoughts: string;
  language: string;
}
