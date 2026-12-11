import type { SupportedLanguage } from './events';

export interface FormChoiceOption {
  value: string;
  label: Record<SupportedLanguage, string>;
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
    label: { ar: 'السنة الأولى ليسانس (L1)', fr: '1re année Licence (L1)', en: '1st Year (L1)' },
  },
  {
    value: '2ND year',
    label: { ar: 'السنة الثانية ليسانس (L2)', fr: '2e année Licence (L2)', en: '2nd Year (L2)' },
  },
  {
    value: '3RD year',
    label: { ar: 'السنة الثالثة ليسانس (L3)', fr: '3e année Licence (L3)', en: '3rd Year (L3)' },
  },
  {
    value: 'M1',
    label: { ar: 'ماستر 1 (M1)', fr: 'Master 1 (M1)', en: 'Master 1 (M1)' },
  },
  {
    value: 'M2',
    label: { ar: 'ماستر 2 (M2)', fr: 'Master 2 (M2)', en: 'Master 2 (M2)' },
  },
  {
    value: 'Other',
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
