// ═══════════════════════════════════════════════════════════════════════
// UHIA Luxor System v6.0 — ملف النشر الموحد (DEPLOY_ALL_IN_ONE.gs)
// الصق هذا الملف بالكامل في Google Apps Script ثم انشره كـ Web App (Anyone)
// وشغّل دالة initializeQuartersSystem مرة واحدة لإتمام التهيئة والمزامنة.
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
// Config.gs — الإعدادات المركزية لنظام استبيانات UHIA الأقصر
// الإصدار 6.0 (نظام الكورترات — كل فترة 3 شهور بصفحتها)
// ═══════════════════════════════════════════════════════════════

var CONFIG = {
  // معرف Google Sheet الرئيسي (يستخدم تلقائياً، أو getActiveSpreadsheet إن كان السكربت مرتبطاً بالشيت)
  SHEET_ID: '1CdGAtziWhCTDAfhSkGTZp2r1YA7IoSa4JMc3IASmQvc',

  SHEETS: {
    PERIODS_CONFIG:       'Periods_Config',
    ARCHIVE_KPI:          'Periods_Archive_KPI',
    DEFAULT_SURVEY_SHEET: 'Q4_2026',
    LEGACY_SURVEYS:       'Surveys_V3',
    EMPLOYEES:            'Employees',
    COMPLAINTS:           'Complaints',
    AUDIT_LOG:            'AuditLog'
  },

  // الأعمدة القياسية الـ 30 المطابقة تماماً لهيكل الشيت الحي
  SURVEY_HEADERS: [
    'رقم الاستبيان',
    'التاريخ',
    'اسم الفريق',
    'رقم الموظف',
    'القطاع',
    'نوع المنشأة',
    'كود المنشأة',
    'اسم المنشأة',
    'المكان',
    'كيف تقيم مدى سهولة حجز الموعد والحصول على الخدمة؟',
    'ما مدى رضاك عن سرعة وبساطة إجراءات التسجيل ودخول المنشأة؟',
    'هل تعامل معك الفريق الطبي والإداري باحترام واهتمام بخصوصيتك؟',
    'هل تنصح أحد معارفك بتلقي العلاج هنا؟',
    'ملاحظات أو اقتراحات إضافية (اختياري)',
    'هل قام طبيب الأسرة بالاستماع لك جيداً وشرح خطة العلاج بطريقة واضحة؟',
    'هل تم صرف الأدوية المقررة لك بالكامل وبشكل ميسر من صيدلية الوحدة؟',
    'هل كان وقت الانتظار داخل العيادة التخصصية مناسباً لطبيعة الكشف؟',
    'ما مدى سهولة إجراء الفحوصات (معمل / أشعة) الموصوفة داخل المستشفى؟',
    'كيف تقيم سرعة تدخل الفريق الطبي لإسعاف الحالة عند الوصول؟',
    'هل تم إبلاغك أنت أو المرافق بخطة الإسعاف والتعامل الطبي بوضوح؟',
    'كيف تقيم نظافة الغرف، دورات المياه، ومستوى الراحة أثناء الإقامة؟',
    'هل استجاب فريق التمريض لاحتياجاتك الطبية والخدمية بالسرعة الكافية طوال فترة إقامتك؟',
    'كيف تقيم مستوى التجهيزات الطبية والأجهزة المستخدمة في فحص أو جراحة العيون؟',
    'هل وضح لك الطبيب بدقة تفاصيل العملية (أو خطة العلاج) والتعليمات المتبعة بعدها؟',
    'كيف تقيم مستوى العناية الفائقة والمتابعة المستمرة للحالة داخل العناية المركزة؟',
    'هل كان الفريق الطبي يوضح لكم تطورات الحالة الصحية بشفافية ووضوح؟',
    'كيف تقيم سرعة وبساطة إجراءات سحب العينات دون تكدس أو انتظار طويل؟',
    'هل تم استلام نتائج التحاليل في الموعد المحدد وبالطريقة المناسبة؟',
    'هل تم صرف الأدوية المقررة لك من التأمين الصحي الشامل بالكامل دون نواقص؟',
    'هل قام صيدلي القطاع الخاص بشرح طريقة الاستخدام والجرعات بوضوح؟'
  ],

  // مدة التخزين المؤقت بالثواني
  CACHE_TTL_ACTIVE_SEC: 300,   // 5 دقائق للفترة النشطة
  CACHE_TTL_COUNTS_SEC: 120,   // دقيقتان لعدادات المنشآت

  BRANCH: {
    NAME: 'فرع الأقصر',
    CODE: 'LUXOR'
  },

  VERSION: '6.0.0'
};

function getMainSpreadsheet_() {
  try {
    var active = SpreadsheetApp.getActiveSpreadsheet();
    if (active && active.getId()) return active;
  } catch (e) {}
  return SpreadsheetApp.openById(CONFIG.SHEET_ID);
}

function generateSurveyId_() {
  var ts = Date.now().toString(36).slice(-4).toUpperCase();
  var rand = Math.floor(1000 + Math.random() * 9000);
  return 'SRV-' + ts + rand;
}

