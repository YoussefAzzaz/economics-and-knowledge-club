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

export interface ClubEvent {
  id: string;
  icon: EventIconKey;
  featured?: boolean;
  accessType: EventAccessType;
  keepTitleUntranslated?: boolean;
  date: Record<SupportedLanguage, string>;
  title: Record<SupportedLanguage, string>;
  description: Record<SupportedLanguage, string>;
}

/**
 * Editable list of upcoming events.
 * Update dates, titles, descriptions, or badges here without modifying components.
 */
export const UPCOMING_EVENTS: ClubEvent[] = [
  {
    id: 'employment-fair',
    icon: 'briefcase',
    featured: true,
    accessType: 'open',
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
