/**
 * Economics & Knowledge Club (EKC) — Google Sheets Backend
 * Manages:
 *  1. Club Membership Registrations (first tab / TARGET_SHEET_NAME)
 *  2. Upcoming Events ("Events" tab — auto-created & seeded with the 8 initial events)
 *  3. Per-Event Inscriptions ("EventRegistrations" tab — auto-created on first use)
 *
 * Setup / Update steps:
 * 1. Open your club's Google Sheet -> Extensions -> Apps Script.
 * 2. Paste this entire file into Code.gs (replacing previous code).
 * 3. Change LEADER_PASSCODE below to your own private secret passcode.
 * 4. (Optional) Run `setupEventSheets` once in Apps Script to create & seed the "Events"
 *    and "EventRegistrations" tabs right away (they also auto-create on first request).
 * 5. Click Deploy -> Manage deployments -> Edit (pencil) -> Version: "New version" -> Deploy:
 *      - Execute as: Me
 *      - Who has access: Anyone
 */

// IMPORTANT: Keep your real secret passcode ONLY inside Google Apps Script, never in public GitHub code.
const LEADER_PASSCODE = 'EKC-MASCARA-2026';

// Optional: set a specific membership registration tab name, or leave '' to use the first tab.
const TARGET_SHEET_NAME = '';

// Dedicated sheet tabs for Events & Event Registrations (created automatically on first access).
const EVENTS_SHEET_NAME = 'Events';
const EVENT_REGISTRATIONS_SHEET_NAME = 'EventRegistrations';

const DEFAULT_STATUS = 'Awaiting Approval';
const VALID_STATUSES = ['Awaiting Approval', 'Accepted', 'Refused'];
const VALID_EVENT_ICONS = [
  'briefcase',
  'rocket',
  'film',
  'camera',
  'laptop',
  'megaphone',
  'building',
  'presentation',
];

const DEFAULT_LOCATION = {
  ar: 'كلية العلوم الاقتصادية والتجارية وعلوم التسيير – جامعة معسكر',
  fr: 'Faculté des Sciences Économiques, Université de Mascara',
  en: 'Faculty of Economic Sciences, University of Mascara',
};

// Canonical column headers matching the club's membership form + Status tracking
const FORM_HEADERS = [
  'Timestamp',
  'Status',
  'Full Name',
  'Gender',
  'Date of birth',
  'Phone Number',
  'Email',
  'Faculty + Speciality',
  'University year level',
  'What are you good in ( your skills / talents ) :',
  'Do you have a project idea ? (if yes describe it if not just say none) :',
  'Have you previously joined a student club or association?',
  'If yes , tell us your experience',
  'Are you interested in helping organize events and activities?',
  'Which role would you prefer?',
  'Do you have any thoughts, ideas or questions ? Be free to discuss :',
  'Submission Language',
];

// Canonical column headers for the Events tab
const EVENTS_HEADERS = [
  'ID',
  'Order',
  'Icon',
  'Featured',
  'Access Type',
  'Keep Title Untranslated',
  'Event Status',
  'Event Date',
  'Max Places',
  'Location (AR)',
  'Location (FR)',
  'Location (EN)',
  'Date (AR)',
  'Date (FR)',
  'Date (EN)',
  'Title (AR)',
  'Title (FR)',
  'Title (EN)',
  'Description (AR)',
  'Description (FR)',
  'Description (EN)',
  'Updated At',
];

// Canonical column headers for per-event inscriptions
const EVENT_REG_HEADERS = [
  'Timestamp',
  'Event ID',
  'Event Title',
  'Status',
  'Full Name',
  'Email',
  'Phone Number',
  'Faculty + Speciality',
  'University Year Level',
  'Notes',
  'Submission Language',
];

