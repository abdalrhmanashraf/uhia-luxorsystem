// ═══════════════════════════════════════════════════════════════
// DashboardApi.gs — API endpoints للوحة Dashboard التنفيذية
// UHIA Luxor System v2.0
// ═══════════════════════════════════════════════════════════════

/**
 * يُرجع بيانات الداشبورد الكاملة:
 * - KPIs من KPI_Cache (مع fallback للحساب المباشر)
 * - آخر 10 شكاوى
 * - حالة SLA
 */
function getDashboardData() {
  try {
    // محاولة قراءة KPI_Cache أولاً (أسرع)
    var kpi = readKpiCache();

    // إذا كان الـ Cache فارغاً أو قديماً (أكثر من 60 دقيقة) → نعيد الحساب
    if (!kpi || !kpi.computedAt || isCacheStale(kpi.computedAt, 60)) {
      kpi = computeAllKpis();
    }

    // آخر 10 شكاوى
    var recent = getLastNRows(CONFIG.SHEETS.COMPLAINTS, 10).map(function(c) {
      return {
        id:          c.complaintId,
        name:        c.name,
        category:    c.category,
        provider:    c.providerName,
        location:    c.location,
        status:      c.status,
        slaStatus:   c.slaStatus,
        severity:    c.severity,
        timestamp:   c.timestamp,
        slaBreached: c.slaBreached === 'نعم',
      };
    });

    // حالة SLA
    var slaData = getSlaAlerts();
    var surveyData = buildSurveyAnalytics();

    return {
      success:    true,
      kpi:        kpi,
      recent:     recent,
      sla:        slaData,
      survey:     surveyData,
      branchName: CONFIG.BRANCH.NAME,
      version:    CONFIG.VERSION,
      serverTime: new Date(),
    };
  } catch (e) {
    Logger.log('getDashboardData Error: ' + e.message);
    return { success: false, error: e.message };
  }
}

/**
 * بناء تحليلات الاستبيانات المتوافقة مع dashboard/surveys.js
 */
