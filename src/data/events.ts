import type { ApplicationStatus } from './registrationForm';

export type SupportedLanguage = 'ar' | 'fr' | 'en';

export type EventIconKey =
  | 'briefcase'
  | 'rocket'
  | 'film'
  | 'camera'
  | 'laptop'
  | 'megaphone'
  | 'building'
  | 'presentation';

export type EventAccessType = 'open' | 'registration';

export type EventStatus = 'upcoming' | 'open_for_registration' | 'finished';

export const DEFAULT_EVENT_LOCATION: Record<SupportedLanguage, string> = {
  ar: 'كلية العلوم الاقتصادية والتجارية وعلوم التسيير – جامعة معسكر',
  fr: 'Faculté des Sciences Économiques, Université de Mascara',
  en: 'Faculty of Economic Sciences, University of Mascara',
};

export interface ClubEvent {
  id: string;
  icon: EventIconKey;
  featured?: boolean;
  accessType: EventAccessType;
  status: EventStatus;
  /** Optional ISO date string (YYYY-MM-DD). Empty string means upcoming / date TBA. */
  eventDate: string;
  location: Record<SupportedLanguage, string>;
  /** Optional seat cap when accessType === 'registration'. Null means unspecified / unlimited. */
  maxPlaces: number | null;
  /** Total event registration submissions (synced from EventRegistrations sheet). */
  registeredCount?: number;
  /** Accepted registrations count (used to compute remaining seats). */
  acceptedCount?: number;
  keepTitleUntranslated?: boolean;
  date: Record<SupportedLanguage, string>;
  title: Record<SupportedLanguage, string>;
  description: Record<SupportedLanguage, string>;
}

export interface EventRegistrationPayload {
  eventId: string;
  eventTitle: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  facultySpeciality: string;
  yearLevel: string;
  yearLevelOther: string;
  notes: string;
  language: SupportedLanguage;
}

export interface EventRegistrationRecord {
  id: string;
  rowNumber: number;
  timestamp: string;
  eventId: string;
  eventTitle: string;
  status: ApplicationStatus;
  fullName: string;
  email: string;
  phoneNumber: string;
  facultySpeciality: string;
  yearLevel: string;
  notes: string;
  language: string;
}

export function normalizeEventStatus(raw: unknown): EventStatus {
  const val = String(raw || '')
    .trim()
    .toLowerCase();
  if (
    val === 'open_for_registration' ||
    val === 'open for registration' ||
    val === 'open for inscription' ||
    val === 'open'
  ) {
    return 'open_for_registration';
  }
  if (val === 'finished' || val === 'done' || val === 'completed' || val === 'past') {
    return 'finished';
  }
  return 'upcoming';
}

export function formatEventDateLabel(event: ClubEvent, lang: SupportedLanguage): string {
  const iso = (event.eventDate || '').trim();
  if (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [year, month, day] = iso.split('-').map(Number);
    const d = new Date(year, month - 1, day);
    if (!Number.isNaN(d.getTime())) {
      const locale = lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-FR' : 'en-GB';
      return new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(d);
    }
  }
  if (event.date?.[lang]?.trim()) {
    return event.date[lang].trim();
  }
  return lang === 'ar' ? 'قريبًا' : lang === 'fr' ? 'Bientôt' : 'Coming soon';
}

export function getAvailablePlaces(event: ClubEvent): number | null {
  if (event.accessType !== 'registration') return null;
  if (typeof event.maxPlaces !== 'number' || !Number.isFinite(event.maxPlaces) || event.maxPlaces <= 0) {
    return null;
  }
  const taken = Math.max(0, Number(event.acceptedCount || 0));
  return Math.max(0, event.maxPlaces - taken);
}

/**
 * Editable default list of upcoming events (fallback when offline or before Google Sheets sync).
 */