function formatArabicTimestamp_(d) {
  var date = d || new Date();
  var tz = Session.getScriptTimeZone() || 'Africa/Cairo';
  var ymd = Utilities.formatDate(date, tz, 'yyyy/MM/dd');
  var h = Number(Utilities.formatDate(date, tz, 'H'));
  var minSec = Utilities.formatDate(date, tz, 'mm:ss');
  var ampm = h >= 12 ? 'م' : 'ص';
  var h12 = h % 12;
  if (h12 === 0) h12 = 12;
  return h12 + ':' + minSec + ' ' + ampm + ' ' + ymd;
}

function buildJsonResponse_(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}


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


// ═══════════════════════════════════════════════════════════════
// SurveyHandler.gs — استقبال وحفظ الاستبيانات والعدادات حسب الفترة
// UHIA Luxor System v6.0
// ═══════════════════════════════════════════════════════════════

/**
 * حفظ استبيان جديد في ورقة الفترة النشطة (أو الفترة المختارة اختيارياً)
 */
function saveSurvey(payload) {
  var lock = LockService.getScriptLock();
  try {
    if (!payload || !payload.answers || typeof payload.answers !== 'object') {
      return { success: false, error: 'لا توجد إجابات مرسلة' };
    }

    // 1. التحقق من منع التكرار (Idempotency) لطلبات Offline Queue أو النقرات المكررة
    var cache = CacheService.getScriptCache();
    var clientId = String(payload.clientId || '').trim();
    if (clientId) {
      var existingSrv = cache.get('dup_' + clientId);
      if (existingSrv) {
        return {
          success: true,
          id: existingSrv,
          duplicatePrevented: true,
          message: 'تم استلام هذا الاستبيان مسبقاً'
        };
      }
    }

    // 2. تحديد الفترة المستهدفة
    var period = resolvePeriod_(payload.periodCode, true);
    if (!period || period.error) {
      return { success: false, error: (period && period.error) || 'تعذر تحديد الفترة النشطة' };
    }

    lock.waitLock(15000);

    var sh = ensurePeriodSheet_(period.sheetName);
    var surveyId = generateSurveyId_();
    var nowStr = formatArabicTimestamp_(new Date());

    // 3. بناء الصف بالـ 30 عمود العربية بالترتيب القياسي الدقيق
    var headers = CONFIG.SURVEY_HEADERS;
    var ans = payload.answers || {};
    var row = new Array(headers.length);
    for (var idx = 0; idx < headers.length; idx++) row[idx] = '';

    row[0] = surveyId;
    row[1] = nowStr;
    row[2] = String(payload.teamName || '').trim();
    row[3] = String(payload.employeeNumber || '').trim();
    row[4] = String(payload.sector || '').trim();
    row[5] = String(payload.category || '').trim();
    row[6] = String(payload.providerCode || '').trim();
    row[7] = String(payload.providerName || '').trim();
    row[8] = String(payload.location || '').trim();

    // مطابقة كل سؤال بعموده الدقيق
    for (var c = 9; c < headers.length; c++) {
      var colTitle = headers[c];
      if (ans[colTitle] !== undefined && ans[colTitle] !== null) {
        row[c] = String(ans[colTitle]).trim();
      }
    }

    sh.appendRow(row);

    if (clientId) {
      cache.put('dup_' + clientId, surveyId, 21600); // 6 ساعات
    }

    // تحديث عداد المنشأة في الكاش بشكل فوري إن وجد
    invalidateCountsCache_(period.periodCode);

    return {
      success: true,
      id: surveyId,
      periodCode: period.periodCode,
      periodName: period.periodName,
      sheetName: period.sheetName
    };
  } catch (e) {
    Logger.log('saveSurvey Error: ' + e.message);
    return { success: false, error: 'تعذر حفظ الاستبيان: ' + e.message };
  } finally {
    try { lock.releaseLock(); } catch (err) {}
  }
}

/**
 * إرجاع عدد الاستبيانات المنجزة لمنشأة وتصنيف داخل الفترة المختارة فقط (افتراضياً الفترة النشطة)
 */
function getSurveyCounts(payload) {
  try {
    var providerName = String((payload && payload.providerName) || '').trim();
    var category     = String((payload && payload.category) || '').trim();
    var period       = resolvePeriod_(payload && payload.periodCode, false);
    if (!period) {
      return { success: false, count: 0, error: 'فترة غير صالحة' };
    }

    var cache = CacheService.getScriptCache();
    var mapKey = 'cntmap_v6_' + period.periodCode;
    var cachedJson = cache.get(mapKey);
    var mapObj = null;

    if (cachedJson) {
      try { mapObj = JSON.parse(cachedJson); } catch (e) { mapObj = null; }
    }

    if (!mapObj) {
      mapObj = buildCountsMapForSheet_(period.sheetName);
      try {
        var str = JSON.stringify(mapObj);
        if (str.length < 95000) {
          cache.put(mapKey, str, CONFIG.CACHE_TTL_COUNTS_SEC);
        }
      } catch (e) {}
    }

    var exactKey = providerName + '||' + category;
    var count = mapObj.byPair[exactKey] || 0;
    var totalFacility = mapObj.byProvider[providerName] || 0;

    return {
      success: true,
      count: count,
      totalFacilityCount: totalFacility,
      totalPeriodCount: mapObj.total || 0,
      periodCode: period.periodCode,
      periodName: period.periodName
    };
  } catch (e) {
    Logger.log('getSurveyCounts Error: ' + e.message);
    return { success: false, count: 0, error: e.message };
  }
}

