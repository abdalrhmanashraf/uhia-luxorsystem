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