export const UPCOMING_EVENTS: ClubEvent[] = [
  {
    id: 'employment-fair',
    icon: 'briefcase',
    featured: true,
    accessType: 'open',
    status: 'upcoming',
    eventDate: '',
    location: { ...DEFAULT_EVENT_LOCATION },
    maxPlaces: null,
    date: {
      ar: 'قريبًا',
      fr: 'Bientôt',
      en: 'Coming soon',
    },
    title: {
      ar: "الصالون الأول للتوظيف بمعسكر (Le Premier Salon de l'Emploi)",
      fr: 'Le Premier Salon de l’Emploi de Mascara',
      en: "First Mascara Employment Fair (Le Premier Salon de l'Emploi)",
    },
    description: {
      ar: 'أول صالون للتوظيف في معسكر مخصص للطلبة، يجمعهم بالمؤسسات وأصحاب العمل لاكتشاف فرص التوظيف والتربص.',
      fr: 'Le premier salon de l’emploi à Mascara dédié aux étudiants, les réunissant avec des entreprises et des recruteurs pour découvrir des offres de stage et d’embauche.',
      en: 'Mascara’s first student-focused career fair, bringing students together with companies and employers to explore internships and job openings.',
    },
  },
  {
    id: 'entrepreneurship-flood',
    icon: 'rocket',
    featured: true,
    accessType: 'open',
    status: 'upcoming',
    eventDate: '',
    location: { ...DEFAULT_EVENT_LOCATION },
    maxPlaces: null,
    keepTitleUntranslated: true,
    date: {
      ar: 'قريبًا',
      fr: 'Bientôt',
      en: 'Coming soon',
    },
    title: {
      ar: 'طوفان المقاولاتية',
      fr: 'طوفان المقاولاتية',
      en: 'طوفان المقاولاتية',
    },
    description: {
      ar: 'صالون للمقاولاتية يعرض مشاريع الطلبة ويجمعهم برواد الأعمال وهيئات المرافقة والتمويل.',
      fr: 'Un salon de l’entrepreneuriat mettant en vitrine les projets étudiants et favorisant la rencontre avec des entrepreneurs et des organismes d’accompagnement et de financement.',
      en: 'An entrepreneurship forum showcasing student projects and connecting founders with experienced entrepreneurs, incubators, and funding bodies.',
    },
  },
  {
    id: 'video-editing-workshop',
    icon: 'film',
    featured: false,
    accessType: 'registration',
    status: 'upcoming',
    eventDate: '',
    location: { ...DEFAULT_EVENT_LOCATION },
    maxPlaces: 30,
    date: {
      ar: 'قريبًا',
      fr: 'Bientôt',
      en: 'Coming soon',
    },
    title: {
      ar: 'ورشة المونتاج وصناعة الفيديو',
      fr: 'Atelier montage et production vidéo',
      en: 'Video Editing and Production Workshop',
    },
    description: {
      ar: 'أساسيات تحرير الفيديو وصناعة محتوى احترافي لمواقع التواصل.',
      fr: 'Maîtriser les bases du montage vidéo et produire des contenus soignés pour les réseaux sociaux.',
      en: 'Fundamentals of video editing and producing structured visual content for social platforms.',
    },
  },
  {
    id: 'photography-workshop',
    icon: 'camera',
    featured: false,
    accessType: 'registration',
    status: 'upcoming',
    eventDate: '',
    location: { ...DEFAULT_EVENT_LOCATION },
    maxPlaces: 30,
    date: {
      ar: 'قريبًا',
      fr: 'Bientôt',
      en: 'Coming soon',
    },
    title: {
      ar: 'ورشة التصوير الفوتوغرافي',
      fr: 'Atelier photographie',
      en: 'Photography Workshop',
    },
    description: {
      ar: 'أساسيات التصوير واستعماله في التسويق والترويج للعلامات التجارية.',
      fr: 'Apprendre les fondamentaux de la photographie et son usage en marketing et communication de marque.',
      en: 'Core photography techniques and how visual storytelling supports brand marketing.',
    },
  },
  {
    id: 'freelance-workshop',
    icon: 'laptop',
    featured: false,
    accessType: 'registration',
    status: 'upcoming',
    eventDate: '',
    location: { ...DEFAULT_EVENT_LOCATION },
    maxPlaces: 35,
    date: {
      ar: 'قريبًا',
      fr: 'Bientôt',
      en: 'Coming soon',
    },
    title: {
      ar: 'ورشة العمل الحر (Freelance)',
      fr: 'Atelier travail indépendant (Freelance)',
      en: 'Freelancing Workshop',
    },
    description: {
      ar: 'كيف تبدأ كمستقل، تبني ملفك المهني، وتجد أولى فرصك.',
      fr: 'Comment débuter en freelance, structurer son portfolio professionnel et décrocher ses premières missions.',
      en: 'How to start working independently, build a credible portfolio, and land your first client projects.',
    },
  },
  {
    id: 'digital-marketing-workshop',
    icon: 'megaphone',
    featured: false,
    accessType: 'registration',
    status: 'upcoming',
    eventDate: '',
    location: { ...DEFAULT_EVENT_LOCATION },
    maxPlaces: 35,
    date: {
      ar: 'قريبًا',
      fr: 'Bientôt',
      en: 'Coming soon',
    },
    title: {
      ar: 'ورشة التسويق الرقمي',
      fr: 'Atelier marketing digital',
      en: 'Digital Marketing Workshop',
    },
    description: {
      ar: 'استراتيجيات التسويق عبر مواقع التواصل وبناء الهوية الرقمية.',
      fr: 'Stratégies de communication sur les réseaux sociaux et construction d’une identité numérique cohérente.',
      en: 'Social media marketing strategies and building a coherent digital brand presence.',
    },
  },
  {
    id: 'corporate-field-visits',
    icon: 'building',
    featured: false,
    accessType: 'registration',
    status: 'upcoming',
    eventDate: '',
    location: { ...DEFAULT_EVENT_LOCATION },
    maxPlaces: 25,
    date: {
      ar: 'قريبًا',
      fr: 'Bientôt',
      en: 'Coming soon',
    },
    title: {
      ar: 'خرجات ميدانية إلى المؤسسات',
      fr: 'Sorties sur le terrain en entreprise',
      en: 'Corporate Field Visits',
    },
    description: {
      ar: 'زيارات لمؤسسات اقتصادية للتعرف على بيئة العمل الحقيقية.',
      fr: 'Visites guidées au sein d’entreprises économiques pour observer un environnement professionnel réel.',
      en: 'Guided visits to economic enterprises to experience day-to-day workplace operations.',
    },
  },
  {
    id: 'expert-lectures',
    icon: 'presentation',
    featured: false,
    accessType: 'open',
    status: 'upcoming',
    eventDate: '',
    location: { ...DEFAULT_EVENT_LOCATION },
    maxPlaces: null,
    date: {
      ar: 'قريبًا',
      fr: 'Bientôt',
      en: 'Coming soon',
    },
    title: {
      ar: 'سلسلة محاضرات مع الخبراء',
      fr: 'Cycle de conférences avec des experts',
      en: 'Expert Lecture Series',
    },
    description: {
      ar: 'لقاءات دورية مع أساتذة ومهنيين حول الاقتصاد والمقاولاتية.',
      fr: 'Rencontres régulières avec des universitaires et des praticiens autour de l’économie et de l’entrepreneuriat.',
      en: 'Regular sessions with academics and industry practitioners on economics and entrepreneurship.',
    },
  },
];
