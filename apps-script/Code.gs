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
