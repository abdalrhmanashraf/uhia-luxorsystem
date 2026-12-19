// ═══════════════════════════════════════════════════════════════
// PeriodsManager.gs — إدارة الكورترات والفترات (Periods_Config)
// UHIA Luxor System v6.0
// ═══════════════════════════════════════════════════════════════

/**
 * قراءة قائمة جميع الفترات من شيت Periods_Config
 */
function getPeriodsList() {
  var ss = getMainSpreadsheet_();
  var sh = ss.getSheetByName(CONFIG.SHEETS.PERIODS_CONFIG);
  if (!sh) {
    return [{
      periodCode: CONFIG.SHEETS.DEFAULT_SURVEY_SHEET,
      periodName: 'الربع الرابع 2026 (أكتوبر - نوفمبر - ديسمبر)',
      sheetName:  CONFIG.SHEETS.DEFAULT_SURVEY_SHEET,
      startDate:  '2026-10-01',
      endDate:    '2026-12-31',
      status:     'نشطة',
      isDefault:  true,
      notes:      'الفترة النشطة الحالية — الربع الرابع 2026'
    }];
  }

  var values = sh.getDataRange().getValues();
  if (values.length < 2) return [];

  var list = [];
  for (var i = 1; i < values.length; i++) {
    var r = values[i];
    var code = String(r[0] || '').trim();
    if (!code || code === 'الربع_الجديد_2026_2027') continue;
    var status = String(r[5] || 'نشطة').trim();
    var isDefVal = String(r[6] || '').trim();
    list.push({
      periodCode: code,
      periodName: String(r[1] || code).trim(),
      sheetName:  String(r[2] || code).trim(),
      startDate:  formatPeriodDateCell_(r[3]),
      endDate:    formatPeriodDateCell_(r[4]),
      status:     status,
      isClosed:   status === 'مغلقة' || status.toLowerCase() === 'closed',
      isDefault:  isDefVal === 'نعم' || isDefVal.toLowerCase() === 'true' || isDefVal === '1',
      notes:      String(r[7] || '').trim()
    });
  }
  return list;
}

function formatPeriodDateCell_(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, Session.getScriptTimeZone() || 'Africa/Cairo', 'yyyy-MM-dd');
  }
  return String(val).trim();
}

/**
 * تحديد الفترة المستهدفة للقراءة أو الكتابة
 * - إذا لم يحدد المستخدم فترة -> الفترة الافتراضية النشطة
 * - عند الكتابة: يرفض الفترات المغلقة لحماية الأرشيف
 */
function resolvePeriod_(requestedCode, forWrite) {
  var periods = getPeriodsList();
  var req = String(requestedCode || '').trim();

  if (!forWrite && (req === 'ALL' || req === 'all')) {
    return {
      periodCode: 'ALL',
      periodName: 'جميع الفترات (تراكمي)',
      sheetName:  'ALL',
      status:     'تراكمي',
      isClosed:   false,
      isDefault:  false
    };
  }

  var found = null;
  if (req) {
    for (var i = 0; i < periods.length; i++) {
      if (periods[i].periodCode === req || periods[i].sheetName === req) {
        found = periods[i];
        break;
      }
    }
  }

  if (!found) {
    for (var j = 0; j < periods.length; j++) {
      if (periods[j].isDefault && !periods[j].isClosed) {
        found = periods[j];
        break;
      }
    }
  }
  if (!found) {
    for (var k = periods.length - 1; k >= 0; k--) {
      if (!periods[k].isClosed) {
        found = periods[k];
        break;
      }
    }
  }
  if (!found && periods.length > 0) {
    found = periods[periods.length - 1];
  }

  if (forWrite && found && found.isClosed) {
    return { error: 'الفترة المختارة (' + found.periodName + ') مغلقة ومؤرشفة ولا تقبل استبيانات جديدة.' };
  }

  return found;
}

/**
 * إنشاء ورقة الفترة تلقائياً بالأعمدة القياسية الـ 30 إذا لم تكن موجودة
 */
function ensurePeriodSheet_(sheetName) {
  var ss = getMainSpreadsheet_();
  var sh = ss.getSheetByName(sheetName);
  if (!sh) {
    sh = ss.insertSheet(sheetName);
    sh.appendRow(CONFIG.SURVEY_HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, CONFIG.SURVEY_HEADERS.length)
      .setFontWeight('bold')
      .setBackground('#0F172A')
      .setFontColor('#FFFFFF');
  } else if (sh.getLastRow() === 0) {
    sh.appendRow(CONFIG.SURVEY_HEADERS);
    sh.setFrozenRows(1);
  }
  return sh;
}

/**
 * دالة مزامنة انتقالية (تُشغّل يدوياً أو عبر API):
 * تنقل أي استبيانات جديدة وصلت إلى Surveys_V3 منذ 2026-12-15 ولم تُنقل بعد إلى الربع الجديد،
 * باستخدام مفتاح مركّب (رقم الاستبيان + التاريخ + كود المنشأة + الفريق) لتفادي ضياع أي صف.
 */
function syncTransitionRowsFromLegacy() {
  var ss = getMainSpreadsheet_();
  var legacy = ss.getSheetByName(CONFIG.SHEETS.LEGACY_SURVEYS);
  var target = ensurePeriodSheet_(CONFIG.SHEETS.DEFAULT_SURVEY_SHEET);
  if (!legacy) return { success: false, error: 'Surveys_V3 غير موجود' };

  function makeRowKey_(row) {
    return [
      String(row[0] || '').trim(),
      String(row[1] || '').trim(),
      String(row[6] || '').trim(),
      String(row[2] || '').trim(),
      String(row[3] || '').trim()
    ].join('|');
  }

  var targetVals = target.getDataRange().getValues();
  var existingCounts = {};
  for (var i = 1; i < targetVals.length; i++) {
    var k = makeRowKey_(targetVals[i]);
    if (k !== '||||') existingCounts[k] = (existingCounts[k] || 0) + 1;
  }

  var legacyVals = legacy.getDataRange().getValues();
  var toAppend = [];
  var cutoff = new Date(2026, 9, 1).getTime();
  for (var r = 1; r < legacyVals.length; r++) {
    var row = legacyVals[r];
    var sid = String(row[0] || '').trim();
    var fac = String(row[7] || '').trim();
    if (!sid && !fac) continue;
    var dt = parseSurveyDate_(row[1]);
    if (dt && dt.getTime() >= cutoff) {
      var rk = makeRowKey_(row);
      if (existingCounts[rk] && existingCounts[rk] > 0) {
        existingCounts[rk]--;
        continue;
      }
      var padded = row.slice(0, CONFIG.SURVEY_HEADERS.length);
      while (padded.length < CONFIG.SURVEY_HEADERS.length) padded.push('');
      toAppend.push(padded);
    }
  }

  if (toAppend.length > 0) {
    target.getRange(target.getLastRow() + 1, 1, toAppend.length, CONFIG.SURVEY_HEADERS.length).setValues(toAppend);
  }
  clearActivePeriodCache_(CONFIG.SHEETS.DEFAULT_SURVEY_SHEET);
  Logger.log('Synced ' + toAppend.length + ' transition rows to ' + CONFIG.SHEETS.DEFAULT_SURVEY_SHEET);
  return { success: true, syncedCount: toAppend.length };
}
