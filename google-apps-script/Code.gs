/**
 * Economics & Knowledge Club (EKC) — Google Sheets Registration Backend
 *
 * Setup steps:
 * 1. Open your Google Sheet (you can use the Sheet already linked to your old Google Form, or a blank new Sheet).
 * 2. Click Extensions -> Apps Script.
 * 3. Paste this entire file into Code.gs (replacing any default code).
 * 4. Change LEADER_PASSCODE below to your own private secret passcode for the club leader.
 * 5. Click Deploy -> New deployment -> Web app:
 *      - Description: EKC Registration API
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 6. Authorize the script when prompted and copy the Web App URL (ending in /exec).
 * 7. Paste that URL into src/config.ts -> SITE_CONFIG.googleSheets.appsScriptUrl.
 */

// IMPORTANT: Replace this with your own secret passcode before deploying!
const LEADER_PASSCODE = 'EKC-MASCARA-2026';

// Optional: set a specific sheet tab name, or leave empty ('') to use the first tab in the spreadsheet.
const TARGET_SHEET_NAME = '';

// Canonical column headers matching the club's Google Form structure
const FORM_HEADERS = [
  'Timestamp',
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

function getTargetSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (TARGET_SHEET_NAME) {
    const named = ss.getSheetByName(TARGET_SHEET_NAME);
    if (named) return named;
  }
  return ss.getSheets()[0];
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
  return sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
    return String(h || '').trim();
  });
}

function normalizeHeaderKey_(header) {
  return String(header || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

/**
 * Handles custom registration form submissions (fire-and-forget POST from the website).
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const raw = (e && e.postData && e.postData.contents) || '{}';
    const body = JSON.parse(raw);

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
 * Handles Leader Dashboard read requests (authenticated via ?key=LEADER_PASSCODE).
 */
function doGet(e) {
  const params = (e && e.parameter) || {};
  const providedKey = String(params.key || '').trim();

  if (!providedKey || providedKey !== LEADER_PASSCODE) {
    return jsonResponse_({
      ok: false,
      error: 'UNAUTHORIZED',
    });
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

    const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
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

      submissions.push({
        id: 'row-' + (r + 1),
        rowNumber: r + 1,
        timestamp: timestampIso,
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

    // Return newest submissions first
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