// Seed rows matching the 8 initial club events in src/data/events.ts
const DEFAULT_EVENTS_SEED = [
  {
    id: 'employment-fair',
    icon: 'briefcase',
    featured: true,
    accessType: 'open',
    status: 'upcoming',
    eventDate: '',
    maxPlaces: null,
    location: DEFAULT_LOCATION,
    keepTitleUntranslated: false,
    date: { ar: 'قريبًا', fr: 'Bientôt', en: 'Coming soon' },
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
    maxPlaces: null,
    location: DEFAULT_LOCATION,
    keepTitleUntranslated: true,
    date: { ar: 'قريبًا', fr: 'Bientôt', en: 'Coming soon' },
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
    maxPlaces: 30,
    location: DEFAULT_LOCATION,
    keepTitleUntranslated: false,
    date: { ar: 'قريبًا', fr: 'Bientôt', en: 'Coming soon' },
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
    maxPlaces: 30,
    location: DEFAULT_LOCATION,
    keepTitleUntranslated: false,
    date: { ar: 'قريبًا', fr: 'Bientôt', en: 'Coming soon' },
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
    maxPlaces: 35,
    location: DEFAULT_LOCATION,
    keepTitleUntranslated: false,
    date: { ar: 'قريبًا', fr: 'Bientôt', en: 'Coming soon' },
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
    maxPlaces: 35,
    location: DEFAULT_LOCATION,
    keepTitleUntranslated: false,
    date: { ar: 'قريبًا', fr: 'Bientôt', en: 'Coming soon' },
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
    maxPlaces: 25,
    location: DEFAULT_LOCATION,
    keepTitleUntranslated: false,
    date: { ar: 'قريبًا', fr: 'Bientôt', en: 'Coming soon' },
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
    maxPlaces: null,
    location: DEFAULT_LOCATION,
    keepTitleUntranslated: false,
    date: { ar: 'قريبًا', fr: 'Bientôt', en: 'Coming soon' },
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

function getTargetSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (TARGET_SHEET_NAME) {
    const named = ss.getSheetByName(TARGET_SHEET_NAME);
    if (named) return named;
  }
  return ss.getSheets()[0];
}

function normalizeHeaderKey_(header) {
  return String(header || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function toBoolean_(val) {
  if (val === true) return true;
  if (val === false || val === null || val === undefined) return false;
  var normalized = String(val).trim().toLowerCase();
  return normalized === 'true' || normalized === '1' || normalized === 'yes';
}

function normalizeEventIcon_(raw) {
  var val = String(raw || '').trim().toLowerCase();
  return VALID_EVENT_ICONS.indexOf(val) !== -1 ? val : 'presentation';
}

function normalizeAccessType_(raw) {
  var val = String(raw || '').trim().toLowerCase();
  return val === 'open' ? 'open' : 'registration';
}

function normalizeEventStatus_(raw) {
  var val = String(raw || '').trim().toLowerCase();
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

function normalizeIsoDate_(raw) {
  if (!raw) return '';
  if (raw instanceof Date) {
    return Utilities.formatDate(raw, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  var str = String(raw).trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(str) ? str : '';
}

function normalizeMaxPlaces_(raw, accessType) {
  if (accessType !== 'registration') return '';
  if (raw === '' || raw === null || raw === undefined) return '';
  var parsed = parseInt(String(raw), 10);
  return !isNaN(parsed) && parsed > 0 ? parsed : '';
}

function styleSheetHeader_(sheet, colCount) {
  sheet.setFrozenRows(1);
  var headerRange = sheet.getRange(1, 1, 1, colCount);
  headerRange.setBackground('#0C3165');
  headerRange.setFontColor('#FFFFFF');
  headerRange.setFontWeight('bold');
}

function ensureEventsColumns_(sheet) {
  var lastCol = sheet.getLastColumn();
  if (lastCol === 0) {
    sheet.getRange(1, 1, 1, EVENTS_HEADERS.length).setValues([EVENTS_HEADERS]);
    styleSheetHeader_(sheet, EVENTS_HEADERS.length);
    return EVENTS_HEADERS.slice();
  }

  var existing = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
    return String(h || '').trim();
  });

  var normalizedExisting = existing.map(normalizeHeaderKey_);
  var appended = false;
  for (var i = 0; i < EVENTS_HEADERS.length; i++) {
    var colName = EVENTS_HEADERS[i];
    if (normalizedExisting.indexOf(normalizeHeaderKey_(colName)) === -1) {
      var nextCol = existing.length + 1;
      sheet.getRange(1, nextCol).setValue(colName);
      existing.push(colName);
      normalizedExisting.push(normalizeHeaderKey_(colName));
      appended = true;
    }
  }
  if (appended) {
    styleSheetHeader_(sheet, existing.length);
  }
  return existing;
}

function eventToHeaderMap_(ev, orderNum) {
  var titleAr = String((ev.title && ev.title.ar) || '').trim();
  var keepUntranslated = Boolean(ev.keepTitleUntranslated);
  var titleFr = keepUntranslated
    ? titleAr
    : String((ev.title && ev.title.fr) || '').trim() || titleAr;
  var titleEn = keepUntranslated
    ? titleAr
    : String((ev.title && ev.title.en) || '').trim() || titleAr;

  var descAr = String((ev.description && ev.description.ar) || '').trim();
  var descFr = String((ev.description && ev.description.fr) || '').trim() || descAr;
  var descEn = String((ev.description && ev.description.en) || '').trim() || descAr;

  var locAr = String((ev.location && ev.location.ar) || '').trim() || DEFAULT_LOCATION.ar;
  var locFr = String((ev.location && ev.location.fr) || '').trim() || DEFAULT_LOCATION.fr;
  var locEn = String((ev.location && ev.location.en) || '').trim() || DEFAULT_LOCATION.en;

  var eventDate = normalizeIsoDate_(ev.eventDate);
  var accessType = normalizeAccessType_(ev.accessType);
  var status = normalizeEventStatus_(ev.status);

  var map = {};
  map['id'] = String(ev.id || 'evt-' + Date.now()).trim();
  map['order'] = orderNum;
  map['icon'] = normalizeEventIcon_(ev.icon);
  map['featured'] = Boolean(ev.featured);
  map['access type'] = accessType;
  map['keep title untranslated'] = keepUntranslated;
  map['event status'] = status;
  map['event date'] = eventDate;
  map['max places'] = normalizeMaxPlaces_(ev.maxPlaces, accessType);
  map['location (ar)'] = locAr;
  map['location (fr)'] = locFr;
  map['location (en)'] = locEn;
  map['date (ar)'] = String((ev.date && ev.date.ar) || '').trim() || 'قريبًا';
  map['date (fr)'] = String((ev.date && ev.date.fr) || '').trim() || 'Bientôt';
  map['date (en)'] = String((ev.date && ev.date.en) || '').trim() || 'Coming soon';
  map['title (ar)'] = titleAr;
  map['title (fr)'] = titleFr;
  map['title (en)'] = titleEn;
  map['description (ar)'] = descAr;
  map['description (fr)'] = descFr;
  map['description (en)'] = descEn;
  map['updated at'] = new Date().toISOString();
  return map;
}

function buildRowFromMap_(headers, valueMap) {
  return headers.map(function (h) {
    var k = normalizeHeaderKey_(h);
    return k in valueMap ? valueMap[k] : '';
  });
}

function ensureEventsSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(EVENTS_SHEET_NAME);
  var created = false;

  if (!sheet) {
    sheet = ss.insertSheet(EVENTS_SHEET_NAME);
    created = true;
  }

  var headers;
  if (created || sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, EVENTS_HEADERS.length).setValues([EVENTS_HEADERS]);
    styleSheetHeader_(sheet, EVENTS_HEADERS.length);
    headers = EVENTS_HEADERS.slice();
  } else {
    headers = ensureEventsColumns_(sheet);
  }

  if (sheet.getLastRow() <= 1) {
    var seedRows = DEFAULT_EVENTS_SEED.map(function (ev, idx) {
      return buildRowFromMap_(headers, eventToHeaderMap_(ev, idx + 1));
    });
    sheet.getRange(2, 1, seedRows.length, headers.length).setValues(seedRows);
  }

  return { sheet: sheet, headers: headers };
}

function ensureEventRegistrationsSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(EVENT_REGISTRATIONS_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(EVENT_REGISTRATIONS_SHEET_NAME);
  }
  if (sheet.getLastRow() === 0 || sheet.getLastColumn() === 0) {
    sheet.getRange(1, 1, 1, EVENT_REG_HEADERS.length).setValues([EVENT_REG_HEADERS]);
    styleSheetHeader_(sheet, EVENT_REG_HEADERS.length);
  }
  return sheet;
}

/**
 * Convenience entry point: run manually in Apps Script to immediately initialize both tabs.
 */
function setupEventSheets() {
  var eventsInfo = ensureEventsSheet_();
  var regSheet = ensureEventRegistrationsSheet_();
  return (
    'Ready — Events: ' +
    Math.max(0, eventsInfo.sheet.getLastRow() - 1) +
    ', EventRegistrations: ' +
    Math.max(0, regSheet.getLastRow() - 1)
  );
}

// Backwards-compatible alias
function setupEventsSheet() {
  return setupEventSheets();
}

function getEventRegistrationCountsMap_() {
  var counts = {};
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(EVENT_REGISTRATIONS_SHEET_NAME);
  if (!sheet || sheet.getLastRow() <= 1) return counts;

  var lastRow = sheet.getLastRow();
  var lastCol = Math.max(sheet.getLastColumn(), EVENT_REG_HEADERS.length);
  var values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = values[0].map(normalizeHeaderKey_);
  var eventIdIdx = headers.indexOf('event id');
  var statusIdx = headers.indexOf('status');
  if (eventIdIdx === -1) return counts;

  for (var r = 1; r < values.length; r++) {
    var evId = String(values[r][eventIdIdx] || '').trim();
    if (!evId) continue;
    if (!counts[evId]) {
      counts[evId] = { total: 0, accepted: 0 };
    }
    counts[evId].total += 1;
    var st = normalizeStatus_(statusIdx !== -1 ? values[r][statusIdx] : '');
    if (st === 'Accepted') {
      counts[evId].accepted += 1;
    }
  }
  return counts;
}

function readEventsList_() {
  var info = ensureEventsSheet_();
  var sheet = info.sheet;
  var lastRow = sheet.getLastRow();
  var lastCol = Math.max(sheet.getLastColumn(), info.headers.length);
  if (lastRow <= 1) return [];

  var countsByEvent = getEventRegistrationCountsMap_();
  var values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = values[0].map(normalizeHeaderKey_);

  function cell(row, headerName) {
    var idx = headers.indexOf(headerName);
    return idx !== -1 ? row[idx] : '';
  }

  var items = [];
  for (var r = 1; r < values.length; r++) {
    var row = values[r];
    var isEmpty = row.every(function (v) {
      return v === '' || v === null || v === undefined;
    });
    if (isEmpty) continue;

    var id = String(cell(row, 'id') || '').trim();
    var titleAr = String(cell(row, 'title (ar)') || '').trim();
    if (!id || !titleAr) continue;

    var keepUntranslated = toBoolean_(cell(row, 'keep title untranslated'));
    var titleFr = keepUntranslated
      ? titleAr
      : String(cell(row, 'title (fr)') || '').trim() || titleAr;
    var titleEn = keepUntranslated
      ? titleAr
      : String(cell(row, 'title (en)') || '').trim() || titleAr;

    var descAr = String(cell(row, 'description (ar)') || '').trim();
    var descFr = String(cell(row, 'description (fr)') || '').trim() || descAr;
    var descEn = String(cell(row, 'description (en)') || '').trim() || descAr;

    var locAr = String(cell(row, 'location (ar)') || '').trim() || DEFAULT_LOCATION.ar;
    var locFr = String(cell(row, 'location (fr)') || '').trim() || DEFAULT_LOCATION.fr;
    var locEn = String(cell(row, 'location (en)') || '').trim() || DEFAULT_LOCATION.en;

    var accessType = normalizeAccessType_(cell(row, 'access type'));
    var rawMax = cell(row, 'max places');
    var parsedMax = parseInt(String(rawMax || ''), 10);
    var maxPlaces =
      accessType === 'registration' && !isNaN(parsedMax) && parsedMax > 0 ? parsedMax : null;

    var orderNum = parseInt(String(cell(row, 'order') || r), 10);
    var regCounts = countsByEvent[id] || { total: 0, accepted: 0 };

    items.push({
      order: isNaN(orderNum) ? r : orderNum,
      event: {
        id: id,
        icon: normalizeEventIcon_(cell(row, 'icon')),
        featured: toBoolean_(cell(row, 'featured')),
        accessType: accessType,
        status: normalizeEventStatus_(cell(row, 'event status')),
        eventDate: normalizeIsoDate_(cell(row, 'event date')),
        maxPlaces: maxPlaces,
        registeredCount: regCounts.total,
        acceptedCount: regCounts.accepted,
        location: {
          ar: locAr,
          fr: locFr,
          en: locEn,
        },
        keepTitleUntranslated: keepUntranslated,
        date: {
          ar: String(cell(row, 'date (ar)') || '').trim() || 'قريبًا',
          fr: String(cell(row, 'date (fr)') || '').trim() || 'Bientôt',
          en: String(cell(row, 'date (en)') || '').trim() || 'Coming soon',
        },
        title: {
          ar: titleAr,
          fr: titleFr,
          en: titleEn,
        },
        description: {
          ar: descAr,
          fr: descFr,
          en: descEn,
        },
      },
    });
  }

  items.sort(function (a, b) {
    return a.order - b.order;
  });

  return items.map(function (entry) {
    return entry.event;
  });
}

function saveEventRecord_(rawEvent) {
  var info = ensureEventsSheet_();
  var sheet = info.sheet;
  var headers = info.headers;

  var titleAr = String((rawEvent && rawEvent.title && rawEvent.title.ar) || '').trim();
  if (!titleAr) {
    throw new Error('MISSING_ARABIC_TITLE');
  }

  var id = String((rawEvent && rawEvent.id) || '').trim();
  if (!id) {
    id = 'evt-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
  }

  var lastRow = sheet.getLastRow();
  var existingRowIndex = -1;
  var existingOrder = Math.max(1, lastRow);

  if (lastRow > 1) {
    var idCol = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
    for (var i = 0; i < idCol.length; i++) {
      if (String(idCol[i][0] || '').trim() === id) {
        existingRowIndex = i + 2;
        var parsedOrder = parseInt(String(idCol[i][1] || i + 1), 10);
        existingOrder = isNaN(parsedOrder) ? i + 1 : parsedOrder;
        break;
      }
    }
  }

  var eventPayload = {
    id: id,
    icon: rawEvent.icon,
    featured: Boolean(rawEvent.featured),
    accessType: rawEvent.accessType,
    status: rawEvent.status,
    eventDate: rawEvent.eventDate,
    maxPlaces: rawEvent.maxPlaces,
    location: rawEvent.location || {},
    keepTitleUntranslated: Boolean(rawEvent.keepTitleUntranslated),
    date: rawEvent.date || {},
    title: rawEvent.title || {},
    description: rawEvent.description || {},
  };

  var rowValues = buildRowFromMap_(headers, eventToHeaderMap_(eventPayload, existingOrder));

  if (existingRowIndex !== -1) {
    sheet.getRange(existingRowIndex, 1, 1, headers.length).setValues([rowValues]);
  } else {
    sheet.appendRow(rowValues);
  }

  return readEventsList_();
}

function deleteEventRecord_(eventId) {
  var cleanId = String(eventId || '').trim();
  if (!cleanId) {
    throw new Error('MISSING_EVENT_ID');
  }

  var info = ensureEventsSheet_();
  var sheet = info.sheet;
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    throw new Error('EVENT_NOT_FOUND');
  }

  var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  var targetRow = -1;
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0] || '').trim() === cleanId) {
      targetRow = i + 2;
      break;
    }
  }

  if (targetRow === -1) {
    throw new Error('EVENT_NOT_FOUND');
  }

  sheet.deleteRow(targetRow);

  var nextLastRow = sheet.getLastRow();
  if (nextLastRow > 1) {
    var orderValues = [];
    for (var r = 2; r <= nextLastRow; r++) {
      orderValues.push([r - 1]);
    }
    sheet.getRange(2, 2, orderValues.length, 1).setValues(orderValues);
  }

  return readEventsList_();
}