function buildCountsMapForSheet_(sheetName) {
  var ss = getMainSpreadsheet_();
  var sh = ss.getSheetByName(sheetName);
  var out = { total: 0, byPair: {}, byProvider: {} };
  if (!sh || sh.getLastRow() < 2) return out;

  var lastRow = sh.getLastRow();
  // نقرأ الأعمدة F..H فقط (نوع المنشأة، كود المنشأة، اسم المنشأة) لتقليل الذاكرة والسرعة
  var vals = sh.getRange(2, 6, lastRow - 1, 3).getValues();
  for (var i = 0; i < vals.length; i++) {
    var cat = String(vals[i][0] || '').trim();
    var fac = String(vals[i][2] || '').trim();
    if (!fac) continue;
    out.total++;
    out.byProvider[fac] = (out.byProvider[fac] || 0) + 1;
    var k = fac + '||' + cat;
    out.byPair[k] = (out.byPair[k] || 0) + 1;
  }
  return out;
}

function invalidateCountsCache_(periodCode) {
  try {
    CacheService.getScriptCache().remove('cntmap_v6_' + periodCode);
  } catch (e) {}
}

function clearActivePeriodCache_(periodCode) {
  try {
    var c = CacheService.getScriptCache();
    c.remove('cntmap_v6_' + periodCode);
    c.remove('dash_v6_' + periodCode);
    c.remove('dash_v6_ALL');
  } catch (e) {}
}


// ═══════════════════════════════════════════════════════════════
// DashboardApi.gs — محرك التحليلات والمقارنات والملاحظات الحية
// UHIA Luxor System v6.0 (دعم الكورترات + الكاش + الأرشفة)
// ═══════════════════════════════════════════════════════════════

function getDashboardData(params) {
  try {
    params = params || {};
    var periodCode  = String(params.period || params.periodCode || '').trim();
    var compareCode = String(params.compareWith || '').trim();
    var forceFresh  = params.refresh === '1' || params.refresh === true;

    var periods = getPeriodsList();
    var target  = resolvePeriod_(periodCode, false);
    if (!target) {
      return { success: false, error: 'لا توجد فترات مهيأة في Periods_Config' };
    }

    var surveyData = getPeriodAnalytics_(target, periods, forceFresh);
    var compareData = null;
    if (compareCode && compareCode !== target.periodCode) {
      var cmpTarget = resolvePeriod_(compareCode, false);
      if (cmpTarget) {
        var fullCmp = getPeriodAnalytics_(cmpTarget, periods, false);
        compareData = summarizeForComparison_(fullCmp);
      }
    }

    return {
      success:       true,
      version:       CONFIG.VERSION,
      branchName:    CONFIG.BRANCH.NAME,
      periods:       periods,
      activePeriod:  target,
      survey:        surveyData,
      compareSurvey: compareData,
      serverTime:    new Date().toISOString()
    };
  } catch (e) {
    Logger.log('getDashboardData Error: ' + e.message + '\n' + e.stack);
    return { success: false, error: 'خطأ في تحميل بيانات اللوحة: ' + e.message };
  }
}

/**
 * إرجاع تحليلات فترة محددة (من الأرشيف للفترات المغلقة، أو من الكاش/الحساب المباشر للنشطة)
 */
function getPeriodAnalytics_(period, allPeriods, forceRefresh) {
  var cache = CacheService.getScriptCache();
  var cacheKey = 'dash_v6_' + period.periodCode;

  if (!forceRefresh) {
    // 1. للفترات المغلقة: قراءة Snapshot الدائم من Periods_Archive_KPI أولاً (أسرع من 1 ثانية)
    if (period.isClosed) {
      var archived = readArchiveSnapshot_(period.periodCode);
      if (archived) return archived;
    }
    // 2. قراءة CacheService (تخزين سريع في الذاكرة)
    var cachedStr = cache.get(cacheKey);
    if (cachedStr) {
      try { return JSON.parse(cachedStr); } catch (e) {}
    }
  }

  // 3. الحساب الفعلي من ورقة الفترة (أو جمع الفترات عند ALL)
  var computed;
  if (period.periodCode === 'ALL') {
    computed = computeAnalyticsAcrossSheets_(allPeriods);
  } else {
    computed = computeAnalyticsForSingleSheet_(period);
  }

  // 4. حفظ Snapshot للفترات المغلقة
  if (period.isClosed && computed.surveyCount > 0) {
    writeArchiveSnapshot_(period.periodCode, computed);
  }

  // 5. حفظ في CacheService إذا كان الحجم أقل من 95KB
  try {
    var payloadStr = JSON.stringify(computed);
    if (payloadStr.length < 95000) {
      cache.put(cacheKey, payloadStr, CONFIG.CACHE_TTL_ACTIVE_SEC);
    }
  } catch (e) {}

  return computed;
}

function computeAnalyticsAcrossSheets_(allPeriods) {
  var ss = getMainSpreadsheet_();
  var combinedRows = [];
  var headers = CONFIG.SURVEY_HEADERS;

  for (var i = 0; i < allPeriods.length; i++) {
    var sh = ss.getSheetByName(allPeriods[i].sheetName);
    if (!sh || sh.getLastRow() < 2) continue;
    var vals = sh.getDataRange().getValues();
    if (vals.length > 1) {
      for (var r = 1; r < vals.length; r++) combinedRows.push(vals[r]);
    }
  }

  return analyzeRawRows_(combinedRows, headers, {
    code: 'ALL',
    name: 'جميع الفترات (تراكمي)',
    status: 'تراكمي',
    isClosed: false,
    startDate: allPeriods.length ? allPeriods[0].startDate : '',
    endDate: allPeriods.length ? allPeriods[allPeriods.length - 1].endDate : ''
  });
}

