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
