/**
 * Economics & Knowledge Club (EKC) — Google Sheets Backend (Registrations + Upcoming Events)
 *
 * Setup / Update steps:
 * 1. Open your Google Sheet (the Sheet linked to your club form).
 * 2. Click Extensions -> Apps Script.
 * 3. Paste this entire file into Code.gs (replacing any previous code).
 * 4. Change LEADER_PASSCODE below to your own private secret passcode for the club leader.
 * 5. (Optional) Select `setupEventsSheet` in the top dropdown and click Run to immediately
 *    create & populate the "Events" tab with the 8 existing club events (it also auto-creates
 *    automatically on the first website request).
 * 6. Click Deploy -> Manage deployments -> Edit (pencil icon) -> Version: "New version" -> Deploy:
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 7. Authorize the script if prompted. Keep the same /exec URL in src/config.ts.
 */

// IMPORTANT: Keep your real secret passcode ONLY inside Google Apps Script, never in public GitHub code.
const LEADER_PASSCODE = 'EKC-MASCARA-2026';

// Optional: set a specific registration tab name, or leave empty ('') to use the first tab.
const TARGET_SHEET_NAME = '';

// Dedicated sheet tab for Upcoming Events (created & seeded automatically on first access).
const EVENTS_SHEET_NAME = 'Events';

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

// Canonical column headers matching the club's Google Form structure + Status tracking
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

// Seed rows matching the 8 initial club events in src/data/events.ts
const DEFAULT_EVENTS_SEED = [
  {
    id: 'employment-fair',
    icon: 'briefcase',
    featured: true,
    accessType: 'open',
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

function eventToRow_(ev, orderNum) {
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

  var dateAr = String((ev.date && ev.date.ar) || '').trim() || 'قريبًا';
  var dateFr = String((ev.date && ev.date.fr) || '').trim() || 'Bientôt';
  var dateEn = String((ev.date && ev.date.en) || '').trim() || 'Coming soon';

  return [
    String(ev.id || 'evt-' + Date.now()).trim(),
    orderNum,
    normalizeEventIcon_(ev.icon),
    Boolean(ev.featured),
    normalizeAccessType_(ev.accessType),
    keepUntranslated,
    dateAr,
    dateFr,
    dateEn,
    titleAr,
    titleFr,
    titleEn,
    descAr,
    descFr,
    descEn,
    new Date().toISOString(),
  ];
}

/**
 * Ensures the "Events" tab exists, has styled headers, and is seeded with the 8 initial club events
 * if empty. Safe to run directly from the Apps Script editor (`setupEventsSheet`).
 */
function ensureEventsSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(EVENTS_SHEET_NAME);
  var created = false;

  if (!sheet) {
    sheet = ss.insertSheet(EVENTS_SHEET_NAME);
    created = true;
  }

  if (created || sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, EVENTS_HEADERS.length).setValues([EVENTS_HEADERS]);
    sheet.setFrozenRows(1);
    var headerRange = sheet.getRange(1, 1, 1, EVENTS_HEADERS.length);
    headerRange.setBackground('#0C3165');
    headerRange.setFontColor('#FFFFFF');
    headerRange.setFontWeight('bold');
  }

  if (sheet.getLastRow() <= 1) {
    var seedRows = DEFAULT_EVENTS_SEED.map(function (ev, idx) {
      return eventToRow_(ev, idx + 1);
    });
    sheet.getRange(2, 1, seedRows.length, EVENTS_HEADERS.length).setValues(seedRows);
  }

  return sheet;
}

/**
 * Convenience entry point: run manually inside Apps Script to immediately create & seed the Events tab.
 */
function setupEventsSheet() {
  var sheet = ensureEventsSheet_();
  return 'Events tab ready with ' + Math.max(0, sheet.getLastRow() - 1) + ' events.';
}

function readEventsList_() {
  var sheet = ensureEventsSheet_();
  var lastRow = sheet.getLastRow();
  var lastCol = Math.max(sheet.getLastColumn(), EVENTS_HEADERS.length);
  if (lastRow <= 1) return [];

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

    var orderNum = parseInt(String(cell(row, 'order') || r), 10);

    items.push({
      order: isNaN(orderNum) ? r : orderNum,
      event: {
        id: id,
        icon: normalizeEventIcon_(cell(row, 'icon')),
        featured: toBoolean_(cell(row, 'featured')),
        accessType: normalizeAccessType_(cell(row, 'access type')),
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
  var sheet = ensureEventsSheet_();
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
    keepTitleUntranslated: Boolean(rawEvent.keepTitleUntranslated),
    date: rawEvent.date || {},
    title: rawEvent.title || {},
    description: rawEvent.description || {},
  };

  var rowValues = eventToRow_(eventPayload, existingOrder);

  if (existingRowIndex !== -1) {
    sheet.getRange(existingRowIndex, 1, 1, EVENTS_HEADERS.length).setValues([rowValues]);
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

  var sheet = ensureEventsSheet_();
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

  // Re-sequence Order column cleanly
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

  // Automatically append Status column if migrating an existing Google Form sheet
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
 * Handles registration form submissions AND authenticated Leader Dashboard Event writes.
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const raw = (e && e.postData && e.postData.contents) || '{}';
    const body = JSON.parse(raw);
    const action = String(body.action || '').trim();

    // Authenticated Admin Events actions
    if (action === 'saveEvent' || action === 'deleteEvent' || action === 'seedEvents') {
      const providedKey = String(body.key || '').trim();
      if (!providedKey || providedKey !== LEADER_PASSCODE) {
        return jsonResponse_({ ok: false, error: 'UNAUTHORIZED' });
      }

      if (action === 'seedEvents') {
        var seededEvents = readEventsList_();
        return jsonResponse_({ ok: true, events: seededEvents });
      }

      if (action === 'saveEvent') {
        var updatedEvents = saveEventRecord_(body.event || {});
        return jsonResponse_({ ok: true, events: updatedEvents });
      }

      if (action === 'deleteEvent') {
        var remainingEvents = deleteEventRecord_(body.eventId);
        return jsonResponse_({ ok: true, deletedId: body.eventId, events: remainingEvents });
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
 * Handles public Events reads (?action=getEvents) AND Leader Dashboard requests (?key=LEADER_PASSCODE).
 */
function doGet(e) {
  const params = (e && e.parameter) || {};

  // Public read-only Upcoming Events endpoint (no passcode needed so the landing page loads live events)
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

  // Update applicant Status cell directly in the Sheet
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

      // Optional email guard ensures row identity matches if rows were edited externally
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

    // Newest submissions first, with Awaiting Approval ordered ahead of Accepted / Refused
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
