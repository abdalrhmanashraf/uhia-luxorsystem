// ═══════════════════════════════════════════════════════════════
// SurveyHandler.gs — معالج استقبال وحفظ الاستبيانات
// UHIA Luxor System v2.0
// ═══════════════════════════════════════════════════════════════

/**
 * المدخلات المتوقعة (payload):
 * {
 *   nationalId, name, phone,
 *   category, providerCode, providerName,
 *   answers: { Q_COM_01, Q_COM_02, ... }
 * }
 */
function saveSurvey(payload) {
  try {
    if (!payload || !payload.answers || typeof payload.answers !== 'object') {
      return { success: false, error: 'لا توجد إجابات' };
    }

    var isFieldTeamFormat = Boolean(payload.teamName || payload.employeeNumber);
    if (!isFieldTeamFormat && (!payload.nationalId || !payload.name || !payload.phone)) {
      return { success: false, error: 'بيانات ناقصة' };
    }

    // ── 2. Rate Limiting (للمدخلات بالرقم القومي) ─────────────────
    if (payload.nationalId && typeof isRateLimited === 'function' && isRateLimited(payload.nationalId)) {
      return { success: false, error: 'تم تجاوز الحد المسموح. حاول لاحقاً' };
    }

    // ── 3. حساب متوسط درجة الرضا ─────────────────────────────────
    var ans = payload.answers || {};
    var total = 0, count = 0;
    Object.keys(ans).forEach(function(k) {
      var val = ans[k];
      if (!val) return;
      if (val === 'راضٍ جداً' || val === 'راضي جداً') { total += 100; count++; }
      else if (val === 'راضٍ' || val === 'راضي') { total += 67; count++; }
      else if (val === 'غير راضٍ' || val === 'غير راضي') { total += 20; count++; }
      else {
        var num = ratingToNumber(val);
        if (num > 0) { total += (num / 5) * 100; count++; }
      }
    });
    var avgScore = count > 0 ? Math.round(total / count) : 0;

    // ── 4. توليد ID الاستبيان ────────────────────────────────────
    var surveyId = generateId('SRV');
    var now      = new Date();

    // ── 5. حفظ الصف في شيت Surveys ───────────────────────────────
    var row = [
      surveyId,
      now,
      String(payload.nationalId || payload.teamName || ''),
      String(payload.name || payload.employeeNumber || ''),
      String(payload.phone || payload.sector || ''),
      payload.category     || '',
      payload.providerCode || '',
      payload.providerName || '',
      payload.location || (typeof extractLocation === 'function' ? extractLocation(payload.providerCode) : ''),
      JSON.stringify(ans),
      avgScore,
    ];

    appendRow(CONFIG.SHEETS.SURVEYS, row);

    writeAuditLog('CREATE_SURVEY', surveyId,
      'Category:' + (payload.category || '') + ' | AvgScore:' + avgScore,
      isFieldTeamFormat ? ('team_' + (payload.teamName || '')) : 'public_form');

    return { success: true, id: surveyId, avgScore: avgScore };
  } catch (e) {
    Logger.log('saveSurvey Error: ' + e.message);
    return { success: false, error: e.message };
  }
}

/**
 * إرجاع عدد الاستبيانات المنجزة لمنشأة وتصنيف محددين
 */
function getSurveyCounts(payload) {
  try {
    var providerName = String((payload && payload.providerName) || '');
    var category     = String((payload && payload.category) || '');
    var rows = getAllRows(CONFIG.SHEETS.SURVEYS);
    var count = 0;
    rows.forEach(function(r) {
      var matchProv = !providerName || String(r.providerName || '') === providerName;
      var matchCat  = !category || String(r.category || '') === category;
      if (matchProv && matchCat) count++;
    });
    return { success: true, count: count };
  } catch (e) {
    Logger.log('getSurveyCounts Error: ' + e.message);
    return { success: false, count: 0, error: e.message };
  }
}