function readEventRegistrations_(filterEventId) {
  var sheet = ensureEventRegistrationsSheet_();
  var lastRow = sheet.getLastRow();
  var lastCol = Math.max(sheet.getLastColumn(), EVENT_REG_HEADERS.length);
  if (lastRow <= 1) return [];

  var values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = values[0].map(normalizeHeaderKey_);

  function cell(row, headerName) {
    var idx = headers.indexOf(headerName);
    return idx !== -1 ? row[idx] : '';
  }

  var targetEventId = String(filterEventId || '').trim();
  var records = [];

  for (var r = 1; r < values.length; r++) {
    var row = values[r];
    var isEmpty = row.every(function (v) {
      return v === '' || v === null || v === undefined;
    });
    if (isEmpty) continue;

    var evId = String(cell(row, 'event id') || '').trim();
    if (targetEventId && evId !== targetEventId) continue;

    var rawTs = cell(row, 'timestamp');
    var tsIso = rawTs instanceof Date ? rawTs.toISOString() : String(rawTs || '');

    records.push({
      id: 'evreg-' + (r + 1),
      rowNumber: r + 1,
      timestamp: tsIso,
      eventId: evId,
      eventTitle: String(cell(row, 'event title') || ''),
      status: normalizeStatus_(cell(row, 'status')),
      fullName: String(cell(row, 'full name') || ''),
      email: String(cell(row, 'email') || ''),
      phoneNumber: String(cell(row, 'phone number') || ''),
      facultySpeciality: String(cell(row, 'faculty + speciality') || ''),
      yearLevel: String(cell(row, 'university year level') || ''),
      notes: String(cell(row, 'notes') || ''),
      language: String(cell(row, 'submission language') || ''),
    });
  }

  records.reverse();
  return records;
}