function computeAnalyticsForSingleSheet_(period) {
  var ss = getMainSpreadsheet_();
  var sh = ss.getSheetByName(period.sheetName);
  if (!sh || sh.getLastRow() < 2) {
    return emptyAnalytics_(period);
  }
  var vals = sh.getDataRange().getValues();
  var headers = vals[0].map(function(h) { return String(h || '').trim(); });
  var dataRows = vals.slice(1);
  return analyzeRawRows_(dataRows, headers, {
    code: period.periodCode,
    name: period.periodName,
    status: period.status,
    isClosed: Boolean(period.isClosed),
    startDate: period.startDate || '',
    endDate: period.endDate || ''
  });
}

function scoreAnswerValue_(val) {
  var s = String(val || '').trim();
  if (!s) return null;
  if (s === 'راضٍ جداً' || s === 'راضي جداً' || s === 'جيد جداً') return 100;
  if (s === 'راضٍ' || s === 'راضي' || s === 'جيد') return 67;
  if (s === 'غير راضٍ' || s === 'غير راضي' || s === 'ضعيف' || s === 'ضعيف جداً') return 20;
  if (s === 'نعم') return 100;
  if (s === 'لا') return 0;
  return null;
}

function parseSurveyDate_(val) {
  if (!val) return null;
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return val;
  }
  var s = String(val).trim();
  var m = s.match(/(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  var m2 = s.match(/(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
  if (m2) return new Date(Number(m2[3]), Number(m2[2]) - 1, Number(m2[1]));
  return null;
}

function classifyNoteCategory_(text) {
  var t = String(text || '');
  if (/دواء|أدوي|علاج|صيدل|نقص|نواقص|بديل/.test(t)) return { key: 'meds', label: 'توافر الأدوية والصيدلية', icon: '💊', severity: 'high' };
  if (/انتظار|تكدس|زحام|ازدحام|تأخير|بطء|بطى|طابور|الخط الساخن|حجز/.test(t)) return { key: 'waiting', label: 'الانتظار والحجز والتكدس', icon: '⏱️', severity: 'high' };
  if (/أمن|الامن|الأمن|معامل|اسلوب|أسلوب|سوء|تجاهل|غير لائق|محترم/.test(t)) return { key: 'security', label: 'التعامل والاستقبال والأمن', icon: '🛡️', severity: 'high' };
  if (/معمل|تحاليل|أشع|اشع|نتيج|فحوص/.test(t)) return { key: 'diagnostics', label: 'المعمل والأشعة والفحوصات', icon: '🔬', severity: 'medium' };
  if (/إحال|احال|تحويل|ورقيات|قرار|تقرير|سيستم/.test(t)) return { key: 'referrals', label: 'الإحالات والإجراءات الإدارية', icon: '📄', severity: 'medium' };
  if (/نظاف|تكييف|مروحة|مراوح|غرف|حمام|دورات/.test(t)) return { key: 'facility', label: 'النظافة والتجهيزات', icon: '🧹', severity: 'medium' };
  if (/ممتاز|شكرا|شكراً|جيد|رائع|كفاءة|محترم|أشكر|نشكر|سهولة/.test(t)) return { key: 'praise', label: 'إشادة وتميز في الخدمة', icon: '⭐', severity: 'positive' };
  return { key: 'other', label: 'ملاحظات ومقترحات عامة', icon: '📝', severity: 'medium' };
}

/**
 * المحرك التحليلي المركزي الدقيق لصفوف الفترة
 */
function analyzeRawRows_(rows, headers, periodMeta) {
  var surveyCount = 0;
  var satSum = 0, satCount = 0;
  var npsYes = 0, npsNo = 0;
  var sectorSplit = {};
  var locationStats = {};
  var catMap = {};
  var facMap = {};
  var teamMap = {};
  var empMap = {};
  var dailyMap = {};
  var noteFacMap = {};
  var noteCatCounts = {};
  var totalNotesCount = 0;
  var duplicateNoteMap = {};

  // تهيئة تحليل الأسئلة (الأعمدة 9..29 ما عدا 13 للملاحظات)
  var qCols = [];
  for (var qi = 9; qi < Math.min(headers.length, 30); qi++) {
    if (qi === 13) continue;
    if (!headers[qi]) continue;
    qCols.push({
      col: qi,
      text: headers[qi],
      total: 0,
      satisfied_very: 0,
      satisfied: 0,
      unsatisfied: 0,
      yes: 0,
      no: 0,
      scoreSum: 0
    });
  }

  var recentBuf = [];
  var tz = Session.getScriptTimeZone() || 'Africa/Cairo';

  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var idVal = String(r[0] || '').trim();
    var fac = String(r[7] || '').trim();
    if (!idVal && !fac) continue;

    surveyCount++;

    var dtObj = parseSurveyDate_(r[1]);
    var dayKey = dtObj ? Utilities.formatDate(dtObj, tz, 'yyyy-MM-dd') : '';

    var team = String(r[2] || 'غير محدد').trim();
    var emp  = String(r[3] || '1').trim();
    // ضم فريق هاني بالكامل كموظف تابع لفريق عبد الرحمن
    if (team === 'هاني') {
      team = 'عبد الرحمن';
      if (/^\d+$/.test(emp)) emp = 'هاني (' + emp + ')';
      else if (!emp) emp = 'هاني';
    }
    var sec  = String(r[4] || 'حكومي').trim();
    var cat  = String(r[5] || 'أخرى').trim();
    var loc  = String(r[8] || 'غير محدد').trim();
    var note = String(r[13] || '').trim();

    // حساب رضا الصف والمحاور الحقيقية الـ 6
    var rSum = 0, rCnt = 0;
    var axBooking = scoreAnswerValue_(r[9]);
    var axReg     = scoreAnswerValue_(r[10]);
    var axRespect = scoreAnswerValue_(r[11]);
    var axRec     = scoreAnswerValue_(r[12]);

    // الكفاءة الطبية (أعمدة 14, 16, 18, 19, 21, 22, 23, 24, 25)
    var clinSum = 0, clinCnt = 0;
    var clinCols = [14, 16, 18, 19, 21, 22, 23, 24, 25];
    for (var c1 = 0; c1 < clinCols.length; c1++) {
      var sc1 = scoreAnswerValue_(r[clinCols[c1]]);
      if (sc1 !== null) { clinSum += sc1; clinCnt++; }
    }
    var axClinical = clinCnt > 0 ? Math.round(clinSum / clinCnt) : null;

    // الصيدلية والفحوصات والنظافة (أعمدة 15, 17, 20, 26, 27, 28, 29)
    var phSum = 0, phCnt = 0;
    var phCols = [15, 17, 20, 26, 27, 28, 29];
    for (var c2 = 0; c2 < phCols.length; c2++) {
      var sc2 = scoreAnswerValue_(r[phCols[c2]]);
      if (sc2 !== null) { phSum += sc2; phCnt++; }
    }
    var axPharmacy = phCnt > 0 ? Math.round(phSum / phCnt) : null;

    // المرور على الأسئلة الـ 19 لحساب متوسط الصف وإحصائيات كل سؤال
    for (var q = 0; q < qCols.length; q++) {
      var qMeta = qCols[q];
      var rawAns = String(r[qMeta.col] || '').trim();
      if (!rawAns) continue;
      var sc = scoreAnswerValue_(rawAns);
      if (sc === null) continue;
      rSum += sc;
      rCnt++;
      qMeta.total++;
      qMeta.scoreSum += sc;
      if (rawAns === 'راضٍ جداً' || rawAns === 'راضي جداً') qMeta.satisfied_very++;
      else if (rawAns === 'راضٍ' || rawAns === 'راضي') qMeta.satisfied++;
      else if (rawAns === 'غير راضٍ' || rawAns === 'غير راضي') qMeta.unsatisfied++;
      else if (rawAns === 'نعم') qMeta.yes++;
      else if (rawAns === 'لا') qMeta.no++;
    }

    var rowSat = rCnt > 0 ? Math.round(rSum / rCnt) : 0;
    if (rCnt > 0) {
      satSum += rowSat;
      satCount++;
    }

    // NPS حقيقي من سؤال التوصية (العمود 12)
    var recStr = String(r[12] || '').trim();
    if (recStr === 'نعم') npsYes++;
    else if (recStr === 'لا') npsNo++;

    sectorSplit[sec] = (sectorSplit[sec] || 0) + 1;
    locationStats[loc] = (locationStats[loc] || 0) + 1;
    catMap[cat] = (catMap[cat] || 0) + 1;

    // المنشأة + محاور الخريطة الحرارية الحقيقية
    if (fac) {
      if (!facMap[fac]) {
        facMap[fac] = {
          label: fac, cat: cat, sector: sec, location: loc,
          count: 0, satSum: 0, npsYes: 0, npsNo: 0,
          ax: { bS:0, bC:0, rS:0, rC:0, pS:0, pC:0, cS:0, cC:0, phS:0, phC:0, recS:0, recC:0 }
        };
      }
      var fm = facMap[fac];
      fm.count++;
      fm.satSum += rowSat;
      if (recStr === 'نعم') fm.npsYes++;
      else if (recStr === 'لا') fm.npsNo++;
      if (axBooking !== null)  { fm.ax.bS += axBooking;  fm.ax.bC++; }
      if (axReg !== null)      { fm.ax.rS += axReg;      fm.ax.rC++; }
      if (axRespect !== null)  { fm.ax.pS += axRespect;  fm.ax.pC++; }
      if (axClinical !== null) { fm.ax.cS += axClinical; fm.ax.cC++; }
      if (axPharmacy !== null) { fm.ax.phS += axPharmacy; fm.ax.phC++; }
      if (axRec !== null)      { fm.ax.recS += axRec;    fm.ax.recC++; }
    }

    // الفريق
    if (!teamMap[team]) teamMap[team] = { name: team, count: 0, satSum: 0, facilities: {} };
    teamMap[team].count++;
    teamMap[team].satSum += rowSat;
    if (fac) teamMap[team].facilities[fac] = (teamMap[team].facilities[fac] || 0) + 1;

    // الموظف
    var empKey = team + '||' + emp;
    if (!empMap[empKey]) empMap[empKey] = { team: team, employee: emp, count: 0, satSum: 0 };
    empMap[empKey].count++;
    empMap[empKey].satSum += rowSat;

    // الاتجاه اليومي
    if (dayKey) {
      if (!dailyMap[dayKey]) dailyMap[dayKey] = { date: dayKey, count: 0, satSum: 0 };
      dailyMap[dayKey].count++;
      dailyMap[dayKey].satSum += rowSat;
    }

    // الملاحظات الحية المصنّفة
    if (note && note.length >= 3 && fac) {
      totalNotesCount++;
      var nc = classifyNoteCategory_(note);
      noteCatCounts[nc.key] = (noteCatCounts[nc.key] || 0) + 1;
      if (note.length >= 12) {
        duplicateNoteMap[note] = (duplicateNoteMap[note] || 0) + 1;
      }
      if (!noteFacMap[fac]) {
        noteFacMap[fac] = {
          name: fac, type: cat, sector: sec, location: loc,
          total_notes: 0, catBuckets: {}, raw_notes: []
        };
      }
      var nf = noteFacMap[fac];
      nf.total_notes++;
      if (!nf.catBuckets[nc.key]) {
        nf.catBuckets[nc.key] = { key: nc.key, category: nc.label, icon: nc.icon, severity: nc.severity, count: 0, sample: note };
      }
      nf.catBuckets[nc.key].count++;
      // نحتفظ بأحدث 18 ملاحظة أصلية لكل منشأة للحفاظ على خفة حجم الـ JSON
      if (nf.raw_notes.length < 18) {
        nf.raw_notes.push({ category: nc.label, icon: nc.icon, text: note, date: dayKey });
      }
    }

    // آخر 30 استبيان
    recentBuf.push({
      id: idVal,
      date: dayKey,
      team: team,
      employee: emp,
      sector: sec,
      category: cat,
      facility: fac,
      location: loc,
      satisfaction: rowSat
    });
    if (recentBuf.length > 30) recentBuf.shift();
  }

  var avgSatisfaction = satCount > 0 ? Math.round(satSum / satCount) : 0;
  var npsTotal = npsYes + npsNo;
  var npsScore = npsTotal > 0 ? Math.round(((npsYes - npsNo) / npsTotal) * 100) : 0;

  // ترتيب المنشآت مع المحاور الحقيقية
  var facilityRanking = Object.keys(facMap).map(function(k) {
    var f = facMap[k];
    return {
      label: f.label,
      cat: f.cat,
      sector: f.sector,
      location: f.location,
      count: f.count,
      satisfaction: f.count > 0 ? Math.round(f.satSum / f.count) : 0,
      axes: {
        booking:      f.ax.bC > 0 ? Math.round(f.ax.bS / f.ax.bC) : null,
        registration: f.ax.rC > 0 ? Math.round(f.ax.rS / f.ax.rC) : null,
        respect:      f.ax.pC > 0 ? Math.round(f.ax.pS / f.ax.pC) : null,
        clinical:     f.ax.cC > 0 ? Math.round(f.ax.cS / f.ax.cC) : null,
        pharmacy:     f.ax.phC > 0 ? Math.round(f.ax.phS / f.ax.phC) : null,
        recommend:    f.ax.recC > 0 ? Math.round(f.ax.recS / f.ax.recC) : null
      }
    };
  }).sort(function(a, b) { return b.count - a.count; });

  var teamStats = Object.keys(teamMap).map(function(k) {
    var t = teamMap[k];
    return {
      name: t.name,
      count: t.count,
      satisfaction: t.count > 0 ? Math.round(t.satSum / t.count) : 0,
      facilities: t.facilities
    };
  }).sort(function(a, b) { return b.count - a.count; });

  var employeeStats = Object.keys(empMap).map(function(k) {
    var e = empMap[k];
    return {
      team: e.team,
      employee: e.employee,
      count: e.count,
      satisfaction: e.count > 0 ? Math.round(e.satSum / e.count) : 0
    };
  }).sort(function(a, b) { return b.count - a.count; });

  var categoryStats = Object.keys(catMap).map(function(k) {
    return { label: k, count: catMap[k] };
  }).sort(function(a, b) { return b.count - a.count; });

  var questionAnalysis = qCols.filter(function(q) { return q.total > 0; }).map(function(q) {
    return {
      text: q.text,
      total: q.total,
      satisfied_very: q.satisfied_very,
      satisfied: q.satisfied,
      unsatisfied: q.unsatisfied,
      yes: q.yes,
      no: q.no,
      satisfactionPct: Math.round(q.scoreSum / q.total)
    };
  });

  var dailyTrend = Object.keys(dailyMap).sort().map(function(d) {
    var dm = dailyMap[d];
    return {
      date: d,
      count: dm.count,
      satisfaction: dm.count > 0 ? Math.round(dm.satSum / dm.count) : 0
    };
  });

  // بناء مصفوفة الملاحظات الحية لكل منشأة
  var facilityNotes = Object.keys(noteFacMap).map(function(k) {
    var nf = noteFacMap[k];
    var fInfo = facMap[k] || {};
    var buckets = Object.keys(nf.catBuckets).map(function(bk) { return nf.catBuckets[bk]; })
      .sort(function(a, b) { return b.count - a.count; });
    var highlights = buckets.slice(0, 4).map(function(b) {
      return {
        category: b.category,
        icon: b.icon,
        severity: b.severity,
        title: b.category + ' (' + b.count + ' ملاحظة)',
        text: b.sample
      };
    });
    return {
      name: nf.name,
      type: nf.type,
      sector: nf.sector,
      location: nf.location,
      surveys: fInfo.count || 0,
      satisfaction: fInfo.count ? Math.round(fInfo.satSum / fInfo.count) : 0,
      total_notes: nf.total_notes,
      badges: buckets.slice(0, 3).map(function(b) { return b.icon + ' ' + b.category; }),
      summary: '',
      highlights: highlights,
      raw_notes: nf.raw_notes
    };
  }).sort(function(a, b) { return b.total_notes - a.total_notes; });

  // تنبيهات جودة الإدخال (نصوص ملاحظات مكررة أكثر من 3 مرات)
  var repeatedNotes = Object.keys(duplicateNoteMap)
    .filter(function(txt) { return duplicateNoteMap[txt] >= 4; })
    .map(function(txt) { return { text: txt, count: duplicateNoteMap[txt] }; })
    .sort(function(a, b) { return b.count - a.count; })
    .slice(0, 5);

  return {
    period: periodMeta,
    surveyCount: surveyCount,
    avgSatisfaction: avgSatisfaction,
    npsScore: npsScore,
    npsDist: { yes: npsYes, no: npsNo },
    coveredFacilities: facilityRanking.length,
    totalNotesCount: totalNotesCount,
    noteCatCounts: noteCatCounts,
    teamStats: teamStats,
    top3Teams: teamStats.slice(0, 3),
    employeeStats: employeeStats,
    categoryStats: categoryStats,
    facilityRanking: facilityRanking,
    questionAnalysis: questionAnalysis,
    dailyTrend: dailyTrend,
    sectorSplit: sectorSplit,
    locationStats: locationStats,
    recentSurveys: recentBuf.reverse(),
    facilityNotes: facilityNotes,
    qualityAlerts: { repeatedNotes: repeatedNotes }
  };
}

function summarizeForComparison_(full) {
  if (!full) return null;
  var facMap = {};
  (full.facilityRanking || []).forEach(function(f) {
    facMap[f.label] = { count: f.count, satisfaction: f.satisfaction };
  });
  return {
    period: full.period,
    surveyCount: full.surveyCount || 0,
    avgSatisfaction: full.avgSatisfaction || 0,
    npsScore: full.npsScore || 0,
    coveredFacilities: full.coveredFacilities || 0,
    totalNotesCount: full.totalNotesCount || 0,
    facilityMap: facMap
  };
}

function emptyAnalytics_(period) {
  return {
    period: {
      code: period.periodCode,
      name: period.periodName,
      status: period.status,
      isClosed: Boolean(period.isClosed),
      startDate: period.startDate || '',
      endDate: period.endDate || ''
    },
    surveyCount: 0, avgSatisfaction: 0, npsScore: 0, npsDist: { yes: 0, no: 0 },
    coveredFacilities: 0, totalNotesCount: 0, noteCatCounts: {},
    teamStats: [], top3Teams: [], employeeStats: [],
    categoryStats: [], facilityRanking: [], questionAnalysis: [], dailyTrend: [],
    sectorSplit: {}, locationStats: {}, recentSurveys: [], facilityNotes: [],
    qualityAlerts: { repeatedNotes: [] }
  };
}

// ─── قراءة وكتابة Snapshot الفترات المغلقة في Periods_Archive_KPI ───
function readArchiveSnapshot_(periodCode) {
  try {
    var ss = getMainSpreadsheet_();
    var sh = ss.getSheetByName(CONFIG.SHEETS.ARCHIVE_KPI);
    if (!sh || sh.getLastRow() < 2) return null;
    var vals = sh.getDataRange().getValues();
    for (var i = 1; i < vals.length; i++) {
      if (String(vals[i][0] || '').trim() === periodCode && vals[i][3]) {
        return JSON.parse(String(vals[i][3]));
      }
    }
  } catch (e) {
    Logger.log('readArchiveSnapshot_ Error: ' + e.message);
  }
  return null;
}

function writeArchiveSnapshot_(periodCode, dataObj) {
  try {
    var ss = getMainSpreadsheet_();
    var sh = ss.getSheetByName(CONFIG.SHEETS.ARCHIVE_KPI);
    if (!sh) {
      sh = ss.insertSheet(CONFIG.SHEETS.ARCHIVE_KPI);
      sh.appendRow(['periodCode', 'computedAt', 'rowCount', 'payloadJson']);
    }

    // تقليص raw_notes إذا اقترب حجم JSON من حد الخلية (50,000 حرف)
    var copy = JSON.parse(JSON.stringify(dataObj));
    var str = JSON.stringify(copy);
    if (str.length > 44000 && copy.facilityNotes) {
      copy.facilityNotes.forEach(function(fn) {
        if (fn.raw_notes && fn.raw_notes.length > 6) fn.raw_notes = fn.raw_notes.slice(0, 6);
      });
      str = JSON.stringify(copy);
    }
    if (str.length > 46000 && copy.facilityNotes) {
      copy.facilityNotes = copy.facilityNotes.slice(0, 35);
      str = JSON.stringify(copy);
    }
    if (str.length > 48000) return;

    var vals = sh.getDataRange().getValues();
    var targetRow = -1;
    for (var i = 1; i < vals.length; i++) {
      if (String(vals[i][0] || '').trim() === periodCode) {
        targetRow = i + 1;
        break;
      }
    }
    var rowVals = [periodCode, new Date().toISOString(), copy.surveyCount || 0, str];
    if (targetRow > 0) {
      sh.getRange(targetRow, 1, 1, 4).setValues([rowVals]);
    } else {
      sh.appendRow(rowVals);
    }
  } catch (e) {
    Logger.log('writeArchiveSnapshot_ Error: ' + e.message);
  }
}

/**
 * تسجيل الدخول عبر ورقة Employees (بالإضافة للحسابات القيادية)
 */
function handleEmployeeLogin(phone, password) {
  try {
    var p = String(phone || '').trim().toLowerCase();
    var pw = String(password || '').trim();
    if (!p || !pw) return { success: false, message: 'يرجى إدخال اسم المستخدم وكلمة المرور' };

    var ss = getMainSpreadsheet_();
    var sh = ss.getSheetByName(CONFIG.SHEETS.EMPLOYEES);
    if (sh && sh.getLastRow() >= 2) {
      var vals = sh.getDataRange().getValues();
      for (var i = 1; i < vals.length; i++) {
        var rName = String(vals[i][0] || '').trim();
        var rPhone = String(vals[i][1] || '').trim().toLowerCase();
        var rPass = String(vals[i][2] || '').trim();
        var rRole = String(vals[i][3] || 'employee').trim().toLowerCase();
        if (rPhone === p && rPass === pw) {
          return {
            success: true,
            user: { name: rName || rPhone, phone: rPhone, role: rRole }
          };
        }
      }
    }
    return { success: false, message: 'بيانات الدخول غير صحيحة' };
  } catch (e) {
    return { success: false, message: 'تعذر التحقق من الحساب: ' + e.message };
  }
}


// ═══════════════════════════════════════════════════════════════
// Code.gs — الراوتر الرئيسي (نقطة الدخول الوحيدة)
// UHIA Luxor System v6.0 (نظام الكورترات)
// ═══════════════════════════════════════════════════════════════

function doGet(e) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    var action = String(params.action || 'health');

    switch (action) {
      case 'health':
        return buildJsonResponse_({
          success: true,
          status: 'ok',
          system: 'UHIA Luxor Surveys System',
          version: CONFIG.VERSION,
          branch: CONFIG.BRANCH.NAME,
          defaultPeriod: CONFIG.SHEETS.DEFAULT_SURVEY_SHEET,
          serverTime: new Date().toISOString()
        });

      case 'getPeriods':
        return buildJsonResponse_({
          success: true,
          periods: getPeriodsList(),
          defaultPeriod: resolvePeriod_('', false)
        });

      case 'getDashboardData':
        return buildJsonResponse_(getDashboardData(params));

      case 'getCounts':
        return buildJsonResponse_(getSurveyCounts(params));

      default:
        return buildJsonResponse_({ success: false, error: 'GET action غير مدعوم: ' + action });
    }
  } catch (err) {
    Logger.log('doGet Critical Error: ' + err.message);
    return buildJsonResponse_({ success: false, error: 'خطأ في الخادم: ' + err.message });
  }
}