function buildSurveyAnalytics() {
  try {
    var rows = getAllRows(CONFIG.SHEETS.SURVEYS);
    var surveyCount = rows.length;
    var satSum = 0, satCount = 0;
    var npsYes = 0, npsNo = 0;
    var sectorSplit = {};
    var locationStats = {};
    var catMap = {};
    var facMap = {};
    var teamMap = {};
    var empMap = {};

    rows.forEach(function(r) {
      var sat = Number(r.avgScore || 0);
      if (sat > 0 && sat <= 5) sat = Math.round((sat / 5) * 100);
      if (sat > 0) { satSum += sat; satCount++; }

      var sec = String(r.phone || r.sector || 'حكومي');
      sectorSplit[sec] = (sectorSplit[sec] || 0) + 1;

      var loc = String(r.location || 'غير محدد');
      locationStats[loc] = (locationStats[loc] || 0) + 1;

      var cat = String(r.category || 'أخرى');
      catMap[cat] = (catMap[cat] || 0) + 1;

      var fac = String(r.providerName || 'غير محدد');
      if (!facMap[fac]) facMap[fac] = { label: fac, cat: cat, count: 0, satSum: 0 };
      facMap[fac].count++;
      facMap[fac].satSum += sat;

      var team = String(r.nationalId || r.teamName || 'غير محدد');
      if (!teamMap[team]) teamMap[team] = { name: team, count: 0, satSum: 0, facilities: {} };
      teamMap[team].count++;
      teamMap[team].satSum += sat;
      teamMap[team].facilities[fac] = (teamMap[team].facilities[fac] || 0) + 1;

      var emp = String(r.name || r.employeeNumber || 'غير محدد');
      var empKey = team + '||' + emp;
      if (!empMap[empKey]) empMap[empKey] = { team: team, employee: emp, count: 0, satSum: 0 };
      empMap[empKey].count++;
      empMap[empKey].satSum += sat;

      if (sat >= 70) npsYes++;
      else if (sat > 0) npsNo++;
    });

    var avgSatisfaction = satCount > 0 ? Math.round(satSum / satCount) : 0;
    var npsTotal = npsYes + npsNo;
    var npsScore = npsTotal > 0 ? Math.round(((npsYes - npsNo) / npsTotal) * 100) : 0;

    var facilityRanking = Object.keys(facMap).map(function(k) {
      var f = facMap[k];
      return {
        label: f.label,
        cat: f.cat,
        count: f.count,
        satisfaction: f.count > 0 ? Math.round(f.satSum / f.count) : 0
      };
    }).sort(function(a, b) { return a.satisfaction - b.satisfaction; });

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

    var recentSurveys = rows.slice(-20).reverse().map(function(r) {
      var sat = Number(r.avgScore || 0);
      if (sat > 0 && sat <= 5) sat = Math.round((sat / 5) * 100);
      return {
        date: r.timestamp ? Utilities.formatDate(new Date(r.timestamp), Session.getScriptTimeZone(), 'yyyy-MM-dd') : '',
        team: r.nationalId || r.teamName || '',
        employee: r.name || r.employeeNumber || '',
        sector: r.phone || r.sector || '',
        category: r.category || '',
        facility: r.providerName || '',
        location: r.location || '',
        satisfaction: sat
      };
    });

    return {
      surveyCount: surveyCount,
      avgSatisfaction: avgSatisfaction,
      npsScore: npsScore,
      npsDist: { yes: npsYes, no: npsNo },
      coveredFacilities: facilityRanking.length,
      teamStats: teamStats,
      top3Teams: teamStats.slice(0, 3),
      employeeStats: employeeStats,
      categoryStats: categoryStats,
      facilityRanking: facilityRanking,
      questionAnalysis: [],
      dailyTrend: [],
      sectorSplit: sectorSplit,
      locationStats: locationStats,
      recentSurveys: recentSurveys
    };
  } catch (e) {
    Logger.log('buildSurveyAnalytics Error: ' + e.message);
    return {
      surveyCount: 0, avgSatisfaction: 0, npsScore: 0, npsDist: { yes: 0, no: 0 },
      coveredFacilities: 0, teamStats: [], top3Teams: [], employeeStats: [],
      categoryStats: [], facilityRanking: [], questionAnalysis: [], dailyTrend: [],
      sectorSplit: {}, locationStats: {}, recentSurveys: []
    };
  }
}

// ─── هل الـ Cache قديم؟ ───────────────────────────────────────
function isCacheStale(computedAt, maxMinutes) {
  try {
    var d    = new Date(computedAt);
    var diff = (new Date() - d) / 60000; // بالدقائق
    return diff > maxMinutes;
  } catch (e) {
    return true;
  }
}

// ─── API: الاتجاه اليومي للـ 30 يوم الماضية ──────────────────
function getDailyTrend() {
  try {
    var complaints = getAllRows(CONFIG.SHEETS.COMPLAINTS);
    var now  = new Date();
    var msDay = 86400000;
    var daily = {};

    // نهيئ الـ 30 يوم بصفر
    for (var d = 0; d < 30; d++) {
      var dt  = new Date(now.getTime() - d * msDay);
      var key = dt.getFullYear() + '-' +
        String(dt.getMonth()+1).padStart(2,'0') + '-' +
        String(dt.getDate()).padStart(2,'0');
      daily[key] = 0;
    }

    complaints.forEach(function(c) {
      if (!c.timestamp) return;
      var dt  = new Date(c.timestamp);
      var diff = (now - dt) / msDay;
      if (diff > 30) return;
      var key = dt.getFullYear() + '-' +
        String(dt.getMonth()+1).padStart(2,'0') + '-' +
        String(dt.getDate()).padStart(2,'0');
      if (daily[key] !== undefined) daily[key]++;
    });

    var result = Object.keys(daily)
      .sort()
      .map(function(k) { return { date: k, count: daily[k] }; });

    return { success: true, trend: result };
  } catch (e) {
    return { success: false, error: e.message };
  }
}