function appendEventRegistration_(body) {
  var eventId = String(body.eventId || '').trim();
  var fullName = String(body.fullName || '').trim();
  var email = String(body.email || '').trim();
  if (!eventId || !fullName || !email) {
    throw new Error('MISSING_REQUIRED_FIELDS');
  }

  var events = readEventsList_();
  var matchedEvent = null;
  for (var i = 0; i < events.length; i++) {
    if (events[i].id === eventId) {
      matchedEvent = events[i];
      break;
    }
  }
  if (matchedEvent && matchedEvent.status !== 'open_for_registration') {
    throw new Error('EVENT_NOT_OPEN');
  }
  if (
    matchedEvent &&
    matchedEvent.accessType === 'registration' &&
    matchedEvent.maxPlaces &&
    matchedEvent.acceptedCount >= matchedEvent.maxPlaces
  ) {
    throw new Error('EVENT_FULL');
  }

  var sheet = ensureEventRegistrationsSheet_();
  var yearLevelValue =
    body.yearLevel === 'Other' && body.yearLevelOther
      ? 'Other: ' + String(body.yearLevelOther).trim()
      : String(body.yearLevel || '').trim();

  var resolvedTitle =
    String(body.eventTitle || '').trim() ||
    (matchedEvent ? matchedEvent.title.ar : eventId);

  sheet.appendRow([
    new Date(),
    eventId,
    resolvedTitle,
    DEFAULT_STATUS,
    fullName,
    email,
    String(body.phoneNumber || '').trim(),
    String(body.facultySpeciality || '').trim(),
    yearLevelValue,
    String(body.notes || '').trim(),
    String(body.language || 'ar').trim(),
  ]);

  return readEventsList_();
}

