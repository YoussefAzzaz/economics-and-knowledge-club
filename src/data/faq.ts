import type { SupportedLanguage } from './events';

export interface FaqItem {
  id: string;
  question: Record<SupportedLanguage, string>;
  answer: Record<SupportedLanguage, string>;
}

/**
 * Editable list of frequently asked questions.
 */
export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'who-can-join',
    question: {
      ar: 'من يمكنه الانضمام إلى النادي؟',
      fr: 'Qui peut rejoindre le club ?',
      en: 'Who can join the club?',
    },
    answer: {
      ar: 'الانضمام مفتوح لجميع طلبة جامعة مصطفى اسطمبولي – معسكر، من كل الكليات والتخصصات.',
      fr: 'L’adhésion est ouverte à tous les étudiants de l’Université Mustapha Stambouli de Mascara, toutes facultés et spécialités confondues.',
      en: 'Membership is open to all students enrolled at Mustapha Stambouli University of Mascara, across every faculty and major.',
    },
  },
  {
    id: 'is-it-free',
    question: {
      ar: 'هل الانضمام مجاني؟',
      fr: 'L’adhésion est-elle gratuite ?',
      en: 'Is membership free?',
    },
    answer: {
      ar: 'نعم، الانضمام مجاني تمامًا.',
      fr: 'Oui, l’adhésion au club est entièrement gratuite.',
      en: 'Yes, joining the club is completely free of charge.',
    },
  },
  {
    id: 'how-to-join',
    question: {
      ar: 'كيف أنضم إلى النادي؟',
      fr: 'Comment adhérer au club ?',
      en: 'How do I join the club?',
    },
    answer: {
      ar: 'املأ استمارة التسجيل عبر الزر أو امسح رمز QR أسفل الصفحة.',
      fr: 'Remplissez le formulaire d’inscription via le bouton dédié ou scannez le code QR en bas de la page.',
      en: 'Complete the online registration form using the button below or by scanning the QR code at the bottom of this page.',
    },
  },
  {
    id: 'events-open',
    question: {
      ar: 'هل الفعاليات مفتوحة للجميع؟',
      fr: 'Les événements sont-ils ouverts à tous ?',
      en: 'Are events open to everyone?',
    },
    answer: {
      ar: 'بعض الفعاليات مفتوحة لكل من يرغب في الحضور أو المشاركة، وبعضها بمقاعد محدودة ويتطلب التسجيل المسبق عبر استمارة يُعلن عنها.',
      fr: 'Certains événements sont en accès libre pour tous les participants, tandis que les ateliers à places limitées nécessitent une inscription préalable via un formulaire annoncé à l’avance.',
      en: 'Major forums and lectures are open to all attendees, while hands-on workshops have limited seats and require advance registration through an announced form.',
    },
  },
  {
    id: 'economics-major',
    question: {
      ar: 'هل يجب أن أكون طالبًا في الاقتصاد؟',
      fr: 'Faut-il être étudiant en sciences économiques ?',
      en: 'Do I need to be an economics student?',
    },
    answer: {
      ar: 'لا، النادي مفتوح لكل الطلبة المهتمين بالاقتصاد والمقاولاتية والتسويق.',
      fr: 'Non, le club accueille tous les étudiants qui s’intéressent à l’économie, à l’entrepreneuriat et au marketing.',
      en: 'No. We welcome students from any discipline who have a genuine interest in economics, entrepreneurship, and marketing.',
    },
  },
  {
    id: 'club-vs-organization',
    question: {
      ar: 'ما الفرق بين النادي العلمي والمنظمة الطلابية؟',
      fr: 'Quelle est la différence entre un club scientifique et une organisation estudiantine ?',
      en: 'What is the difference between a scientific club and a student organization?',
    },
    answer: {
      ar: 'النادي العلمي يركز على التكوين الأكاديمي والمهني وتطوير مهارات الطلبة عبر المحاضرات والورشات والتظاهرات العلمية، بينما تُعنى المنظمات الطلابية بالتمثيل النقابي والدفاع عن الحقوق البيداغوجية والاجتماعية للطلبة أمام الإدارة.',
      fr: 'Un club scientifique se concentre sur la formation académique et professionnelle ainsi que le développement des compétences à travers des conférences, ateliers et événements scientifiques. Les organisations estudiantines, quant à elles, assurent un rôle syndical de représentation et de défense des droits pédagogiques et sociaux des étudiants auprès de l’administration.',
      en: 'A scientific club focuses on academic and professional growth, building practical skills through lectures, workshops, and scientific or entrepreneurship events. Student organizations (unions), on the other hand, focus on student representation and advocating for students’ pedagogical and social rights with the university administration.',
    },
  },
  {
    id: 'stay-updated',
    question: {
      ar: 'كيف أتابع جديد النادي؟',
      fr: 'Comment suivre l’actualité du club ?',
      en: 'How can I stay updated on club news?',
    },
    answer: {
      ar: 'تابعونا على إنستغرام وفيسبوك لمعرفة مواعيد الفعاليات والتسجيلات.',
      fr: 'Suivez nos pages Instagram et Facebook pour connaître les dates des prochains événements et l’ouverture des inscriptions.',
      en: 'Follow us on Instagram and Facebook for event schedules and registration announcements.',
    },
  },
];
