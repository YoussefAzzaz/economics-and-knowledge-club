import type { SupportedLanguage } from './events';

export interface MascaraSpecialityOption {
  value: string;
  group?: Record<SupportedLanguage, string>;
  label: Record<SupportedLanguage, string>;
}

export interface MascaraFaculty {
  id: string;
  value: string;
  label: Record<SupportedLanguage, string>;
  specialties: MascaraSpecialityOption[];
}

export const OTHER_OPTION_VALUE = 'Other';

/**
 * Faculties, departments/fields, and specialties offered at
 * Mustapha Stambouli University of Mascara (univ-mascara.dz).
 */
export const MASCARA_FACULTIES: MascaraFaculty[] = [
  {
    id: 'fsecg',
    value: 'Faculty of Economic, Commercial and Management Sciences (FSECG)',
    label: {
      ar: 'كلية العلوم الاقتصادية والتجارية وعلوم التسيير (FSECG)',
      fr: 'Faculté des Sciences Économiques, Commerciales et des Sciences de Gestion (FSECG)',
      en: 'Faculty of Economic, Commercial and Management Sciences (FSECG)',
    },
    specialties: [
      {
        value: 'Common Track - Economic, Commercial & Management Sciences (L1)',
        group: { ar: 'الجذع المشترك', fr: 'Tronc commun', en: 'Common Track' },
        label: {
          ar: 'الجذع المشترك علوم اقتصادية وتجارية وعلوم التسيير (L1)',
          fr: 'Tronc commun Sciences Économiques, Commerciales et de Gestion (L1)',
          en: 'Common Track – Economic, Commercial & Management Sciences (L1)',
        },
      },
      // Sciences Économiques
      {
        value: 'Economic Sciences',
        group: { ar: 'شعبة العلوم الاقتصادية', fr: 'Filière Sciences Économiques', en: 'Economics Department' },
        label: { ar: 'علوم اقتصادية (عام / L2)', fr: 'Sciences Économiques (Filière)', en: 'Economic Sciences' },
      },
      {
        value: 'Monetary and Banking Economics',
        group: { ar: 'شعبة العلوم الاقتصادية', fr: 'Filière Sciences Économiques', en: 'Economics Department' },
        label: { ar: 'اقتصاد نقدي وبنكي', fr: 'Économie Monétaire et Bancaire', en: 'Monetary and Banking Economics' },
      },
      {
        value: 'Quantitative Economics',
        group: { ar: 'شعبة العلوم الاقتصادية', fr: 'Filière Sciences Économiques', en: 'Economics Department' },
        label: { ar: 'اقتصاد كمي', fr: 'Économie Quantitative', en: 'Quantitative Economics' },
      },
      {
        value: 'Economic Analysis and Foresight',
        group: { ar: 'شعبة العلوم الاقتصادية', fr: 'Filière Sciences Économiques', en: 'Economics Department' },
        label: { ar: 'تحليل اقتصادي واستشراف', fr: 'Analyse Économique et Prospective', en: 'Economic Analysis and Foresight' },
      },
      {
        value: 'Development Economics',
        group: { ar: 'شعبة العلوم الاقتصادية', fr: 'Filière Sciences Économiques', en: 'Economics Department' },
        label: { ar: 'اقتصاد التنمية', fr: 'Économie du Développement', en: 'Development Economics' },
      },
      {
        value: 'Economics and Business Management',
        group: { ar: 'شعبة العلوم الاقتصادية', fr: 'Filière Sciences Économiques', en: 'Economics Department' },
        label: { ar: 'اقتصاد وتسيير المؤسسات', fr: 'Économie et Gestion d’Entreprises', en: 'Economics and Business Management' },
      },
      {
        value: 'Business Economics',
        group: { ar: 'شعبة العلوم الاقتصادية', fr: 'Filière Sciences Économiques', en: 'Economics Department' },
        label: { ar: 'اقتصاد الأعمال', fr: 'Économie des Affaires', en: 'Business Economics' },
      },
      {
        value: 'Digital Economics',
        group: { ar: 'شعبة العلوم الاقتصادية', fr: 'Filière Sciences Économiques', en: 'Economics Department' },
        label: { ar: 'الاقتصاد الرقمي', fr: 'Économie Numérique', en: 'Digital Economics' },
      },
      {
        value: 'International Economics',
        group: { ar: 'شعبة العلوم الاقتصادية', fr: 'Filière Sciences Économiques', en: 'Economics Department' },
        label: { ar: 'اقتصاد دولي', fr: 'Économie Internationale', en: 'International Economics' },
      },
      {
        value: 'Industrial Economics',
        group: { ar: 'شعبة العلوم الاقتصادية', fr: 'Filière Sciences Économiques', en: 'Economics Department' },
        label: { ar: 'اقتصاد صناعي', fr: 'Économie Industrielle', en: 'Industrial Economics' },
      },
      {
        value: 'Labor Economics',
        group: { ar: 'شعبة العلوم الاقتصادية', fr: 'Filière Sciences Économiques', en: 'Economics Department' },
        label: { ar: 'اقتصاديات العمل', fr: 'Économie du Travail', en: 'Labor Economics' },
      },
      // Sciences Commerciales
      {
        value: 'Commercial Sciences',
        group: { ar: 'شعبة العلوم التجارية', fr: 'Filière Sciences Commerciales', en: 'Commercial Sciences' },
        label: { ar: 'علوم تجارية (عام / L2)', fr: 'Sciences Commerciales (Filière)', en: 'Commercial Sciences' },
      },
      {
        value: 'Marketing',
        group: { ar: 'شعبة العلوم التجارية', fr: 'Filière Sciences Commerciales', en: 'Commercial Sciences' },
        label: { ar: 'التسويق', fr: 'Marketing', en: 'Marketing' },
      },
      {
        value: 'Services Marketing',
        group: { ar: 'شعبة العلوم التجارية', fr: 'Filière Sciences Commerciales', en: 'Commercial Sciences' },
        label: { ar: 'تسويق الخدمات', fr: 'Marketing des Services', en: 'Services Marketing' },
      },
      {
        value: 'Industrial Marketing',
        group: { ar: 'شعبة العلوم التجارية', fr: 'Filière Sciences Commerciales', en: 'Commercial Sciences' },
        label: { ar: 'التسويق الصناعي', fr: 'Marketing Industriel', en: 'Industrial Marketing' },
      },
      {
        value: 'International Finance and Trade',
        group: { ar: 'شعبة العلوم التجارية', fr: 'Filière Sciences Commerciales', en: 'Commercial Sciences' },
        label: { ar: 'مالية وتجارة دولية', fr: 'Finance et Commerce International', en: 'International Finance and Trade' },
      },
      // Sciences de Gestion
      {
        value: 'Management Sciences',
        group: { ar: 'شعبة علوم التسيير', fr: 'Filière Sciences de Gestion', en: 'Management Sciences' },
        label: { ar: 'علوم التسيير (عام / L2)', fr: 'Sciences de Gestion (Filière)', en: 'Management Sciences' },
      },
      {
        value: 'Business Administration',
        group: { ar: 'شعبة علوم التسيير', fr: 'Filière Sciences de Gestion', en: 'Management Sciences' },
        label: { ar: 'إدارة الأعمال', fr: 'Administration et Management des Affaires', en: 'Business Administration' },
      },
      {
        value: 'Human Resource Management',
        group: { ar: 'شعبة علوم التسيير', fr: 'Filière Sciences de Gestion', en: 'Management Sciences' },
        label: { ar: 'إدارة الموارد البشرية', fr: 'Gestion des Ressources Humaines (GRH)', en: 'Human Resource Management' },
      },
      {
        value: 'Entrepreneurship',
        group: { ar: 'شعبة علوم التسيير', fr: 'Filière Sciences de Gestion', en: 'Management Sciences' },
        label: { ar: 'المقاولاتية (ريادة الأعمال)', fr: 'Entrepreneuriat', en: 'Entrepreneurship' },
      },
      {
        value: 'Public Management',
        group: { ar: 'شعبة علوم التسيير', fr: 'Filière Sciences de Gestion', en: 'Management Sciences' },
        label: { ar: 'تسيير عمومي', fr: 'Management Public', en: 'Public Management' },
      },
      {
        value: 'Strategic Management',
        group: { ar: 'شعبة علوم التسيير', fr: 'Filière Sciences de Gestion', en: 'Management Sciences' },
        label: { ar: 'إدارة إستراتيجية', fr: 'Management Stratégique', en: 'Strategic Management' },
      },
      // Finance & Comptabilité
      {
        value: 'Finance and Accounting',
        group: { ar: 'شعبة علوم المالية والمحاسبة', fr: 'Filière Finance et Comptabilité', en: 'Finance & Accounting' },
        label: { ar: 'علوم مالية ومحاسبة (عام / L2)', fr: 'Finance et Comptabilité (Filière)', en: 'Finance and Accounting' },
      },
      {
        value: 'Accounting',
        group: { ar: 'شعبة علوم المالية والمحاسبة', fr: 'Filière Finance et Comptabilité', en: 'Finance & Accounting' },
        label: { ar: 'المحاسبة', fr: 'Comptabilité', en: 'Accounting' },
      },
      {
        value: 'Finance',
        group: { ar: 'شعبة علوم المالية والمحاسبة', fr: 'Filière Finance et Comptabilité', en: 'Finance & Accounting' },
        label: { ar: 'المالية', fr: 'Finance', en: 'Finance' },
      },
      {
        value: 'Corporate Finance',
        group: { ar: 'شعبة علوم المالية والمحاسبة', fr: 'Filière Finance et Comptabilité', en: 'Finance & Accounting' },
        label: { ar: 'مالية المؤسسة', fr: 'Finance d’Entreprise', en: 'Corporate Finance' },
      },
      {
        value: 'Accounting and Auditing',
        group: { ar: 'شعبة علوم المالية والمحاسبة', fr: 'Filière Finance et Comptabilité', en: 'Finance & Accounting' },
        label: { ar: 'محاسبة وتدقيق', fr: 'Comptabilité et Audit', en: 'Accounting and Auditing' },
      },
      {
        value: 'Auditing and Management Control',
        group: { ar: 'شعبة علوم المالية والمحاسبة', fr: 'Filière Finance et Comptabilité', en: 'Finance & Accounting' },
        label: { ar: 'تدقيق ومراقبة التسيير', fr: 'Audit et Contrôle de Gestion', en: 'Auditing and Management Control' },
      },
      {
        value: 'General Accounting',
        group: { ar: 'شعبة علوم المالية والمحاسبة', fr: 'Filière Finance et Comptabilité', en: 'Finance & Accounting' },
        label: { ar: 'محاسبة عامة', fr: 'Comptabilité Générale', en: 'General Accounting' },
      },
    ],
  },
  {
    id: 'fse',
    value: 'Faculty of Exact Sciences (FSE)',
    label: {
      ar: 'كلية العلوم الدقيقة (FSE)',
      fr: 'Faculté des Sciences Exactes (FSE)',
      en: 'Faculty of Exact Sciences (FSE)',
    },
    specialties: [
      {
        value: 'Common Track - Mathematics & Computer Science (MI)',
        group: { ar: 'الجذوع المشتركة', fr: 'Troncs communs', en: 'Common Tracks' },
        label: {
          ar: 'الجذع المشترك رياضيات وإعلام آلي (MI)',
          fr: 'Tronc commun Mathématiques et Informatique (MI)',
          en: 'Common Track – Mathematics & Computer Science (MI)',
        },
      },
      {
        value: 'Common Track - Matter Sciences (SM)',
        group: { ar: 'الجذوع المشتركة', fr: 'Troncs communs', en: 'Common Tracks' },
        label: {
          ar: 'الجذع المشترك علوم المادة (SM)',
          fr: 'Tronc commun Sciences de la Matière (SM)',
          en: 'Common Track – Matter Sciences (SM)',
        },
      },
      // Computer Science
      {
        value: 'Computer Science - Information Systems',
        group: { ar: 'الإعلام الآلي', fr: 'Informatique', en: 'Computer Science' },
        label: { ar: 'إعلام آلي — نظم المعلوماتية', fr: 'Informatique — Systèmes d’Information', en: 'Computer Science – Information Systems' },
      },
      {
        value: 'Information Systems Engineering (ISI)',
        group: { ar: 'الإعلام الآلي', fr: 'Informatique', en: 'Computer Science' },
        label: { ar: 'هندسة الأنظمة المعلوماتية (ISI)', fr: 'Ingénierie des Systèmes Informatiques (ISI)', en: 'Information Systems Engineering (ISI)' },
      },
      {
        value: 'Information Systems & Web Technologies (SITW)',
        group: { ar: 'الإعلام الآلي', fr: 'Informatique', en: 'Computer Science' },
        label: { ar: 'نظم المعلومات وتكنولوجيات الويب (SITW)', fr: 'Systèmes d’Information et Technologies Web (SITW)', en: 'Information Systems & Web Technologies (SITW)' },
      },
      {
        value: 'Networks and Distributed Systems (RSD)',
        group: { ar: 'الإعلام الآلي', fr: 'Informatique', en: 'Computer Science' },
        label: { ar: 'الشبكات والأنظمة الموزعة (RSD)', fr: 'Réseaux et Systèmes Distribués (RSD)', en: 'Networks and Distributed Systems (RSD)' },
      },
      {
        value: 'Artificial Intelligence and Applications',
        group: { ar: 'الإعلام الآلي', fr: 'Informatique', en: 'Computer Science' },
        label: { ar: 'الذكاء الاصطناعي وتطبيقاته', fr: 'Intelligence Artificielle et ses Applications', en: 'Artificial Intelligence and Applications' },
      },
      // Mathematics
      {
        value: 'Mathematics',
        group: { ar: 'الرياضيات', fr: 'Mathématiques', en: 'Mathematics' },
        label: { ar: 'الرياضيات', fr: 'Mathématiques', en: 'Mathematics' },
      },
      {
        value: 'Mathematical Analysis',
        group: { ar: 'الرياضيات', fr: 'Mathématiques', en: 'Mathematics' },
        label: { ar: 'التحليل الرياضي', fr: 'Analyse Mathématique', en: 'Mathematical Analysis' },
      },
      {
        value: 'Differential Geometry and Applications',
        group: { ar: 'الرياضيات', fr: 'Mathématiques', en: 'Mathematics' },
        label: { ar: 'الهندسة التفاضلية وتطبيقاتها', fr: 'Géométrie Différentielle et Applications', en: 'Differential Geometry and Applications' },
      },
      // Physics
      {
        value: 'Fundamental Physics',
        group: { ar: 'الفيزياء', fr: 'Physique', en: 'Physics' },
        label: { ar: 'فيزياء أساسية', fr: 'Physique Fondamentale', en: 'Fundamental Physics' },
      },
      {
        value: 'Materials Physics',
        group: { ar: 'الفيزياء', fr: 'Physique', en: 'Physics' },
        label: { ar: 'فيزياء المواد', fr: 'Physique des Matériaux', en: 'Materials Physics' },
      },
      {
        value: 'Energetics Physics',
        group: { ar: 'الفيزياء', fr: 'Physique', en: 'Physics' },
        label: { ar: 'فيزياء طاقوية', fr: 'Physique Énergétique', en: 'Energetics Physics' },
      },
      // Chemistry
      {
        value: 'Fundamental Chemistry',
        group: { ar: 'الكيمياء', fr: 'Chimie', en: 'Chemistry' },
        label: { ar: 'كيمياء أساسية', fr: 'Chimie Fondamentale', en: 'Fundamental Chemistry' },
      },
      {
        value: 'Materials Chemistry',
        group: { ar: 'الكيمياء', fr: 'Chimie', en: 'Chemistry' },
        label: { ar: 'كيمياء المواد', fr: 'Chimie des Matériaux', en: 'Materials Chemistry' },
      },
      {
        value: 'Organic Chemistry',
        group: { ar: 'الكيمياء', fr: 'Chimie', en: 'Chemistry' },
        label: { ar: 'كيمياء عضوية', fr: 'Chimie Organique', en: 'Organic Chemistry' },
      },
      {
        value: 'Analytical Chemistry',
        group: { ar: 'الكيمياء', fr: 'Chimie', en: 'Chemistry' },
        label: { ar: 'كيمياء تحليلية', fr: 'Chimie Analytique', en: 'Analytical Chemistry' },
      },
      {
        value: 'Macromolecular Chemistry',
        group: { ar: 'الكيمياء', fr: 'Chimie', en: 'Chemistry' },
        label: { ar: 'كيمياء جزيئية كبيرة', fr: 'Chimie Macromoléculaire', en: 'Macromolecular Chemistry' },
      },
    ],
  },
  {
    id: 'fst',
    value: 'Faculty of Science and Technology (FST)',
    label: {
      ar: 'كلية العلوم والتكنولوجيا (FST)',
      fr: 'Faculté des Sciences et de la Technologie (FST)',
      en: 'Faculty of Science and Technology (FST)',
    },
    specialties: [
      {
        value: 'Common Track - Science & Technology (ST)',
        group: { ar: 'الجذع المشترك', fr: 'Tronc commun', en: 'Common Track' },
        label: {
          ar: 'الجذع المشترك علوم وتكنولوجيا (ST)',
          fr: 'Tronc commun Sciences et Technologie (ST)',
          en: 'Common Track – Science & Technology (ST)',
        },
      },
      // Mechanical
      {
        value: 'Mechanical Engineering',
        group: { ar: 'الهندسة الميكانيكية', fr: 'Génie Mécanique', en: 'Mechanical Engineering' },
        label: { ar: 'هندسة ميكانيكية (ليسانس / مهندس)', fr: 'Génie Mécanique (Licence / Ingénieur)', en: 'Mechanical Engineering (Licence / Engineer)' },
      },
      {
        value: 'Mechanical Construction',
        group: { ar: 'الهندسة الميكانيكية', fr: 'Génie Mécanique', en: 'Mechanical Engineering' },
        label: { ar: 'إنشاء ميكانيكي', fr: 'Construction Mécanique', en: 'Mechanical Construction' },
      },
      {
        value: 'Energetics',
        group: { ar: 'الهندسة الميكانيكية', fr: 'Génie Mécanique', en: 'Mechanical Engineering' },
        label: { ar: 'طاقوية', fr: 'Énergétique', en: 'Energetics' },
      },
      {
        value: 'Materials Engineering',
        group: { ar: 'الهندسة الميكانيكية', fr: 'Génie Mécanique', en: 'Mechanical Engineering' },
        label: { ar: 'هندسة المواد', fr: 'Génie des Matériaux', en: 'Materials Engineering' },
      },
      // Civil & Public Works
      {
        value: 'Civil Engineering',
        group: { ar: 'الهندسة المدنية والأشغال العمومية', fr: 'Génie Civil & Travaux Publics', en: 'Civil Engineering & Public Works' },
        label: { ar: 'هندسة مدنية (ليسانس / مهندس)', fr: 'Génie Civil (Licence / Ingénieur)', en: 'Civil Engineering (Licence / Engineer)' },
      },
      {
        value: 'Civil Engineering Materials',
        group: { ar: 'الهندسة المدنية والأشغال العمومية', fr: 'Génie Civil & Travaux Publics', en: 'Civil Engineering & Public Works' },
        label: { ar: 'مواد الهندسة المدنية', fr: 'Matériaux de Génie Civil', en: 'Civil Engineering Materials' },
      },
      {
        value: 'Structures',
        group: { ar: 'الهندسة المدنية والأشغال العمومية', fr: 'Génie Civil & Travaux Publics', en: 'Civil Engineering & Public Works' },
        label: { ar: 'هياكل', fr: 'Structures', en: 'Structures' },
      },
      {
        value: 'Public Works - Roads & Civil Structures',
        group: { ar: 'الهندسة المدنية والأشغال العمومية', fr: 'Génie Civil & Travaux Publics', en: 'Civil Engineering & Public Works' },
        label: { ar: 'أشغال عمومية — طرق ومنشآت فنية', fr: 'Travaux Publics — Routes et Ouvrages d’Art', en: 'Public Works – Roads & Civil Structures' },
      },
      // Electrical, Electronics, Automation & Telecom
      {
        value: 'Electrotechnics & Electrical Networks',
        group: { ar: 'الكهرباء والإلكترونيك والآلية', fr: 'Électrotechnique, Électronique & Automatique', en: 'Electrical, Electronics & Automation' },
        label: { ar: 'إلكتروتقني — شبكات كهربائية (ليسانس / مهندس)', fr: 'Électrotechnique — Réseaux Électriques', en: 'Electrotechnics & Electrical Networks' },
      },
      {
        value: 'Electromechanics',
        group: { ar: 'الكهرباء والإلكترونيك والآلية', fr: 'Électrotechnique, Électronique & Automatique', en: 'Electrical, Electronics & Automation' },
        label: { ar: 'كهروميكانيك', fr: 'Électromécanique', en: 'Electromechanics' },
      },
      {
        value: 'Embedded Systems Electronics',
        group: { ar: 'الكهرباء والإلكترونيك والآلية', fr: 'Électrotechnique, Électronique & Automatique', en: 'Electrical, Electronics & Automation' },
        label: { ar: 'إلكترونيك الأنظمة المضمنة', fr: 'Électronique des Systèmes Embarqués', en: 'Embedded Systems Electronics' },
      },
      {
        value: 'Automation and Systems',
        group: { ar: 'الكهرباء والإلكترونيك والآلية', fr: 'Électrotechnique, Électronique & Automatique', en: 'Electrical, Electronics & Automation' },
        label: { ar: 'آلية وأنظمة', fr: 'Automatique et Systèmes', en: 'Automation and Systems' },
      },
      {
        value: 'Automation and Industrial Control',
        group: { ar: 'الكهرباء والإلكترونيك والآلية', fr: 'Électrotechnique, Électronique & Automatique', en: 'Electrical, Electronics & Automation' },
        label: { ar: 'آليات وتحكم صناعي', fr: 'Automatismes et Contrôle Industriel', en: 'Automation and Industrial Control' },
      },
      {
        value: 'Telecommunications (Networks & Systems)',
        group: { ar: 'الكهرباء والإلكترونيك والآلية', fr: 'Électrotechnique, Électronique & Automatique', en: 'Electrical, Electronics & Automation' },
        label: { ar: 'اتصالات سلكية ولاسلكية (شبكات وأنظمة)', fr: 'Télécommunications (Réseaux et Systèmes)', en: 'Telecommunications (Networks & Systems)' },
      },
      // Hydraulics, Process, Biomedical & Architecture
      {
        value: 'Hydraulics (Water Resources & Structures)',
        group: { ar: 'الري والطرائق والبيوطبية', fr: 'Hydraulique, Procédés & Biomédical', en: 'Hydraulics, Process & Biomedical' },
        label: { ar: 'الري (الموارد المائية ومنشآت الري)', fr: 'Hydraulique (Ressources en Eau et Ouvrages)', en: 'Hydraulics (Water Resources & Structures)' },
      },
      {
        value: 'Chemical Process Engineering',
        group: { ar: 'الري والطرائق والبيوطبية', fr: 'Hydraulique, Procédés & Biomédical', en: 'Hydraulics, Process & Biomedical' },
        label: { ar: 'هندسة الطرائق الكيميائية', fr: 'Génie des Procédés Chimiques', en: 'Chemical Process Engineering' },
      },
      {
        value: 'Environmental Process Engineering',
        group: { ar: 'الري والطرائق والبيوطبية', fr: 'Hydraulique, Procédés & Biomédical', en: 'Hydraulics, Process & Biomedical' },
        label: { ar: 'هندسة طرائق للبيئة', fr: 'Génie des Procédés de l’Environnement', en: 'Environmental Process Engineering' },
      },
      {
        value: 'Pharmaceutical Process Engineering',
        group: { ar: 'الري والطرائق والبيوطبية', fr: 'Hydraulique, Procédés & Biomédical', en: 'Hydraulics, Process & Biomedical' },
        label: { ar: 'هندسة صيدلانية', fr: 'Génie Pharmaceutique', en: 'Pharmaceutical Process Engineering' },
      },
      {
        value: 'Biomedical Engineering & Instrumentation',
        group: { ar: 'الري والطرائق والبيوطبية', fr: 'Hydraulique, Procédés & Biomédical', en: 'Hydraulics, Process & Biomedical' },
        label: { ar: 'هندسة بيوطبية (أجهزة بيوطبية)', fr: 'Génie Biomédical (Instrumentation Biomédicale)', en: 'Biomedical Engineering & Instrumentation' },
      },
      {
        value: 'Architecture',
        group: { ar: 'الري والطرائق والبيوطبية', fr: 'Hydraulique, Procédés & Biomédical', en: 'Hydraulics, Process & Biomedical' },
        label: { ar: 'هندسة معمارية', fr: 'Architecture', en: 'Architecture' },
      },
    ],
  },
  {
    id: 'fsnv',
    value: 'Faculty of Natural and Life Sciences (FSNV)',
    label: {
      ar: 'كلية علوم الطبيعة والحياة (FSNV)',
      fr: 'Faculté des Sciences de la Nature et de la Vie (FSNV)',
      en: 'Faculty of Natural and Life Sciences (FSNV)',
    },
    specialties: [
      {
        value: 'Common Track - Natural & Life Sciences (SNV)',
        group: { ar: 'الجذع المشترك', fr: 'Tronc commun', en: 'Common Track' },
        label: {
          ar: 'الجذع المشترك علوم الطبيعة والحياة (SNV)',
          fr: 'Tronc commun Sciences de la Nature et de la Vie (SNV)',
          en: 'Common Track – Natural & Life Sciences (SNV)',
        },
      },
      {
        value: 'Biological Sciences',
        group: { ar: 'البيولوجيا والتكنولوجيا الحيوية والغذاء', fr: 'Biologie, Biotechnologie & Alimentation', en: 'Biology, Biotech & Food Sciences' },
        label: { ar: 'علوم بيولوجية', fr: 'Sciences Biologiques', en: 'Biological Sciences' },
      },
      {
        value: 'Biochemistry and Microbiology',
        group: { ar: 'البيولوجيا والتكنولوجيا الحيوية والغذاء', fr: 'Biologie, Biotechnologie & Alimentation', en: 'Biology, Biotech & Food Sciences' },
        label: { ar: 'بيوكيمياء وتحليل ميكروبيولوجي', fr: 'Biochimie et Microbiologie', en: 'Biochemistry and Microbiology' },
      },
      {
        value: 'Biotechnology and Natural Substances',
        group: { ar: 'البيولوجيا والتكنولوجيا الحيوية والغذاء', fr: 'Biologie, Biotechnologie & Alimentation', en: 'Biology, Biotech & Food Sciences' },
        label: { ar: 'تكنولوجيا حيوية وتثمين المواد الطبيعية', fr: 'Biotechnologies et Valorisation des Substances Naturelles', en: 'Biotechnology and Natural Substances' },
      },
      {
        value: 'Food Sciences, Nutrition and Quality Assurance',
        group: { ar: 'البيولوجيا والتكنولوجيا الحيوية والغذاء', fr: 'Biologie, Biotechnologie & Alimentation', en: 'Biology, Biotech & Food Sciences' },
        label: { ar: 'علوم الغذاء والتغذية وضمان الجودة', fr: 'Sciences Alimentaires, Nutrition et Assurance Qualité', en: 'Food Sciences, Nutrition and Quality Assurance' },
      },
      {
        value: 'Ecology and Environment',
        group: { ar: 'البيولوجيا والتكنولوجيا الحيوية والغذاء', fr: 'Biologie, Biotechnologie & Alimentation', en: 'Biology, Biotech & Food Sciences' },
        label: { ar: 'علم البيئة والمحيط والوراثة', fr: 'Écologie, Environnement et Génétique', en: 'Ecology, Environment and Genetics' },
      },
      {
        value: 'Plant Production & Perennial Crops',
        group: { ar: 'العلوم الفلاحية وعلوم الأرض', fr: 'Agronomie & Sciences de la Terre', en: 'Agronomy & Earth Sciences' },
        label: { ar: 'إنتاج نباتي وزراعات دائمة', fr: 'Production Végétale et Cultures Pérennes', en: 'Plant Production & Perennial Crops' },
      },
      {
        value: 'Animal Production and Nutrition',
        group: { ar: 'العلوم الفلاحية وعلوم الأرض', fr: 'Agronomie & Sciences de la Terre', en: 'Agronomy & Earth Sciences' },
        label: { ar: 'إنتاج وتغذية حيوانية', fr: 'Production et Nutrition Animale', en: 'Animal Production and Nutrition' },
      },
      {
        value: 'Plant Protection & Applied Phytopharmacy',
        group: { ar: 'العلوم الفلاحية وعلوم الأرض', fr: 'Agronomie & Sciences de la Terre', en: 'Agronomy & Earth Sciences' },
        label: { ar: 'حماية النباتات والفيتوفرماسيا التطبيقية', fr: 'Protection des Végétaux et Phytopharmacie Appliquée', en: 'Plant Protection & Applied Phytopharmacy' },
      },
      {
        value: 'Applied Geology & Hydrogeology (STU)',
        group: { ar: 'العلوم الفلاحية وعلوم الأرض', fr: 'Agronomie & Sciences de la Terre', en: 'Agronomy & Earth Sciences' },
        label: { ar: 'جيولوجيا تطبيقية وهيدروجيولوجيا (STU)', fr: 'Géologie Appliquée et Hydrogéologie (STU)', en: 'Applied Geology & Hydrogeology (STU)' },
      },
    ],
  },
  {
    id: 'medicine',
    value: 'Medical School Annex',
    label: {
      ar: 'ملحقة الطب (العلوم الطبية)',
      fr: 'Annexe de Médecine (Sciences Médicales)',
      en: 'Medical School Annex (Medical Sciences)',
    },
    specialties: [
      {
        value: 'Medicine',
        label: {
          ar: 'الطب (العلوم الطبية)',
          fr: 'Médecine (Sciences Médicales)',
          en: 'Medicine (Medical Sciences)',
        },
      },
    ],
  },
  {
    id: 'fdsp',
    value: 'Faculty of Law and Political Science (FDSP)',
    label: {
      ar: 'كلية الحقوق والعلوم السياسية (FDSP)',
      fr: 'Faculté de Droit et des Sciences Politiques (FDSP)',
      en: 'Faculty of Law and Political Science (FDSP)',
    },
    specialties: [
      {
        value: 'Law (Common Track)',
        group: { ar: 'قسم الحقوق', fr: 'Département de Droit', en: 'Law Department' },
        label: { ar: 'الحقوق (جذع مشترك)', fr: 'Droit (Tronc commun)', en: 'Law (Common Track)' },
      },
      {
        value: 'Public Law',
        group: { ar: 'قسم الحقوق', fr: 'Département de Droit', en: 'Law Department' },
        label: { ar: 'قانون عام', fr: 'Droit Public', en: 'Public Law' },
      },
      {
        value: 'Private Law',
        group: { ar: 'قسم الحقوق', fr: 'Département de Droit', en: 'Law Department' },
        label: { ar: 'قانون خاص', fr: 'Droit Privé', en: 'Private Law' },
      },
      {
        value: 'Economic and Business Law',
        group: { ar: 'قسم الحقوق', fr: 'Département de Droit', en: 'Law Department' },
        label: { ar: 'قانون اقتصادي وقانون الأعمال', fr: 'Droit Économique et des Affaires', en: 'Economic and Business Law' },
      },
      {
        value: 'Litigation Law',
        group: { ar: 'قسم الحقوق', fr: 'Département de Droit', en: 'Law Department' },
        label: { ar: 'قانون المنازعات', fr: 'Droit des Contentieux', en: 'Litigation Law' },
      },
      {
        value: 'Family Law',
        group: { ar: 'قسم الحقوق', fr: 'Département de Droit', en: 'Law Department' },
        label: { ar: 'قانون الأسرة', fr: 'Droit de la Famille', en: 'Family Law' },
      },
      {
        value: 'Political Science - Political & Administrative Organization',
        group: { ar: 'قسم العلوم السياسية', fr: 'Département des Sciences Politiques', en: 'Political Science Department' },
        label: { ar: 'علوم سياسية — تنظيم سياسي وإداري', fr: 'Sciences Politiques — Organisation Politique et Administrative', en: 'Political Science – Political & Administrative Organization' },
      },
      {
        value: 'Local Government Management and Law',
        group: { ar: 'قسم العلوم السياسية', fr: 'Département des Sciences Politiques', en: 'Political Science Department' },
        label: { ar: 'قانون تسيير وإدارة الجماعات المحلية', fr: 'Droit de Management et Gestion des Collectivités Locales', en: 'Local Government Management and Law' },
      },
    ],
  },
  {
    id: 'fll',
    value: 'Faculty of Letters and Languages (FLL)',
    label: {
      ar: 'كلية الآداب واللغات (FLL)',
      fr: 'Faculté des Lettres et des Langues (FLL)',
      en: 'Faculty of Letters and Languages (FLL)',
    },
    specialties: [
      {
        value: 'Arabic Language & Literature - Linguistics',
        group: { ar: 'اللغة والأدب العربي', fr: 'Langue et Littérature Arabes', en: 'Arabic Language & Literature' },
        label: { ar: 'لغة وأدب عربي — دراسات لغوية ولسانيات', fr: 'Langue et Littérature Arabes — Linguistique', en: 'Arabic Language & Literature – Linguistics' },
      },
      {
        value: 'Arabic Language & Literature - Literature & Criticism',
        group: { ar: 'اللغة والأدب العربي', fr: 'Langue et Littérature Arabes', en: 'Arabic Language & Literature' },
        label: { ar: 'لغة وأدب عربي — دراسات أدبية ونقدية', fr: 'Langue et Littérature Arabes — Littérature et Critique', en: 'Arabic Language & Literature – Literature & Criticism' },
      },
      {
        value: 'Arabic Language Didactics',
        group: { ar: 'اللغة والأدب العربي', fr: 'Langue et Littérature Arabes', en: 'Arabic Language & Literature' },
        label: { ar: 'تعليمية اللغة العربية', fr: 'Didactique de la Langue Arabe', en: 'Arabic Language Didactics' },
      },
      {
        value: 'French Language - Linguistics & Literature',
        group: { ar: 'اللغة الفرنسية', fr: 'Langue Française', en: 'French Language' },
        label: { ar: 'لغة فرنسية — علوم اللغة والأدب والثقافة', fr: 'Langue Française — Sciences du Langage, Littérature et Culture', en: 'French Language – Linguistics & Literature' },
      },
      {
        value: 'French Language Didactics (FLE / FOS)',
        group: { ar: 'اللغة الفرنسية', fr: 'Langue Française', en: 'French Language' },
        label: { ar: 'تعليمية اللغة الفرنسية (FLE / FOS)', fr: 'Didactique du FLE / FOS', en: 'French Language Didactics (FLE / FOS)' },
      },
      {
        value: 'English Language - Literature, Civilization & Linguistics',
        group: { ar: 'اللغة الإنجليزية', fr: 'Langue Anglaise', en: 'English Language' },
        label: { ar: 'لغة إنجليزية — أدب وحضارة ولسانيات', fr: 'Langue Anglaise — Littérature, Civilisation et Linguistique', en: 'English Language – Literature, Civilization & Linguistics' },
      },
      {
        value: 'English Language Didactics',
        group: { ar: 'اللغة الإنجليزية', fr: 'Langue Anglaise', en: 'English Language' },
        label: { ar: 'تعليمية اللغة الإنجليزية', fr: 'Didactique de la Langue Anglaise', en: 'English Language Didactics' },
      },
      {
        value: 'Performing Arts & Dramaturgy',
        group: { ar: 'الفنون والترجمة', fr: 'Arts & Traduction', en: 'Arts & Translation' },
        label: { ar: 'فنون العرض ودراماتوجيا العرض المسرحي', fr: 'Arts Dramatiques et Dramaturgie', en: 'Performing Arts & Dramaturgy' },
      },
      {
        value: 'Translation (Arabic / French / English)',
        group: { ar: 'الفنون والترجمة', fr: 'Arts & Traduction', en: 'Arts & Translation' },
        label: { ar: 'ترجمة كتابية وشفوية (عربي / فرنسي / إنجليزي)', fr: 'Traduction (Arabe / Français / Anglais)', en: 'Translation (Arabic / French / English)' },
      },
    ],
  },
  {
    id: 'fshs',
    value: 'Faculty of Human and Social Sciences (FSHS)',
    label: {
      ar: 'كلية العلوم الإنسانية والاجتماعية (FSHS)',
      fr: 'Faculté des Sciences Humaines et Sociales (FSHS)',
      en: 'Faculty of Human and Social Sciences (FSHS)',
    },
    specialties: [
      {
        value: 'Common Track - Humanities',
        group: { ar: 'الجذوع المشتركة', fr: 'Troncs communs', en: 'Common Tracks' },
        label: { ar: 'جذع مشترك علوم إنسانية', fr: 'Tronc commun Sciences Humaines', en: 'Common Track – Humanities' },
      },
      {
        value: 'Common Track - Social Sciences',
        group: { ar: 'الجذوع المشتركة', fr: 'Troncs communs', en: 'Common Tracks' },
        label: { ar: 'جذع مشترك علوم اجتماعية', fr: 'Tronc commun Sciences Sociales', en: 'Common Track – Social Sciences' },
      },
      {
        value: 'History',
        group: { ar: 'العلوم الإنسانية', fr: 'Sciences Humaines', en: 'Humanities' },
        label: { ar: 'التاريخ', fr: 'Histoire', en: 'History' },
      },
      {
        value: 'Archaeology',
        group: { ar: 'العلوم الإنسانية', fr: 'Sciences Humaines', en: 'Humanities' },
        label: { ar: 'علم الآثار', fr: 'Archéologie', en: 'Archaeology' },
      },
      {
        value: 'Philosophy',
        group: { ar: 'العلوم الإنسانية', fr: 'Sciences Humaines', en: 'Humanities' },
        label: { ar: 'الفلسفة', fr: 'Philosophie', en: 'Philosophy' },
      },
      {
        value: 'Sociology (Communication, Education & Work)',
        group: { ar: 'العلوم الاجتماعية وعلم النفس', fr: 'Sociologie & Psychologie', en: 'Sociology & Psychology' },
        label: { ar: 'علم الاجتماع (اتصال، تربية، تنظيم وعمل)', fr: 'Sociologie (Communication, Éducation, Organisation et Travail)', en: 'Sociology (Communication, Education & Work)' },
      },
      {
        value: 'Clinical Psychology',
        group: { ar: 'العلوم الاجتماعية وعلم النفس', fr: 'Sociologie & Psychologie', en: 'Sociology & Psychology' },
        label: { ar: 'علم النفس العيادي', fr: 'Psychologie Clinique', en: 'Clinical Psychology' },
      },
      {
        value: 'Work, Organization & HR Psychology',
        group: { ar: 'العلوم الاجتماعية وعلم النفس', fr: 'Sociologie & Psychologie', en: 'Sociology & Psychology' },
        label: { ar: 'علم نفس العمل والتنظيم وتسيير الموارد', fr: 'Psychologie du Travail, des Organisations et GRH', en: 'Work, Organization & HR Psychology' },
      },
      {
        value: 'School and Educational Psychology',
        group: { ar: 'العلوم الاجتماعية وعلم النفس', fr: 'Sociologie & Psychologie', en: 'Sociology & Psychology' },
        label: { ar: 'علم النفس المدرسي والتربوي', fr: 'Psychologie Scolaire et de l’Éducation', en: 'School and Educational Psychology' },
      },
    ],
  },
  {
    id: 'staps',
    value: 'Sports Science & Physical Activities (STAPS)',
    label: {
      ar: 'ميدان علوم وتقنيات النشاطات البدنية والرياضية (STAPS)',
      fr: 'Sciences et Techniques des Activités Physiques et Sportives (STAPS)',
      en: 'Sports Science & Physical Activities (STAPS)',
    },
    specialties: [
      {
        value: 'Educational Physical & Sports Activity',
        label: {
          ar: 'نشاط بدني رياضي تربوي / ترويحي',
          fr: 'Activité Physique et Sportive Éducative et Récréative',
          en: 'Educational & Recreational Physical Activity',
        },
      },
      {
        value: 'Adapted Physical Activity & Health',
        label: {
          ar: 'نشاط بدني رياضي مكيف وصحة / تنافسي',
          fr: 'Activité Physique Adaptée (Santé / Compétitive)',
          en: 'Adapted Physical Activity (Health / Competitive)',
        },
      },
      {
        value: 'Elite Sports Coaching & Preparation',
        label: {
          ar: 'تدريب رياضي نخبوي وتحضير بدني ونفسي',
          fr: 'Entraînement Sportif d’Élite et Préparation Physique/Mentale',
          en: 'Elite Sports Coaching & Physical/Mental Preparation',
        },
      },
    ],
  },
];