function updateEventRegistrationStatus_(rowNum, nextStatus, expectedEmail) {
  var status = normalizeStatus_(nextStatus);
  if (VALID_STATUSES.indexOf(status) === -1) {
    throw new Error('INVALID_STATUS');
  }

  var sheet = ensureEventRegistrationsSheet_();
  var lastRow = sheet.getLastRow();
  if (!rowNum || rowNum < 2 || rowNum > lastRow) {
    throw new Error('ROW_NOT_FOUND');
  }

  var headers = sheet
    .getRange(1, 1, 1, Math.max(sheet.getLastColumn(), EVENT_REG_HEADERS.length))
    .getValues()[0]
    .map(normalizeHeaderKey_);
  var statusCol = headers.indexOf('status') + 1;
  var emailCol = headers.indexOf('email') + 1;
  if (statusCol <= 0) {
    throw new Error('STATUS_COLUMN_MISSING');
  }

  if (expectedEmail && emailCol > 0) {
    var cellEmail = String(sheet.getRange(rowNum, emailCol).getValue() || '')
      .trim()
      .toLowerCase();
    if (cellEmail !== String(expectedEmail).trim().toLowerCase()) {
      throw new Error('ROW_MISMATCH');
    }
  }

  sheet.getRange(rowNum, statusCol).setValue(status);

  // Future feature (intentionally disabled for now):
  // When status === 'Accepted', send an automated acceptance email via MailApp.sendEmail(...).

  return {
    rowNumber: rowNum,
    status: status,
    events: readEventsList_(),
  };
}

function deleteEventRegistrationRecord_(rowNumber, expectedEmail, expectedEventId) {
  var sheet = getEventRegistrationsSheet_();
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow <= 1 || lastCol === 0) {
    throw new Error('ROW_NOT_FOUND');
  }

  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(normalizeHeaderKey_);
  var emailIdx = headers.indexOf('email');
  var eventIdIdx = headers.indexOf('event id');
  var cleanEmail = String(expectedEmail || '').trim().toLowerCase();
  var cleanEventId = String(expectedEventId || '').trim();

  var targetRow = 0;
  var requestedRow = parseInt(String(rowNumber || '0'), 10);
  if (requestedRow >= 2 && requestedRow <= lastRow) {
    var candidate = sheet.getRange(requestedRow, 1, 1, lastCol).getValues()[0];
    var rowEmail = emailIdx >= 0 ? String(candidate[emailIdx] || '').trim().toLowerCase() : '';
    var rowEvId = eventIdIdx >= 0 ? String(candidate[eventIdIdx] || '').trim() : '';
    var emailMatches = !cleanEmail || rowEmail === cleanEmail;
    var eventMatches = !cleanEventId || rowEvId === cleanEventId;
    if (emailMatches && eventMatches) {
      targetRow = requestedRow;
    }
  }

  // Fallback scan in case rows shifted after another delete
  if (!targetRow && cleanEmail && emailIdx >= 0) {
    var allRows = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
    for (var i = allRows.length - 1; i >= 0; i--) {
      var rEmail = String(allRows[i][emailIdx] || '').trim().toLowerCase();
      var rEvId = eventIdIdx >= 0 ? String(allRows[i][eventIdIdx] || '').trim() : '';
      if (rEmail === cleanEmail && (!cleanEventId || rEvId === cleanEventId)) {
        targetRow = i + 2;
        break;
      }
    }
  }

  if (!targetRow) {
    throw new Error('ROW_NOT_FOUND');
  }

  sheet.deleteRow(targetRow);
  return {
    deletedRow: targetRow,
    events: readEventsList_(),
  };
}