function doPost(e) {
  var result;
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var body = JSON.parse(raw);
    var action = String(body.action || '');
    var payload = body.payload ? body.payload : body;

    switch (action) {
      case 'saveSurvey':
        result = saveSurvey(payload);
        break;

      case 'getCounts':
        result = getSurveyCounts(payload);
        break;

      case 'getPeriods':
        result = {
          success: true,
          periods: getPeriodsList(),
          defaultPeriod: resolvePeriod_('', false)
        };
        break;

      case 'getDashboardData':
        result = getDashboardData(payload);
        break;

      case 'login':
        result = handleEmployeeLogin(payload.phone, payload.password);
        break;

      case 'saveComplaint':
        result = (typeof saveComplaint === 'function')
          ? saveComplaint(payload)
          : { success: false, error: 'وحدة الشكاوى غير مفعلة في هذا النشر' };
        break;

      case 'syncTransition':
        result = syncTransitionRowsFromLegacy();
        break;

      default:
        result = { success: false, error: 'action غير معروف: ' + action };
    }
  } catch (err) {
    Logger.log('doPost Critical Error: ' + err.message + '\n' + err.stack);
    result = { success: false, error: 'خطأ داخلي في الخادم: ' + err.message };
  }

  return buildJsonResponse_(result);
}

/**
 * دالة التهيئة وتجهيز أرشيف الفترات المغلقة (تُشغَّل مرة واحدة بعد النشر)
 */
function initializeQuartersSystem() {
  var periods = getPeriodsList();
  periods.forEach(function(p) {
    ensurePeriodSheet_(p.sheetName);
    if (p.isClosed) {
      getPeriodAnalytics_(p, periods, true); // يبني Snapshot في Periods_Archive_KPI
    }
  });
  var syncRes = syncTransitionRowsFromLegacy();
  Logger.log('Initialization complete. Transition sync: ' + JSON.stringify(syncRes));
  return { success: true, periods: periods.length, sync: syncRes };
}