const SEPARATOR = ' — ';

export function serializeFacultySpeciality(
  faculty: MascaraFaculty,
  specialityValue: string,
  customSpeciality: string
): string {
  const resolvedSpec =
    specialityValue === OTHER_OPTION_VALUE ? customSpeciality.trim() : specialityValue;
  return resolvedSpec ? `${faculty.value}${SEPARATOR}${resolvedSpec}` : faculty.value;
}

export function formatFacultySpeciality(raw: string, lang: SupportedLanguage): string {
  const trimmed = raw.trim();
  if (!trimmed) return '—';

  const sepIdx = trimmed.indexOf(SEPARATOR);
  if (sepIdx === -1) {
    const matchedFaculty = MASCARA_FACULTIES.find(
      (f) => f.value.toLowerCase() === trimmed.toLowerCase()
    );
    return matchedFaculty ? matchedFaculty.label[lang] : trimmed;
  }

  const facultyRaw = trimmed.slice(0, sepIdx).trim();
  const specRaw = trimmed.slice(sepIdx + SEPARATOR.length).trim();

  const matchedFaculty = MASCARA_FACULTIES.find(
    (f) => f.value.toLowerCase() === facultyRaw.toLowerCase()
  );
  if (!matchedFaculty) return trimmed;

  const matchedSpec = matchedFaculty.specialties.find(
    (s) => s.value.toLowerCase() === specRaw.toLowerCase()
  );

  const facultyLabel = matchedFaculty.label[lang];
  const specLabel = matchedSpec ? matchedSpec.label[lang] : specRaw;
  return `${facultyLabel}${SEPARATOR}${specLabel}`;
}

export function getFacultySpecialitySearchText(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  const sepIdx = trimmed.indexOf(SEPARATOR);
  if (sepIdx === -1) return trimmed;

  const facultyRaw = trimmed.slice(0, sepIdx).trim();
  const specRaw = trimmed.slice(sepIdx + SEPARATOR.length).trim();

  const matchedFaculty = MASCARA_FACULTIES.find(
    (f) => f.value.toLowerCase() === facultyRaw.toLowerCase()
  );
  if (!matchedFaculty) return trimmed;

  const matchedSpec = matchedFaculty.specialties.find(
    (s) => s.value.toLowerCase() === specRaw.toLowerCase()
  );

  const parts = [
    trimmed,
    matchedFaculty.label.ar,
    matchedFaculty.label.fr,
    matchedFaculty.label.en,
  ];
  if (matchedSpec) {
    parts.push(matchedSpec.label.ar, matchedSpec.label.fr, matchedSpec.label.en);
  }
  return parts.join(' ');
}