function deleteSubmissionRecord_(rowNumber, expectedEmail) {
  var sheet = getTargetSheet_();
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow <= 1 || lastCol === 0) {
    throw new Error('ROW_NOT_FOUND');
  }

  var headers = ensureHeaders_(sheet).map(normalizeHeaderKey_);
  var colCount = Math.max(lastCol, headers.length);
  var emailIdx = headers.indexOf('email');
  var cleanEmail = String(expectedEmail || '').trim().toLowerCase();

  var targetRow = 0;
  var requestedRow = parseInt(String(rowNumber || '0'), 10);
  if (requestedRow >= 2 && requestedRow <= lastRow) {
    var candidate = sheet.getRange(requestedRow, 1, 1, colCount).getValues()[0];
    var rowEmail = emailIdx >= 0 ? String(candidate[emailIdx] || '').trim().toLowerCase() : '';
    if (!cleanEmail || rowEmail === cleanEmail) {
      targetRow = requestedRow;
    }
  }

  // Fallback scan in case rows shifted after an earlier deletion
  if (!targetRow && cleanEmail && emailIdx >= 0) {
    var allRows = sheet.getRange(2, 1, lastRow - 1, colCount).getValues();
    for (var i = allRows.length - 1; i >= 0; i--) {
      var rEmail = String(allRows[i][emailIdx] || '').trim().toLowerCase();
      if (rEmail === cleanEmail) {
        targetRow = i + 2;
        break;
      }
    }
  }

  if (!targetRow) {
    throw new Error('ROW_NOT_FOUND');
  }

  sheet.deleteRow(targetRow);
  return {
    deletedRow: targetRow,
    total: Math.max(0, sheet.getLastRow() - 1),
  };
}

function ensureHeaders_(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow === 0) {
    sheet.getRange(1, 1, 1, FORM_HEADERS.length).setValues([FORM_HEADERS]);
    sheet.setFrozenRows(1);
    return FORM_HEADERS;
  }
  const lastCol = sheet.getLastColumn();
  if (lastCol === 0) {
    sheet.getRange(1, 1, 1, FORM_HEADERS.length).setValues([FORM_HEADERS]);
    sheet.setFrozenRows(1);
    return FORM_HEADERS;
  }

  var existing = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
    return String(h || '').trim();
  });

  var hasStatus = existing.some(function (h) {
    return normalizeHeaderKey_(h) === 'status';
  });
  if (!hasStatus) {
    var nextCol = existing.length + 1;
    sheet.getRange(1, nextCol).setValue('Status');
    existing.push('Status');
  }

  return existing;
}

function findStatusColumnIndex_(sheet) {
  const headers = ensureHeaders_(sheet);
  for (var i = 0; i < headers.length; i++) {
    if (normalizeHeaderKey_(headers[i]) === 'status') {
      return { colIndex: i + 1, headers: headers };
    }
  }
  const appendedCol = headers.length + 1;
  sheet.getRange(1, appendedCol).setValue('Status');
  headers.push('Status');
  return { colIndex: appendedCol, headers: headers };
}

function normalizeStatus_(raw) {
  var val = String(raw || '')
    .trim()
    .toLowerCase();
  if (val === 'accepted' || val === 'approved') return 'Accepted';
  if (val === 'refused' || val === 'rejected') return 'Refused';
  return DEFAULT_STATUS;
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

/**
 * Handles:
 *  - Public Event Inscription submissions (`action: 'submitEventRegistration'`)
 *  - Authenticated Admin Event writes (`saveEvent`, `deleteEvent`, `seedEvents`)
 *  - Authenticated Admin Event Registration status updates (`updateEventRegistrationStatus`)
 *  - Public Club Membership Form submissions (default)
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const raw = (e && e.postData && e.postData.contents) || '{}';
    const body = JSON.parse(raw);
    const action = String(body.action || '').trim();

    // Public per-event registration submission
    if (action === 'submitEventRegistration') {
      var refreshedEvents = appendEventRegistration_(body);
      return jsonResponse_({
        ok: true,
        events: refreshedEvents,
      });
    }

    // Authenticated Admin actions
    if (
      action === 'saveEvent' ||
      action === 'deleteEvent' ||
      action === 'seedEvents' ||
      action === 'updateEventRegistrationStatus' ||
      action === 'deleteEventRegistration' ||
      action === 'deleteSubmission'
    ) {
      const providedKey = String(body.key || '').trim();
      if (!providedKey || providedKey !== LEADER_PASSCODE) {
        return jsonResponse_({ ok: false, error: 'UNAUTHORIZED' });
      }

      if (action === 'seedEvents') {
        return jsonResponse_({ ok: true, events: readEventsList_() });
      }

      if (action === 'saveEvent') {
        var updatedEvents = saveEventRecord_(body.event || {});
        return jsonResponse_({ ok: true, events: updatedEvents });
      }

      if (action === 'deleteEvent') {
        var remainingEvents = deleteEventRecord_(body.eventId);
        return jsonResponse_({ ok: true, deletedId: body.eventId, events: remainingEvents });
      }

      if (action === 'updateEventRegistrationStatus') {
        var rowNum = parseInt(String(body.rowNumber || '0'), 10);
        var updated = updateEventRegistrationStatus_(rowNum, body.status, body.email);
        return jsonResponse_({
          ok: true,
          rowNumber: updated.rowNumber,
          status: updated.status,
          events: updated.events,
        });
      }

      if (action === 'deleteEventRegistration') {
        var deletedEvReg = deleteEventRegistrationRecord_(
          body.rowNumber,
          body.email,
          body.eventId
        );
        return jsonResponse_({
          ok: true,
          deletedRow: deletedEvReg.deletedRow,
          events: deletedEvReg.events,
        });
      }

      if (action === 'deleteSubmission') {
        var deletedSub = deleteSubmissionRecord_(body.rowNumber, body.email);
        return jsonResponse_({
          ok: true,
          deletedRow: deletedSub.deletedRow,
          total: deletedSub.total,
        });
      }
    }

    // Default: Custom Membership Registration Submission
    const sheet = getTargetSheet_();
    const existingHeaders = ensureHeaders_(sheet);

    const yearLevelValue =
      body.yearLevel === 'Other' && body.yearLevelOther
        ? 'Other: ' + String(body.yearLevelOther).trim()
        : String(body.yearLevel || '').trim();

    const rolesValue = Array.isArray(body.preferredRoles)
      ? body.preferredRoles.join(', ')
      : String(body.preferredRoles || '');

    const valueByNormalizedHeader = {};
    valueByNormalizedHeader['timestamp'] = new Date();
    valueByNormalizedHeader['status'] = DEFAULT_STATUS;
    valueByNormalizedHeader['full name'] = String(body.fullName || '').trim();
    valueByNormalizedHeader['gender'] = String(body.gender || '').trim();
    valueByNormalizedHeader['date of birth'] = String(body.dateOfBirth || '').trim();
    valueByNormalizedHeader['phone number'] = String(body.phoneNumber || '').trim();
    valueByNormalizedHeader['email'] = String(body.email || '').trim();
    valueByNormalizedHeader['faculty + speciality'] = String(body.facultySpeciality || '').trim();
    valueByNormalizedHeader['university year level'] = yearLevelValue;
    valueByNormalizedHeader['what are you good in ( your skills / talents ) :'] = String(
      body.skills || ''
    ).trim();
    valueByNormalizedHeader[
      'do you have a project idea ? (if yes describe it if not just say none) :'
    ] = String(body.projectIdea || '').trim();
    valueByNormalizedHeader['have you previously joined a student club or association?'] = String(
      body.previousClub || ''
    ).trim();
    valueByNormalizedHeader['if yes , tell us your experience'] = String(
      body.previousExperience || ''
    ).trim();
    valueByNormalizedHeader['are you interested in helping organize events and activities?'] =
      String(body.helpOrganize || '').trim();
    valueByNormalizedHeader['which role would you prefer?'] = rolesValue;
    valueByNormalizedHeader[
      'do you have any thoughts, ideas or questions ? be free to discuss :'
    ] = String(body.thoughts || '').trim();
    valueByNormalizedHeader['submission language'] = String(body.language || 'ar').trim();

    const row = existingHeaders.map(function (header) {
      const key = normalizeHeaderKey_(header);
      if (key === 'horodateur' || key === 'timestamp') {
        return new Date();
      }
      return key in valueByNormalizedHeader ? valueByNormalizedHeader[key] : '';
    });

    sheet.appendRow(row);

    return jsonResponse_({
      ok: true,
      total: Math.max(0, sheet.getLastRow() - 1),
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: String(err && err.message ? err.message : err),
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Handles public Events reads (?action=getEvents) AND authenticated Leader Dashboard requests.
 */
function doGet(e) {
  const params = (e && e.parameter) || {};

  // Public read-only Upcoming Events endpoint
  if (params.action === 'getEvents') {
    try {
      var events = readEventsList_();
      return jsonResponse_({
        ok: true,
        total: events.length,
        events: events,
      });
    } catch (err) {
      return jsonResponse_({
        ok: false,
        error: String(err && err.message ? err.message : err),
      });
    }
  }

  const providedKey = String(params.key || '').trim();

  if (!providedKey || providedKey !== LEADER_PASSCODE) {
    return jsonResponse_({
      ok: false,
      error: 'UNAUTHORIZED',
    });
  }

  // Authenticated read of Event Registrations (all or filtered by ?eventId=...)
  if (params.action === 'getEventRegistrations') {
    try {
      var regs = readEventRegistrations_(params.eventId || '');
      return jsonResponse_({
        ok: true,
        total: regs.length,
        registrations: regs,
      });
    } catch (err) {
      return jsonResponse_({
        ok: false,
        error: String(err && err.message ? err.message : err),
      });
    }
  }

  // Authenticated GET fallback for updating an event registration status
  if (params.action === 'updateEventRegistrationStatus') {
    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      var regRowNum = parseInt(String(params.rowNumber || '0'), 10);
      var regUpdated = updateEventRegistrationStatus_(regRowNum, params.status, params.email);
      return jsonResponse_({
        ok: true,
        rowNumber: regUpdated.rowNumber,
        status: regUpdated.status,
        events: regUpdated.events,
      });
    } catch (err) {
      return jsonResponse_({
        ok: false,
        error: String(err && err.message ? err.message : err),
      });
    } finally {
      lock.releaseLock();
    }
  }

  // Authenticated GET fallback for deleting an event registration
  if (params.action === 'deleteEventRegistration') {
    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      var delEv = deleteEventRegistrationRecord_(params.rowNumber, params.email, params.eventId);
      return jsonResponse_({
        ok: true,
        deletedRow: delEv.deletedRow,
        events: delEv.events,
      });
    } catch (err) {
      return jsonResponse_({
        ok: false,
        error: String(err && err.message ? err.message : err),
      });
    } finally {
      lock.releaseLock();
    }
  }

  // Authenticated GET fallback for deleting a club membership submission
  if (params.action === 'deleteSubmission') {
    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      var delSub = deleteSubmissionRecord_(params.rowNumber, params.email);
      return jsonResponse_({
        ok: true,
        deletedRow: delSub.deletedRow,
        total: delSub.total,
      });
    } catch (err) {
      return jsonResponse_({
        ok: false,
        error: String(err && err.message ? err.message : err),
      });
    } finally {
      lock.releaseLock();
    }
  }

  // Update membership applicant Status cell directly in the Sheet
  if (params.action === 'updateStatus') {
    const lock = LockService.getScriptLock();
    lock.waitLock(15000);

    try {
      const nextStatus = normalizeStatus_(params.status);
      if (VALID_STATUSES.indexOf(nextStatus) === -1) {
        return jsonResponse_({ ok: false, error: 'INVALID_STATUS' });
      }

      const rowNum = parseInt(String(params.rowNumber || '0'), 10);
      const sheet = getTargetSheet_();
      const lastRow = sheet.getLastRow();
      if (!rowNum || rowNum < 2 || rowNum > lastRow) {
        return jsonResponse_({ ok: false, error: 'ROW_NOT_FOUND' });
      }

      const statusInfo = findStatusColumnIndex_(sheet);
      const headers = statusInfo.headers.map(normalizeHeaderKey_);
      const rowValues = sheet.getRange(rowNum, 1, 1, headers.length).getValues()[0];

      const expectedEmail = String(params.email || '')
        .trim()
        .toLowerCase();
      const emailIdx = headers.indexOf('email');
      if (expectedEmail && emailIdx !== -1) {
        const cellEmail = String(rowValues[emailIdx] || '')
          .trim()
          .toLowerCase();
        if (cellEmail !== expectedEmail) {
          return jsonResponse_({ ok: false, error: 'ROW_MISMATCH' });
        }
      }

      sheet.getRange(rowNum, statusInfo.colIndex).setValue(nextStatus);

      return jsonResponse_({
        ok: true,
        rowNumber: rowNum,
        status: nextStatus,
      });
    } catch (err) {
      return jsonResponse_({
        ok: false,
        error: String(err && err.message ? err.message : err),
      });
    } finally {
      lock.releaseLock();
    }
  }

  try {
    const sheet = getTargetSheet_();
    const lastRow = sheet.getLastRow();
    const lastCol = sheet.getLastColumn();

    if (lastRow <= 1 || lastCol === 0) {
      return jsonResponse_({
        ok: true,
        total: 0,
        submissions: [],
      });
    }

    const ensuredHeaders = ensureHeaders_(sheet);
    const colCount = Math.max(lastCol, ensuredHeaders.length);
    const values = sheet.getRange(1, 1, lastRow, colCount).getValues();
    const headers = values[0].map(normalizeHeaderKey_);

    function pick(rowObj, candidates) {
      for (var i = 0; i < candidates.length; i++) {
        var val = rowObj[candidates[i]];
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          return val;
        }
      }
      return '';
    }

    const submissions = [];
    for (var r = 1; r < values.length; r++) {
      var rawRow = values[r];
      var isCompletelyEmpty = rawRow.every(function (cell) {
        return cell === '' || cell === null || cell === undefined;
      });
      if (isCompletelyEmpty) continue;

      var map = {};
      for (var c = 0; c < headers.length; c++) {
        map[headers[c]] = rawRow[c];
      }

      var rawTimestamp = pick(map, ['timestamp', 'horodateur']);
      var timestampIso =
        rawTimestamp instanceof Date
          ? rawTimestamp.toISOString()
          : String(rawTimestamp || '');

      var rawDob = pick(map, ['date of birth']);
      var dobFormatted =
        rawDob instanceof Date
          ? Utilities.formatDate(rawDob, Session.getScriptTimeZone(), 'yyyy-MM-dd')
          : String(rawDob || '');

      var rawRoles = String(pick(map, ['which role would you prefer?']) || '');
      var rolesArr = rawRoles
        ? rawRoles
            .split(',')
            .map(function (s) {
              return s.trim();
            })
            .filter(Boolean)
        : [];

      var rawStatus = pick(map, ['status']);

      submissions.push({
        id: 'row-' + (r + 1),
        rowNumber: r + 1,
        timestamp: timestampIso,
        status: normalizeStatus_(rawStatus),
        fullName: String(pick(map, ['full name']) || ''),
        gender: String(pick(map, ['gender']) || ''),
        dateOfBirth: dobFormatted,
        phoneNumber: String(pick(map, ['phone number']) || ''),
        email: String(pick(map, ['email']) || ''),
        facultySpeciality: String(pick(map, ['faculty + speciality']) || ''),
        yearLevel: String(pick(map, ['university year level']) || ''),
        skills: String(
          pick(map, ['what are you good in ( your skills / talents ) :']) || ''
        ),
        projectIdea: String(
          pick(map, [
            'do you have a project idea ? (if yes describe it if not just say none) :',
          ]) || ''
        ),
        previousClub: String(
          pick(map, ['have you previously joined a student club or association?']) || ''
        ),
        previousExperience: String(
          pick(map, ['if yes , tell us your experience']) || ''
        ),
        helpOrganize: String(
          pick(map, ['are you interested in helping organize events and activities?']) || ''
        ),
        preferredRoles: rolesArr,
        thoughts: String(
          pick(map, ['do you have any thoughts, ideas or questions ? be free to discuss :']) || ''
        ),
        language: String(pick(map, ['submission language']) || ''),
      });
    }

    submissions.reverse();

    return jsonResponse_({
      ok: true,
      total: submissions.length,
      submissions: submissions,
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: String(err && err.message ? err.message : err),
    });
  }
}
