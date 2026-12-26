// ════════════════════════════════════════════════════════════
// UHIA Luxor — Surveys Dashboard JS V8.0 (System v6.0 Quarters)
// شاشة الدخول + نظام الكورترات + مقارنة الفترات + الملاحظات الحية
// ════════════════════════════════════════════════════════════

var API_URL = window.SCRIPT_URL || '';
var charts  = {};
var LAST_SURVEY_DATA = null;
var LAST_COMPARE_DATA = null;
var PERIODS_LIST = Array.isArray(window.DEFAULT_PERIODS) ? window.DEFAULT_PERIODS.slice() : [];
var CURRENT_PERIOD_CODE = window.DEFAULT_PERIOD_CODE || 'Q4_2026';
var COMPARE_PERIOD_CODE = '';
var ACTIVE_NOTES_DATA = [];

var FAC_RANK_FILTER = 'all';
var HEATMAP_FILTER = 'all';
var TARGETS_FILTER = 'all';
var SURVEY_CACHE_PREFIX = 'uhia_survey_v6_cache_';
var SURVEY_CACHE_TTL_MS = 2 * 60 * 1000;

var COLORS = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#06b6d4','#14b8a6','#f43f5e','#84cc16','#f97316','#a855f7'];
var RADAR_AXES = ['سهولة الحجز','جودة الاستقبال','احترام وخصوصية','الكفاءة الطبية','الصيدلية والفحوصات','التوصية بالخدمة'];
var AXIS_KEYS = ['booking','registration','respect','clinical','pharmacy','recommend'];

var JOURNEY_STEPS = [
  { label:'سهولة الحجز',     keys:['سهولة حجز','حجز الموعد','الحصول على الخدمة'], icon:'📅' },
  { label:'إجراءات التسجيل', keys:['إجراءات التسجيل','دخول المنشأة','سرعة وبساطة'], icon:'📝' },
  { label:'تعامل الطاقم',    keys:['تعامل معك الفريق','احترام','خصوصية'], icon:'👨‍⚕️' },
  { label:'الخدمة الطبية',   keys:['خطة العلاج','الاستماع','الانتظار','إسعاف','التمريض'], icon:'🩺' },
  { label:'الصيدلية والفحوصات', keys:['صرف الأدوية','صيدلية','فحوصات','تحاليل','أدوية'], icon:'💊' },
  { label:'التوصية والولاء', keys:['تنصح','توصي'], icon:'⭐' }
];

// الحسابات القيادية المعتمدة (نفس كلمات المرور الحالية في المنظومة)
var STATIC_ADMIN_USERS = {
  'ceo':   { name: 'المدير التنفيذي', phone: 'ceo',   role: 'admin', password: '1972' },
  'rehab': { name: 'أ. رحاب',         phone: 'rehab', role: 'admin', password: '1111' },
  'admin': { name: 'مدير النظام',     phone: 'admin', role: 'admin', password: '141999' }
};

// ──────────────────────────────────────────────
// Particle Background
// ──────────────────────────────────────────────
(function initParticles() {
  var canvas = document.getElementById('particleCanvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var W, H, particles = [];
  function resize() { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; }
  window.addEventListener('resize', resize);
  resize();
  for (var i = 0; i < 55; i++) {
    particles.push({
      x: Math.random() * W, y: Math.random() * H,
      r: Math.random() * 1.5 + 0.3,
      vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
      a: Math.random() * 0.35 + 0.1,
      c: ['rgba(59,130,246,', 'rgba(16,185,129,', 'rgba(139,92,246,'][Math.floor(Math.random() * 3)]
    });
  }
  function animate() {
    ctx.clearRect(0, 0, W, H);
    particles.forEach(function(p) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.c + p.a + ')'; ctx.fill();
    });
    requestAnimationFrame(animate);
  }
  animate();
})();

function getGrad(ctx, c1, c2) {
  var g = ctx.createLinearGradient(0, 0, 0, 400);
  g.addColorStop(0, c1); g.addColorStop(1, c2 || 'transparent');
  return g;
}
function destroyChart(k) { if (charts[k]) { charts[k].destroy(); charts[k] = null; } }

var DASH_PASS_KEY = 'uhia_surveys_auth_v68';
var DASH_PASS_VALUE = 'admin123';

// ──────────────────────────────────────────────
// Init & Password Gate
// ──────────────────────────────────────────────
window.addEventListener('load', function() {
  Chart.defaults.color = '#94a3b8';
  Chart.defaults.font.family = "'Cairo', sans-serif";
  Chart.defaults.font.size = 12;

  try {
    if (localStorage.getItem(DASH_PASS_KEY) === '1') {
      unlockSurveysDash();
      return;
    }
  } catch (e) {}

  var loginEl = document.getElementById('loginScreen');
  if (loginEl) loginEl.style.display = 'flex';
  var loader = document.getElementById('fullLoading');
  if (loader) loader.style.display = 'none';
});

function doSurveysLogin() {
  var pwdInput = (document.getElementById('loginPwdInput').value || '').trim();
  var errEl = document.getElementById('loginErrorMsg');
  if (!pwdInput) {
    errEl.textContent = '⚠️ الرجاء إدخال كلمة المرور';
    return;
  }
  if (pwdInput === DASH_PASS_VALUE) {
    try { localStorage.setItem(DASH_PASS_KEY, '1'); } catch (e) {}
    errEl.textContent = '';
    unlockSurveysDash();
  } else {
    errEl.textContent = '❌ كلمة المرور غير صحيحة';
  }
}

function unlockSurveysDash() {
  var loginEl = document.getElementById('loginScreen');
  var wrapEl = document.getElementById('dashWrap');
  if (loginEl) loginEl.style.display = 'none';
  if (wrapEl) wrapEl.style.display = 'block';
  updateClock();
  setInterval(updateClock, 1000);
  populateDashPeriodDropdowns(PERIODS_LIST);
  loadData(false);
}

function doSurveysLogout() {
  try { localStorage.removeItem(DASH_PASS_KEY); } catch (e) {}
  var wrapEl = document.getElementById('dashWrap');
  var loginEl = document.getElementById('loginScreen');
  if (wrapEl) wrapEl.style.display = 'none';
  if (loginEl) loginEl.style.display = 'flex';
  var pwd = document.getElementById('loginPwdInput');
  if (pwd) pwd.value = '';
}

function updateClock() {
  var n = new Date();
  var t = document.getElementById('clockTime');
  var d = document.getElementById('clockDate');
  if (t) t.innerText = n.toLocaleTimeString('ar-EG');
  if (d) d.innerText = n.toLocaleDateString('ar-EG', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
}

function switchSection(id, el) {
  if (typeof event !== 'undefined' && event) event.preventDefault();
  document.querySelectorAll('.nav-tabs a').forEach(function(a) { a.classList.remove('active'); });
  if (el) el.classList.add('active');
  document.querySelectorAll('.content-sections > section').forEach(function(s) { s.classList.remove('active-sec'); });
  var sec = document.getElementById(id);
  if (sec) sec.classList.add('active-sec');
}

// ──────────────────────────────────────────────
// Quarter / Period Switcher & Compare Controls
// ──────────────────────────────────────────────
function populateDashPeriodDropdowns(periods) {
  if (!Array.isArray(periods) || !periods.length) return;
  periods = periods.filter(function(p) { return p.periodCode !== 'الربع_الجديد_2026_2027'; });
  if (!periods.length) return;
  PERIODS_LIST = periods;

  var sel = document.getElementById('periodSelectDash');
  var cmpSel = document.getElementById('comparePeriodSelect');
  if (sel) {
    var prevVal = sel.value || CURRENT_PERIOD_CODE;
    sel.innerHTML = '';
    periods.forEach(function(p) {
      var opt = document.createElement('option');
      opt.value = p.periodCode;
      opt.textContent = (p.isClosed ? '🔒 ' : '🟢 ') + (p.periodName || p.periodCode) + (p.isClosed ? ' — مغلقة' : ' — نشطة');
      sel.appendChild(opt);
    });
    var allOpt = document.createElement('option');
    allOpt.value = 'ALL';
    allOpt.textContent = '📊 جميع الفترات (تراكمي)';
    sel.appendChild(allOpt);
    sel.value = prevVal;
    if (!sel.value) sel.value = CURRENT_PERIOD_CODE;
  }

  if (cmpSel) {
    var prevCmp = cmpSel.value || COMPARE_PERIOD_CODE;
    cmpSel.innerHTML = '<option value="">— بدون مقارنة —</option>';
    periods.forEach(function(p) {
      var opt = document.createElement('option');
      opt.value = p.periodCode;
      opt.textContent = (p.isClosed ? '🔒 ' : '🟢 ') + (p.periodName || p.periodCode);
      cmpSel.appendChild(opt);
    });
    cmpSel.value = prevCmp;
  }
  updatePeriodStatusPill();
}

function updatePeriodStatusPill() {
  var pill = document.getElementById('dashPeriodStatusPill');
  if (!pill) return;
  if (CURRENT_PERIOD_CODE === 'ALL') {
    pill.className = 'period-status-pill is-active';
    pill.textContent = '📊 عرض تراكمي شامل';
    return;
  }
  var p = PERIODS_LIST.find(function(x) { return x.periodCode === CURRENT_PERIOD_CODE; });
  if (p && p.isClosed) {
    pill.className = 'period-status-pill is-closed';
    pill.textContent = '🔒 فترة مغلقة (أرشيف)';
  } else {
    pill.className = 'period-status-pill is-active';
    pill.textContent = '🟢 فترة نشطة حالياً';
  }
}

function onDashPeriodChange() {
  var sel = document.getElementById('periodSelectDash');
  if (!sel) return;
  CURRENT_PERIOD_CODE = sel.value || 'Q4_2026';
  if (COMPARE_PERIOD_CODE === CURRENT_PERIOD_CODE) {
    COMPARE_PERIOD_CODE = '';
    var cmpSel = document.getElementById('comparePeriodSelect');
    if (cmpSel) cmpSel.value = '';
  }
  updatePeriodStatusPill();
  loadData(false);
}

function onComparePeriodChange() {
  var cmpSel = document.getElementById('comparePeriodSelect');
  COMPARE_PERIOD_CODE = cmpSel ? cmpSel.value : '';
  if (COMPARE_PERIOD_CODE === CURRENT_PERIOD_CODE) {
    COMPARE_PERIOD_CODE = '';
    if (cmpSel) cmpSel.value = '';
    showDashBanner('ℹ️ اختر فترة مختلفة عن الفترة المعروضة حالياً لإجراء المقارنة.', 'info');
    return;
  }
  loadData(false);
}

// ──────────────────────────────────────────────
// Banner, Cache & Local Snapshot Fallback
// ──────────────────────────────────────────────
function showDashBanner(msg, type) {
  var banner = document.getElementById('dashAlertBanner');
  var textEl = document.getElementById('dashAlertText');
  if (!banner || !textEl) return;
  banner.className = 'dash-alert-banner' + (type === 'warn' ? ' is-warn' : type === 'info' ? ' is-info' : '');
  textEl.textContent = msg;
  banner.style.display = 'flex';
}
function hideDashBanner() {
  var banner = document.getElementById('dashAlertBanner');
  if (banner) banner.style.display = 'none';
}

function readPeriodCache(code) {
  try {
    var raw = localStorage.getItem(SURVEY_CACHE_PREFIX + code);
    if (!raw) return null;
    var parsed = JSON.parse(raw);
    if (!parsed || !parsed.data) return null;
    return parsed;
  } catch (e) { return null; }
}
function writePeriodCache(code, data) {
  try {
    localStorage.setItem(SURVEY_CACHE_PREFIX + code, JSON.stringify({ ts: Date.now(), data: data }));
  } catch (e) {}
}

function enableExportButtons(enabled) {
  ['btnExportSurveyReport', 'btnExportTeams', 'btnExportTargets'].forEach(function(id) {
    var b = document.getElementById(id);
    if (b) b.disabled = !enabled;
  });
}

function fetchWithTimeout(url, timeoutMs) {
  var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  var timer = ctrl ? setTimeout(function() { ctrl.abort(); }, timeoutMs) : null;
  return fetch(url, ctrl ? { signal: ctrl.signal } : {})
    .then(function(r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .catch(function(err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
}

function fetchLocalSnapshot(periodCode) {
  if (periodCode === 'ALL') {
    var codes = ['Q3_2026', 'Q4_2026'];
    return Promise.all(codes.map(function(c) {
      return fetch('snapshots/' + encodeURIComponent(c) + '.json').then(function(r) { return r.ok ? r.json() : null; }).catch(function() { return null; });
    })).then(function(arr) {
      var valid = arr.filter(Boolean);
      if (!valid.length) throw new Error('No local snapshots');
      return mergeSnapshotsForAll(valid);
    });
  }
  return fetch('snapshots/' + encodeURIComponent(periodCode) + '.json')
    .then(function(r) {
      if (!r.ok) throw new Error('Snapshot missing');
      return r.json();
    });
}

function mergeSnapshotsForAll(list) {
  var out = {
    period: { code: 'ALL', name: 'جميع الفترات (تراكمي)', status: 'تراكمي', isClosed: false },
    surveyCount: 0, avgSatisfaction: 0, npsScore: 0, npsDist: { yes: 0, no: 0 },
    coveredFacilities: 0, totalNotesCount: 0, noteCatCounts: {},
    teamStats: [], top3Teams: [], employeeStats: [], categoryStats: [],
    facilityRanking: [], questionAnalysis: [], dailyTrend: [],
    sectorSplit: {}, locationStats: {}, recentSurveys: [], facilityNotes: [],
    qualityAlerts: { repeatedNotes: [] }
  };
  var satWeighted = 0;
  var facMap = {}, teamMap = {}, empMap = {}, catMap = {}, qMap = {}, notesMap = {};

  list.forEach(function(s) {
    out.surveyCount += s.surveyCount || 0;
    satWeighted += (s.avgSatisfaction || 0) * (s.surveyCount || 0);
    out.npsDist.yes += (s.npsDist && s.npsDist.yes) || 0;
    out.npsDist.no  += (s.npsDist && s.npsDist.no)  || 0;
    out.totalNotesCount += s.totalNotesCount || 0;
    Object.keys(s.sectorSplit || {}).forEach(function(k) { out.sectorSplit[k] = (out.sectorSplit[k] || 0) + s.sectorSplit[k]; });
    Object.keys(s.locationStats || {}).forEach(function(k) { out.locationStats[k] = (out.locationStats[k] || 0) + s.locationStats[k]; });
    Object.keys(s.noteCatCounts || {}).forEach(function(k) { out.noteCatCounts[k] = (out.noteCatCounts[k] || 0) + s.noteCatCounts[k]; });
    (s.categoryStats || []).forEach(function(c) { catMap[c.label] = (catMap[c.label] || 0) + c.count; });
    (s.dailyTrend || []).forEach(function(d) { out.dailyTrend.push(d); });
    (s.facilityRanking || []).forEach(function(f) {
      if (!facMap[f.label]) facMap[f.label] = { label: f.label, cat: f.cat, sector: f.sector, location: f.location, count: 0, satW: 0, axes: f.axes || {} };
      facMap[f.label].count += f.count;
      facMap[f.label].satW += f.satisfaction * f.count;
    });
    (s.teamStats || []).forEach(function(t) {
      if (!teamMap[t.name]) teamMap[t.name] = { name: t.name, count: 0, satW: 0, facilities: {} };
      teamMap[t.name].count += t.count;
      teamMap[t.name].satW += t.satisfaction * t.count;
      Object.keys(t.facilities || {}).forEach(function(fk) { teamMap[t.name].facilities[fk] = (teamMap[t.name].facilities[fk] || 0) + t.facilities[fk]; });
    });
    (s.employeeStats || []).forEach(function(e) {
      var ek = e.team + '||' + e.employee;
      if (!empMap[ek]) empMap[ek] = { team: e.team, employee: e.employee, count: 0, satW: 0 };
      empMap[ek].count += e.count;
      empMap[ek].satW += (e.satisfaction || 0) * e.count;
    });
    (s.questionAnalysis || []).forEach(function(q) {
      if (!qMap[q.text]) qMap[q.text] = { text: q.text, total: 0, satisfied_very: 0, satisfied: 0, unsatisfied: 0, yes: 0, no: 0 };
      qMap[q.text].total += q.total || 0;
      qMap[q.text].satisfied_very += q.satisfied_very || 0;
      qMap[q.text].satisfied += q.satisfied || 0;
      qMap[q.text].unsatisfied += q.unsatisfied || 0;
      qMap[q.text].yes += q.yes || 0;
      qMap[q.text].no += q.no || 0;
    });
    (s.facilityNotes || []).forEach(function(fn) {
      if (!notesMap[fn.name]) notesMap[fn.name] = JSON.parse(JSON.stringify(fn));
      else {
        notesMap[fn.name].total_notes += fn.total_notes || 0;
        notesMap[fn.name].surveys += fn.surveys || 0;
      }
    });
    if (s.recentSurveys && s.recentSurveys.length) out.recentSurveys = s.recentSurveys;
  });

  out.avgSatisfaction = out.surveyCount ? Math.round(satWeighted / out.surveyCount) : 0;
  var npsTot = out.npsDist.yes + out.npsDist.no;
  out.npsScore = npsTot ? Math.round(((out.npsDist.yes - out.npsDist.no) / npsTot) * 100) : 0;
  out.facilityRanking = Object.keys(facMap).map(function(k) {
    var f = facMap[k];
    return { label: f.label, cat: f.cat, sector: f.sector, location: f.location, count: f.count, satisfaction: f.count ? Math.round(f.satW / f.count) : 0, axes: f.axes };
  }).sort(function(a, b) { return b.count - a.count; });
  out.coveredFacilities = out.facilityRanking.length;
  out.teamStats = Object.keys(teamMap).map(function(k) {
    var t = teamMap[k];
    return { name: t.name, count: t.count, satisfaction: t.count ? Math.round(t.satW / t.count) : 0, facilities: t.facilities };
  }).sort(function(a, b) { return b.count - a.count; });
  out.top3Teams = out.teamStats.slice(0, 3);
  out.employeeStats = Object.keys(empMap).map(function(k) {
    var e = empMap[k];
    return { team: e.team, employee: e.employee, count: e.count, satisfaction: e.count ? Math.round(e.satW / e.count) : 0 };
  }).sort(function(a, b) { return b.count - a.count; });
  out.categoryStats = Object.keys(catMap).map(function(k) { return { label: k, count: catMap[k] }; }).sort(function(a, b) { return b.count - a.count; });
  out.questionAnalysis = Object.keys(qMap).map(function(k) { return qMap[k]; });
  out.dailyTrend.sort(function(a, b) { return a.date.localeCompare(b.date); });
  out.facilityNotes = Object.keys(notesMap).map(function(k) { return notesMap[k]; }).sort(function(a, b) { return b.total_notes - a.total_notes; });
  return out;
}

function summarizeCompareObj(s) {
  if (!s) return null;
  var fm = {};
  (s.facilityRanking || []).forEach(function(f) { fm[f.label] = { count: f.count, satisfaction: f.satisfaction }; });
  return {
    period: s.period || { code: COMPARE_PERIOD_CODE, name: COMPARE_PERIOD_CODE },
    surveyCount: s.surveyCount || 0,
    avgSatisfaction: s.avgSatisfaction || 0,
    npsScore: s.npsScore || 0,
    coveredFacilities: s.coveredFacilities || 0,
    facilityMap: fm
  };
}

// ──────────────────────────────────────────────
// Load Data (Stale-While-Revalidate — فوري < 0.5s)
// ──────────────────────────────────────────────
function loadData(forceRefresh) {
  hideDashBanner();
  var loader = document.getElementById('fullLoading');
  var pCode = CURRENT_PERIOD_CODE;
  var cmpCode = COMPARE_PERIOD_CODE;
  var cacheKey = pCode + (cmpCode ? '__cmp_' + cmpCode : '');

  var periodObj = PERIODS_LIST.find(function(x) { return x.periodCode === pCode; });
  var isClosedPeriod = Boolean(periodObj && periodObj.isClosed);

  var cached = !forceRefresh ? readPeriodCache(cacheKey) : null;
  var isFresh = cached && (Date.now() - cached.ts < SURVEY_CACHE_TTL_MS);
  if (cached && cached.data && isFresh) {
    LAST_SURVEY_DATA = cached.data.survey;
    LAST_COMPARE_DATA = cached.data.compareSurvey || null;
    renderAll(LAST_SURVEY_DATA, LAST_COMPARE_DATA);
    enableExportButtons(true);
    return;
  }

  // للفترات المغلقة: عرض فوري من اللقطة الموثقة (بدون انتظار timeout طويل)
  if (isClosedPeriod && !forceRefresh) {
    loadFromLocalSnapshotFallback(pCode, cmpCode, '')
      .finally(function() { if (loader) loader.style.display = 'none'; });
    return;
  }

  // عرض اللقطة الموثقة فوراً (Stale-While-Revalidate) ثم التحديث الحي من الـ API في الخلفية
  var renderedInstant = false;
  if (!forceRefresh) {
    loadFromLocalSnapshotFallback(pCode, cmpCode, '')
      .then(function() {
        renderedInstant = true;
        if (loader) loader.style.display = 'none';
      })
      .catch(function() {});
  } else if (loader) {
    loader.style.display = 'flex';
  }

  if (!API_URL) {
    if (loader) loader.style.display = 'none';
    return;
  }

  var qs = '?action=getDashboardData&period=' + encodeURIComponent(pCode);
  if (cmpCode) qs += '&compareWith=' + encodeURIComponent(cmpCode);
  if (forceRefresh) qs += '&refresh=1';

  fetchWithTimeout(API_URL + qs, 55000)
    .then(function(res) {
      if (res && res.success && res.survey && res.survey.period) {
        if (Array.isArray(res.periods) && res.periods.length) {
          populateDashPeriodDropdowns(res.periods);
        }
        LAST_SURVEY_DATA = res.survey;
        LAST_COMPARE_DATA = res.compareSurvey || null;
        writePeriodCache(cacheKey, { survey: LAST_SURVEY_DATA, compareSurvey: LAST_COMPARE_DATA });
        renderAll(LAST_SURVEY_DATA, LAST_COMPARE_DATA);
        enableExportButtons(true);
        hideDashBanner();
        return;
      }
      if (!renderedInstant) {
        return loadFromLocalSnapshotFallback(pCode, cmpCode, 'ℹ️ يتم عرض البيانات الموثقة للفترة (' + pCode + '). انشر DEPLOY_ALL_IN_ONE.gs في Apps Script لتفعيل التحديث اللحظي التلقائي للكورترات.');
      } else {
        showDashBanner('ℹ️ يتم عرض البيانات الموثقة للفترة (' + pCode + '). انشر DEPLOY_ALL_IN_ONE.gs في Apps Script لتفعيل التحديث اللحظي التلقائي.', 'info');
      }
    })
    .catch(function(err) {
      console.warn('API background sync note:', err);
      if (!renderedInstant) {
        return loadFromLocalSnapshotFallback(pCode, cmpCode, 'ℹ️ يتم عرض النسخة الموثقة للفترة (' + pCode + ') — لم يستجب الخادم بعد.');
      }
    })
    .finally(function() {
      if (loader) loader.style.display = 'none';
    });
}

function loadFromLocalSnapshotFallback(pCode, cmpCode, bannerMsg) {
  var p1 = fetchLocalSnapshot(pCode);
  var p2 = cmpCode ? fetchLocalSnapshot(cmpCode).then(summarizeCompareObj).catch(function() { return null; }) : Promise.resolve(null);
  return Promise.all([p1, p2])
    .then(function(pair) {
      LAST_SURVEY_DATA = pair[0];
      LAST_COMPARE_DATA = pair[1];
      renderAll(LAST_SURVEY_DATA, LAST_COMPARE_DATA);
      enableExportButtons(true);
      if (bannerMsg) showDashBanner(bannerMsg, 'info');
    })
    .catch(function(e) {
      console.error('Snapshot fallback failed:', e);
      showDashBanner('❌ تعذر تحميل بيانات الفترة المحددة. يرجى التحقق من الاتصال أو تحديث الصفحة.', 'error');
    });
}

// ──────────────────────────────────────────────
// Render All Sections
// ──────────────────────────────────────────────
function renderAll(s, cmp) {
  LAST_SURVEY_DATA = s;
  LAST_COMPARE_DATA = cmp || null;

  renderKPIs(s, cmp);
  renderDailyTrend(s);
  renderSectorPie(s);
  renderCategoryDonut(s);
  renderFacilityRank(s);
  renderQuestionStacked(s);
  renderRadar(s);
  renderHeatmap(s);
  renderPolar(s);
  renderNPS(s);
  renderJourney(s);
  renderLocationBar(s);
  renderScatter(s);
  renderRecentSurveys(s);

  renderTargetsTable(s, cmp);

  renderTeamMixed(s);
  renderTop3(s);
  renderTeamTable(s);
  renderEmployeeBubble(s);
  renderTeamsQualityAndNotes(s);

  updateNotesSectionForPeriod(s);
}

// ── KPIs + Comparison Deltas ──
function renderKPIs(s, cmp) {
  animateCount('kpiSurveyTotal', 0, s.surveyCount || 0, '');
  animateCount('kpiSatisfaction', 0, s.avgSatisfaction || 0, '%');
  var nps = s.npsScore || 0;
  var npsEl = document.getElementById('kpiNPS');
  if (npsEl) npsEl.innerText = (nps > 0 ? '+' : '') + nps;
  animateCount('kpiCovered', 0, s.coveredFacilities || 0, '');

  var satEl = document.getElementById('kpiSatTrend');
  if (satEl) satEl.innerText = s.avgSatisfaction >= 70 ? '▲ مستوى جيد' : s.avgSatisfaction >= 50 ? '◆ مستوى متوسط' : '▼ يحتاج تحسيناً';

  setDeltaEl('deltaSurveyTotal', cmp ? (s.surveyCount - cmp.surveyCount) : null, '', cmp);
  setDeltaEl('deltaSatisfaction', cmp ? (s.avgSatisfaction - cmp.avgSatisfaction) : null, '%', cmp);
  setDeltaEl('deltaNPS', cmp ? (nps - cmp.npsScore) : null, ' نقطة', cmp);
  setDeltaEl('deltaCovered', cmp ? (s.coveredFacilities - cmp.coveredFacilities) : null, ' منشأة', cmp);
}

function setDeltaEl(id, diff, unit, cmp) {
  var el = document.getElementById(id);
  if (!el) return;
  if (diff === null || diff === undefined || !cmp) {
    el.textContent = '';
    el.className = 'kpi-delta';
    return;
  }
  var cmpName = (cmp.period && cmp.period.code) || 'السابقة';
  if (diff > 0) {
    el.className = 'kpi-delta up';
    el.textContent = '▲ +' + diff.toLocaleString('en-US') + unit + ' عن ' + cmpName;
  } else if (diff < 0) {
    el.className = 'kpi-delta down';
    el.textContent = '▼ ' + diff.toLocaleString('en-US') + unit + ' عن ' + cmpName;
  } else {
    el.className = 'kpi-delta flat';
    el.textContent = '● مطابق لفترة ' + cmpName;
  }
}

function animateCount(id, from, to, suffix) {
  var el = document.getElementById(id);
  if (!el) return;
  var start = null, dur = 900;
  function step(ts) {
    if (!start) start = ts;
    var p = Math.min((ts - start) / dur, 1);
    var ease = 1 - Math.pow(1 - p, 3);
    var val = Math.round(from + (to - from) * ease);
    el.innerText = val.toLocaleString('en-US') + suffix;
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ── Daily Trend Chart ──
function renderDailyTrend(s) {
  var canvas = document.getElementById('dailyTrendChart');
  if (!canvas) return;
  var badge = document.getElementById('dailyTrendPeriodBadge');
  if (badge) badge.textContent = (s.period && s.period.name) || CURRENT_PERIOD_CODE;

  var list = (s.dailyTrend || []).slice(-31);
  destroyChart('dailyTrend');
  if (!list.length) {
    setInsight('smartInsightDaily', 'لا توجد بيانات زمنية يومية متاحة لهذه الفترة.', 'info');
    return;
  }
  var L = list.map(function(d) { return d.date; });
  var C = list.map(function(d) { return d.count; });
  var S = list.map(function(d) { return d.satisfaction; });
  var ctx = canvas.getContext('2d');
  charts.dailyTrend = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: L,
      datasets: [
        { type: 'line', label: 'نسبة الرضا %', data: S, borderColor: '#facc15', backgroundColor: 'rgba(250,204,21,0.12)', borderWidth: 3, yAxisID: 'y1', tension: 0.35, fill: false, pointRadius: 4 },
        { type: 'bar', label: 'عدد الاستبيانات', data: C, backgroundColor: getGrad(ctx, 'rgba(59,130,246,0.85)', 'rgba(59,130,246,0.15)'), borderRadius: 6, yAxisID: 'y' }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
      scales: {
        x: { grid: { display: false }, ticks: { maxRotation: 45 } },
        y: { position: 'right', title: { display: true, text: 'العدد' }, grid: { color: 'rgba(255,255,255,0.04)' } },
        y1: { position: 'left', min: 0, max: 100, title: { display: true, text: 'الرضا %' }, grid: { drawOnChartArea: false } }
      }
    }
  });
  var peak = list.reduce(function(a, b) { return b.count > a.count ? b : a; });
  setInsight('smartInsightDaily', 'أعلى يوم نشاطاً في الفترة هو ' + peak.date + ' بإجمالي ' + peak.count.toLocaleString('en-US') + ' استبيان ومتوسط رضا ' + peak.satisfaction + '%.', 'good');
}

// ── 1. Sector Pie ──
function renderSectorPie(s) {
  var L = Object.keys(s.sectorSplit || {});
  var V = L.map(function(k) { return s.sectorSplit[k]; });
  destroyChart('sectorPie');
  charts.sectorPie = new Chart(document.getElementById('sectorPieChart'), {
    type: 'pie',
    data: { labels: L, datasets: [{ data: V, backgroundColor: ['#3b82f6','#10b981','#f59e0b'], borderWidth: 3, borderColor: '#060b18', hoverOffset: 16 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { padding: 18, font: { size: 13, weight: 'bold' } } } } }
  });
  if (V.length) {
    var maxIdx = V.indexOf(Math.max.apply(null, V));
    var sum = V.reduce(function(a, b) { return a + b; }, 0);
    var pct = sum ? Math.round((V[maxIdx] / sum) * 100) : 0;
    setInsight('smartInsightSector', 'القطاع "' + L[maxIdx] + '" يمثل الحصة الأكبر بنسبة ' + pct + '% من إجمالي استبيانات الفترة.', 'info');
  }
}

// ── 2. Category Donut ──
function renderCategoryDonut(s) {
  var L = (s.categoryStats || []).map(function(c) { return c.label; });
  var V = (s.categoryStats || []).map(function(c) { return c.count; });
  destroyChart('catDonut');
  charts.catDonut = new Chart(document.getElementById('categoryDonutChart'), {
    type: 'doughnut',
    data: { labels: L, datasets: [{ data: V, backgroundColor: COLORS, borderWidth: 3, borderColor: '#060b18', hoverOffset: 16 }] },
    options: { responsive: true, maintainAspectRatio: false, cutout: '68%', plugins: { legend: { position: 'right', labels: { font: { size: 11 }, padding: 14 } } } }
  });
  if (L.length) setInsight('smartInsightCat', '"' + L[0] + '" يستأثر بأعلى عدد من الاستبيانات (' + V[0].toLocaleString('en-US') + ' استبيان).', 'info');
}

function isHospitalFacility(name, cat) {
  return (name && name.indexOf('مستشفى') !== -1) || (cat && cat.indexOf('المستشفيات') !== -1);
}

function setFacRankFilter(filter, btn) {
  FAC_RANK_FILTER = filter;
  if (btn && btn.parentElement) {
    btn.parentElement.querySelectorAll('.filter-pill').forEach(function(b) { b.classList.remove('active'); });
    btn.classList.add('active');
  }
  if (LAST_SURVEY_DATA) renderFacilityRank(LAST_SURVEY_DATA);
}

// ── 4. Facility Rank ──
function renderFacilityRank(s) {
  var list = (s.facilityRanking || []).filter(function(f) {
    if (!f.label) return false;
    var isHosp = isHospitalFacility(f.label, f.cat);
    if (FAC_RANK_FILTER === 'hospital') return isHosp;
    if (FAC_RANK_FILTER === 'unit') return !isHosp;
    return true;
  });
  var fRank = list.slice().sort(function(a, b) { return (b.satisfaction || 0) - (a.satisfaction || 0); }).slice(0, 20);
  var L = fRank.map(function(f) { return f.label + ' (' + f.count + ')'; });
  var V = fRank.map(function(f) { return f.satisfaction; });
  var C = V.map(function(v) { return v >= 70 ? 'rgba(16,185,129,0.85)' : v >= 50 ? 'rgba(245,158,11,0.85)' : 'rgba(239,68,68,0.85)'; });
  destroyChart('facRank');
  var chartH = Math.max(350, fRank.length * 42);
  document.getElementById('facilityRankChart').parentElement.style.height = chartH + 'px';
  charts.facRank = new Chart(document.getElementById('facilityRankChart').getContext('2d'), {
    type: 'bar',
    data: { labels: L, datasets: [{ label: 'نسبة الرضا %', data: V, backgroundColor: C, borderRadius: 8, borderWidth: 0 }] },
    options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, scales: { x: { max: 100, grid: { color: 'rgba(255,255,255,0.04)' } }, y: { grid: { display: false }, ticks: { font: { size: 12, weight: 'bold' } } } }, plugins: { legend: { display: false } } }
  });
  if (fRank.length) {
    var low = fRank.reduce(function(a, b) { return a.satisfaction < b.satisfaction ? a : b; });
    var type = low.satisfaction < 50 ? 'danger' : low.satisfaction < 70 ? 'warn' : 'good';
    setInsight('smartInsightFac', '"' + low.label + '" تسجّل أدنى نسبة رضا بـ ' + low.satisfaction + '% ضمن ' + list.length + ' منشأة — وتحتاج متابعة مباشرة.', type);
  }
}

// ── 5. Question Stacked ──
function renderQuestionStacked(s) {
  var Qs = (s.questionAnalysis || []).filter(function(q) { return (q.satisfied_very || 0) + (q.satisfied || 0) + (q.unsatisfied || 0) + (q.yes || 0) + (q.no || 0) > 0; });
  var L = Qs.map(function(q) { return q.text; });
  destroyChart('questionStacked');
  var chartH = Math.max(400, Qs.length * 52);
  document.getElementById('questionStackedChart').parentElement.style.height = chartH + 'px';
  charts.questionStacked = new Chart(document.getElementById('questionStackedChart'), {
    type: 'bar',
    data: {
      labels: L,
      datasets: [
        { label: 'راضٍ جداً / نعم', data: Qs.map(function(q) { return (q.satisfied_very || 0) + (q.yes || 0); }), backgroundColor: 'rgba(16,185,129,0.85)', borderRadius: 4 },
        { label: 'راضٍ',            data: Qs.map(function(q) { return q.satisfied || 0; }), backgroundColor: 'rgba(245,158,11,0.85)' },
        { label: 'غير راضٍ / لا',   data: Qs.map(function(q) { return (q.unsatisfied || 0) + (q.no || 0); }), backgroundColor: 'rgba(239,68,68,0.85)', borderRadius: 4 }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false, indexAxis: 'y',
      scales: {
        x: { stacked: true, grid: { color: 'rgba(255,255,255,0.04)' } },
        y: { stacked: true, grid: { display: false }, ticks: { font: { size: 11 }, autoSkip: false } }
      },
      plugins: { legend: { position: 'top' } }
    }
  });
  if (Qs.length) {
    var worst = Qs.reduce(function(a, b) {
      var badA = (a.unsatisfied || 0) + (a.no || 0);
      var badB = (b.unsatisfied || 0) + (b.no || 0);
      return badB > badA ? b : a;
    });
    setInsight('smartInsightQ', 'السؤال الأعلى في عدم الرضا خلال الفترة: "' + worst.text + '".', 'warn');
  }
}

// ── 6. Radar Chart (محسوب من المحاور الحقيقية للمنشآت) ──
function renderRadar(s) {
  var facs = s.facilityRanking || [];
  var vals = AXIS_KEYS.map(function(key) {
    var wSum = 0, wCnt = 0;
    facs.forEach(function(f) {
      var v = f.axes && f.axes[key];
      if (v !== null && v !== undefined) { wSum += v * (f.count || 1); wCnt += (f.count || 1); }
    });
    return wCnt ? Math.round(wSum / wCnt) : (s.avgSatisfaction || 0);
  });

  destroyChart('radar');
  charts.radar = new Chart(document.getElementById('radarChart'), {
    type: 'radar',
    data: {
      labels: RADAR_AXES,
      datasets: [{
        label: 'مؤشر الجودة الحقيقي (%)',
        data: vals,
        backgroundColor: 'rgba(59,130,246,0.22)',
        borderColor: '#3b82f6',
        borderWidth: 2.5,
        pointBackgroundColor: '#3b82f6',
        pointRadius: 5
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: { r: { min: 0, max: 100, ticks: { stepSize: 20, backdropColor: 'transparent' }, grid: { color: 'rgba(255,255,255,0.08)' }, angleLines: { color: 'rgba(255,255,255,0.08)' }, pointLabels: { font: { size: 13, weight: 'bold' }, color: '#cbd5e1' } } },
      plugins: { legend: { display: false } }
    }
  });
  var min = Math.min.apply(null, vals);
  var minAx = RADAR_AXES[vals.indexOf(min)];
  setInsight('smartInsightRadar', 'محور "' + minAx + '" يسجّل أدنى تقييم في الشبكة (' + min + '%) — يستحق الأولوية في خطة التحسين.', min >= 70 ? 'good' : min >= 50 ? 'warn' : 'danger');
}

function setHeatmapFilter(filter, btn) {
  HEATMAP_FILTER = filter;
  if (btn && btn.parentElement) {
    btn.parentElement.querySelectorAll('.filter-pill').forEach(function(b) { b.classList.remove('active'); });
    btn.classList.add('active');
  }
  if (LAST_SURVEY_DATA) renderHeatmap(LAST_SURVEY_DATA);
}

// ── 7. Heatmap (محاور حقيقية 100% بدون أي أرقام عشوائية) ──
function renderHeatmap(s) {
  var facs = (s.facilityRanking || []).filter(function(f) {
    if (!f.label) return false;
    var isHosp = isHospitalFacility(f.label, f.cat);
    if (HEATMAP_FILTER === 'hospital') return isHosp;
    if (HEATMAP_FILTER === 'unit') return !isHosp;
    return true;
  }).slice().sort(function(a, b) { return (b.count || 0) - (a.count || 0); }).slice(0, 16);

  if (!facs.length) {
    document.getElementById('heatmapWrap').innerHTML = '<p style="text-align:center;color:#94a3b8;padding:30px 0;">لا توجد بيانات مطابقة للفلتر المحدد.</p>';
    return;
  }

  var html = '<table class="heatmap-table"><thead><tr><th>المنشأة (العينة)</th>';
  RADAR_AXES.forEach(function(ax) { html += '<th>' + ax + '</th>'; });
  html += '</tr></thead><tbody>';

  facs.forEach(function(f) {
    html += '<tr><td class="row-label">' + f.label + ' <small style="color:#64748b;">(' + (f.count || 0) + ')</small></td>';
    AXIS_KEYS.forEach(function(ak) {
      var val = (f.axes && f.axes[ak] !== undefined) ? f.axes[ak] : null;
      if (val === null) {
        html += '<td class="hm-0">—</td>';
        return;
      }
      var v = Math.max(0, Math.min(100, Math.round(val)));
      var cls = v >= 90 ? 'hm-90' : v >= 80 ? 'hm-80' : v >= 70 ? 'hm-70' : v >= 60 ? 'hm-60' : v >= 50 ? 'hm-50' : v >= 40 ? 'hm-40' : 'hm-30';
      html += '<td class="' + cls + '">' + v + '%</td>';
    });
    html += '</tr>';
  });
  html += '</tbody></table>';
  document.getElementById('heatmapWrap').innerHTML = html;

  var minFac = facs.reduce(function(a, b) { return a.satisfaction < b.satisfaction ? a : b; });
  setInsight('smartInsightHeatmap', '"' + minFac.label + '" تسجّل أدنى أداء إجمالي (' + minFac.satisfaction + '%) بقيم محاور حقيقية 100% من إجابات الفترة.', minFac.satisfaction < 50 ? 'danger' : minFac.satisfaction < 70 ? 'warn' : 'good');
}

// ── 8. Polar Area ──
function renderPolar(s) {
  var L = Object.keys(s.locationStats || {});
  var V = L.map(function(k) { return s.locationStats[k]; });
  var C = COLORS.slice(0, L.length);
  destroyChart('polar');
  charts.polar = new Chart(document.getElementById('polarChart'), {
    type: 'polarArea',
    data: { labels: L, datasets: [{ data: V, backgroundColor: C, borderColor: '#060b18', borderWidth: 2 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { padding: 16, font: { size: 12 } } } }, scales: { r: { ticks: { backdropColor: 'transparent' }, grid: { color: 'rgba(255,255,255,0.08)' } } } }
  });
  if (L.length) {
    var mx = Math.max.apply(null, V), mxL = L[V.indexOf(mx)];
    setInsight('smartInsightPolar', '"' + mxL + '" تحتضن الحصة الأكبر بواقع ' + mx.toLocaleString('en-US') + ' استبيان.', 'info');
  }
}

// ── 9. NPS Gauge ──
function renderNPS(s) {
  var nps = s.npsDist || { yes: 0, no: 0 };
  destroyChart('npsGauge');
  charts.npsGauge = new Chart(document.getElementById('npsGaugeChart'), {
    type: 'doughnut',
    data: { labels: ['يوصون بالخدمة (نعم)', 'لا يوصون (لا)'], datasets: [{ data: [nps.yes, nps.no], backgroundColor: ['rgba(16,185,129,0.85)','rgba(239,68,68,0.65)'], borderWidth: 3, borderColor: '#060b18' }] },
    options: { responsive: true, maintainAspectRatio: false, circumference: 180, rotation: 270, cutout: '72%', plugins: { legend: { position: 'bottom', labels: { padding: 16, font: { size: 12 } } } } }
  });
  var total = (nps.yes || 0) + (nps.no || 0);
  var pct = total ? Math.round((nps.yes / total) * 100) : 0;
  setInsight('smartInsightNPS', pct + '% من المنتفعين يوصون بتلقي الخدمة في الفترة المحددة (' + (nps.yes || 0).toLocaleString('en-US') + ' نعم مقابل ' + (nps.no || 0).toLocaleString('en-US') + ' لا).', pct >= 70 ? 'good' : pct >= 50 ? 'warn' : 'danger');
}

// ── 10. Patient Journey Funnel ──
function renderJourney(s) {
  var Qs = s.questionAnalysis || [];
  var journeyData = JOURNEY_STEPS.map(function(step) {
    var matched = Qs.filter(function(q) { return step.keys.some(function(k) { return q.text.indexOf(k) !== -1; }); });
    if (!matched.length) return { label: step.label, icon: step.icon, score: 0, found: false };
    var wSum = 0, wTot = 0;
    matched.forEach(function(q) {
      var tot = q.total || ((q.satisfied_very || 0) + (q.satisfied || 0) + (q.unsatisfied || 0) + (q.yes || 0) + (q.no || 0));
      if (!tot) return;
      var sc = q.satisfactionPct !== undefined
        ? q.satisfactionPct
        : Math.round(((q.satisfied_very || 0) * 100 + (q.satisfied || 0) * 67 + (q.unsatisfied || 0) * 20 + (q.yes || 0) * 100) / tot);
      wSum += sc * tot;
      wTot += tot;
    });
    return { label: step.label, icon: step.icon, score: wTot ? Math.round(wSum / wTot) : 0, found: wTot > 0 };
  });

  var html = '';
  journeyData.forEach(function(step) {
    var score = step.found ? step.score : 0;
    var col = score >= 70 ? 'linear-gradient(90deg,#10b981,#059669)' : score >= 50 ? 'linear-gradient(90deg,#f59e0b,#d97706)' : 'linear-gradient(90deg,#ef4444,#dc2626)';
    var w = Math.max(18, score);
    html += '<div class="funnel-step">' +
      '<div class="funnel-label">' + step.icon + ' ' + step.label + '</div>' +
      '<div class="funnel-bar-wrap"><div class="funnel-bar" style="width:' + w + '%;background:' + col + ';"><span class="funnel-pct">' + (step.found ? score + '%' : '—') + '</span></div></div>' +
      '<div class="funnel-score" style="color:' + (score >= 70 ? '#34d399' : score >= 50 ? '#fbbf24' : '#f87171') + '">' + (step.found ? score + '%' : '—') + '</div>' +
      '</div>';
  });
  document.getElementById('funnelWrap').innerHTML = html;

  var foundSteps = journeyData.filter(function(x) { return x.found; });
  if (foundSteps.length) {
    var worst = foundSteps.reduce(function(a, b) { return b.score < a.score ? b : a; });
    setInsight('smartInsightJourney', 'مرحلة "' + worst.label + '" تسجّل أدنى رضا في رحلة المريض بنسبة ' + worst.score + '%.', worst.score < 50 ? 'danger' : 'warn');
  }
}

// ── 11. Location Bar & 12. Scatter & 13. Recent ──
function renderLocationBar(s) {
  var L = Object.keys(s.locationStats || {});
  var V = L.map(function(k) { return s.locationStats[k]; });
  destroyChart('locBar');
  var ctx = document.getElementById('locationBarChart').getContext('2d');
  charts.locBar = new Chart(ctx, {
    type: 'bar',
    data: { labels: L, datasets: [{ label: 'عدد الاستبيانات', data: V, backgroundColor: getGrad(ctx, 'rgba(6,182,212,0.9)', 'rgba(6,182,212,0.15)'), borderRadius: 8, borderWidth: 0 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } }, y: { grid: { color: 'rgba(255,255,255,0.04)' } } } }
  });
}

function renderScatter(s) {
  var data = (s.facilityRanking || []).map(function(f) { return { x: f.count, y: f.satisfaction, label: f.label }; });
  destroyChart('scatter');
  charts.scatter = new Chart(document.getElementById('facilityScatterChart'), {
    type: 'scatter',
    data: { datasets: [{ label: 'المنشآت', data: data, backgroundColor: 'rgba(139,92,246,0.75)', borderColor: '#a78bfa', borderWidth: 1.5, pointRadius: 8, pointHoverRadius: 12 }] },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: { x: { title: { display: true, text: 'عدد الاستبيانات' } }, y: { title: { display: true, text: 'نسبة الرضا %' }, max: 100, min: 0 } },
      plugins: { tooltip: { callbacks: { label: function(c) { return c.raw.label + ' (' + c.raw.x + ' استبيان، ' + c.raw.y + '%)'; } } } }
    }
  });
}

function renderRecentSurveys(s) {
  var tb = document.getElementById('recentSurveysBody');
  if (!tb) return;
  var rows = (s.recentSurveys || []).slice(0, 15);
  if (!rows.length) { tb.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:20px;color:#94a3b8;">لا توجد استبيانات مسجلة في هذه الفترة</td></tr>'; return; }
  tb.innerHTML = rows.map(function(r) {
    var sat = Number(r.satisfaction || 0);
    var col = sat >= 70 ? '#34d399' : sat >= 50 ? '#fbbf24' : '#f87171';
    return '<tr>' +
      '<td dir="ltr" style="text-align:right;color:#94a3b8;">' + (r.date || '—') + '</td>' +
      '<td>' + (r.facility || '—') + '</td>' +
      '<td style="color:#cbd5e1;font-size:0.85rem;">' + (r.category || '—') + '</td>' +
      '<td><strong style="color:' + col + ';font-size:1.05rem;">' + sat + '%</strong></td>' +
      '</tr>';
  }).join('');
}

// ── Targets Progress Table (الـ 60 منشأة: 6 مستشفيات + 54 وحدة) ──
function setTargetsFilter(filter, btn) {
  TARGETS_FILTER = filter;
  if (btn && btn.parentElement) {
    btn.parentElement.querySelectorAll('.filter-pill').forEach(function(b) { b.classList.remove('active'); });
    btn.classList.add('active');
  }
  renderTargetsTable(LAST_SURVEY_DATA, LAST_COMPARE_DATA);
}

function buildFullTargetsRows(s, cmp) {
  var targetsMap = window.FACILITY_TARGETS || window.HOSPITAL_TARGETS || {};
  var actualByCanonical = {};
  var normFn = typeof window.normalizeArabicFacilityName === 'function'
    ? window.normalizeArabicFacilityName
    : function(x) { return String(x || '').trim(); };

  // بناء خريطة البحث التطبيعي للـ 60 منشأة
  var normToCanonical = {};
  Object.keys(targetsMap).forEach(function(k) { normToCanonical[normFn(k)] = k; });

  (s && s.facilityRanking ? s.facilityRanking : []).forEach(function(f) {
    var canon = (window.FACILITY_TARGET_ALIASES && window.FACILITY_TARGET_ALIASES[f.label]) || normToCanonical[normFn(f.label)] || f.label;
    if (!actualByCanonical[canon]) actualByCanonical[canon] = { count: 0, satW: 0, cat: f.cat || '' };
    actualByCanonical[canon].count += (f.count || 0);
    actualByCanonical[canon].satW += (f.satisfaction || 0) * (f.count || 0);
  });

  var rows = Object.keys(targetsMap).map(function(name) {
    var t = targetsMap[name];
    var act = actualByCanonical[name] || { count: 0, satW: 0 };
    var done = act.count || 0;
    var target = t.sample || 0;
    var remaining = Math.max(0, target - done);
    var pct = target > 0 ? Math.min(999, Math.round((done / target) * 100)) : 0;
    var sat = done > 0 ? Math.round(act.satW / done) : null;

    var cmpDiff = null;
    if (cmp && cmp.facilityMap && cmp.facilityMap[name] && sat !== null) {
      cmpDiff = sat - cmp.facilityMap[name].satisfaction;
    }

    var brkNote = '';
    if (t.type === 'hospital' && t.breakdown) {
      brkNote = 'عيادات: ' + (t.breakdown['المستشفيات - العيادات الخارجية'] || 0).toLocaleString('en-US') +
        ' • طوارئ: ' + (t.breakdown['المستشفيات - أقسام الطوارئ'] || 0).toLocaleString('en-US') +
        ' • داخلي: ' + (t.breakdown['المستشفيات - الأقسام الداخلية'] || 0).toLocaleString('en-US');
    }

    return {
      name: name,
      type: t.type || 'unit',
      location: t.location || '—',
      team: t.team ? ('فريق ' + t.team) : (t.type === 'hospital' ? 'فرق المستشفيات' : '—'),
      freq: t.total_monthly || 0,
      quarterTotal: t.quarter_total || null,
      target: target,
      daily: t.daily_avg || 0,
      done: done,
      remaining: remaining,
      pct: pct,
      sat: sat,
      cmpDiff: cmpDiff,
      brkNote: brkNote
    };
  });

  // ترتيب: المستشفيات أولاً ثم الوحدات، حسب نسبة التحقيق تنازلياً ثم المستهدف
  rows.sort(function(a, b) {
    if (a.type !== b.type) return a.type === 'hospital' ? -1 : 1;
    if (b.done !== a.done) return b.done - a.done;
    return b.target - a.target;
  });
  return rows;
}

function renderTargetsTable(s, cmp) {
  var tb = document.getElementById('targetsProgressBody');
  var badge = document.getElementById('targetsPeriodBadge');
  if (badge) badge.textContent = (s && s.period && s.period.name) || CURRENT_PERIOD_CODE;
  if (!tb) return;

  var allRows = buildFullTargetsRows(s, cmp);
  var searchEl = document.getElementById('targetsSearchInput');
  var q = searchEl ? searchEl.value.trim().toLowerCase() : '';

  var filtered = allRows.filter(function(r) {
    if (TARGETS_FILTER === 'hospital' && r.type !== 'hospital') return false;
    if (TARGETS_FILTER === 'unit' && r.type !== 'unit') return false;
    if (TARGETS_FILTER === 'behind' && r.pct >= 50) return false;
    if (TARGETS_FILTER === 'zero' && r.done > 0) return false;
    if (q) {
      var hay = (r.name + ' ' + r.location + ' ' + r.team).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  });

  // تحديث بطاقات KPI للمستهدفات
  var sumGoal = filtered.reduce(function(a, r) { return a + r.target; }, 0);
  var sumDone = filtered.reduce(function(a, r) { return a + r.done; }, 0);
  var overallPct = sumGoal > 0 ? Math.round((sumDone / sumGoal) * 100) : 0;
  var zeroCnt = filtered.filter(function(r) { return r.done === 0; }).length;
  var setT = function(id, v) { var el = document.getElementById(id); if (el) el.innerText = v; };
  setT('tgtKpiGoal', sumGoal.toLocaleString('en-US'));
  setT('tgtKpiDone', sumDone.toLocaleString('en-US'));
  setT('tgtKpiPct', overallPct + '%');
  setT('tgtKpiZero', zeroCnt + ' / ' + filtered.length);

  if (!filtered.length) {
    tb.innerHTML = '<tr><td colspan="10" style="text-align:center;color:#94a3b8;padding:24px;">لا توجد منشآت مطابقة للفلتر المحدد</td></tr>';
    return;
  }

  tb.innerHTML = filtered.map(function(r) {
    var pctBarW = Math.min(100, r.pct);
    var barCol = r.pct >= 80 ? '#10b981' : r.pct >= 40 ? '#f59e0b' : r.done > 0 ? '#ef4444' : '#64748b';
    var satHtml = r.sat === null
      ? '<span style="color:#64748b;">—</span>'
      : '<strong style="color:' + (r.sat >= 70 ? '#34d399' : r.sat >= 50 ? '#fbbf24' : '#f87171') + ';">' + r.sat + '%</strong>';
    var cmpHtml = '<span style="color:#64748b;">—</span>';
    if (r.cmpDiff !== null) {
      if (r.cmpDiff > 0) cmpHtml = '<span style="color:#34d399;font-weight:800;">▲ +' + r.cmpDiff + '%</span>';
      else if (r.cmpDiff < 0) cmpHtml = '<span style="color:#f87171;font-weight:800;">▼ ' + r.cmpDiff + '%</span>';
      else cmpHtml = '<span style="color:#94a3b8;">● 0%</span>';
    }
    var typeTag = r.type === 'hospital' ? '🏥 مستشفى' : '🩺 وحدة/مركز';
    var freqSub = r.type === 'hospital'
      ? '<div style="font-size:0.7rem;color:#94a3b8;">تردد الفترة (10 أيام)</div>'
      : '<div style="font-size:0.7rem;color:#94a3b8;">متوسط شهري' + (r.quarterTotal ? ' (ربع: ' + r.quarterTotal.toLocaleString('en-US') + ')' : '') + '</div>';
    return '<tr>' +
      '<td><strong>' + r.name + '</strong>' + (r.brkNote ? '<div style="font-size:0.72rem;color:#94a3b8;margin-top:3px;">' + r.brkNote + '</div>' : '') + '</td>' +
      '<td style="font-size:0.82rem;color:#cbd5e1;">' + typeTag + '<div style="font-size:0.74rem;color:#94a3b8;">' + r.location + '</div></td>' +
      '<td style="font-size:0.82rem;color:#93c5fd;">' + r.team + '</td>' +
      '<td><strong>' + r.freq.toLocaleString('en-US') + '</strong>' + freqSub + '</td>' +
      '<td><strong>' + r.target.toLocaleString('en-US') + '</strong><div style="font-size:0.7rem;color:#64748b;">يومي: ' + r.daily + '</div></td>' +
      '<td><strong style="color:#6ee7b7;">' + r.done.toLocaleString('en-US') + '</strong></td>' +
      '<td style="color:' + (r.remaining === 0 ? '#34d399' : '#fca5a5') + ';">' + r.remaining.toLocaleString('en-US') + '</td>' +
      '<td><span class="progress-inline-bar"><span class="progress-inline-fill" style="width:' + pctBarW + '%;background:' + barCol + ';"></span></span><strong style="color:' + barCol + ';">' + r.pct + '%</strong></td>' +
      '<td>' + satHtml + '</td>' +
      '<td>' + cmpHtml + '</td>' +
      '</tr>';
  }).join('');
}

// ── 14-17. Teams & Quality ──
function renderTeamMixed(s) {
  var L = (s.teamStats || []).map(function(t) { return t.name; });
  var Count = (s.teamStats || []).map(function(t) { return t.count; });
  var Sat = (s.teamStats || []).map(function(t) { return t.satisfaction; });
  destroyChart('teamMixed');
  var ctx = document.getElementById('teamMixedChart').getContext('2d');
  charts.teamMixed = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: L,
      datasets: [
        { type: 'line', label: 'نسبة الرضا %', data: Sat, borderColor: '#facc15', backgroundColor: 'rgba(250,204,21,0.12)', borderWidth: 3, yAxisID: 'y1', tension: 0.4, fill: true, pointRadius: 6, pointBackgroundColor: '#facc15' },
        { type: 'bar', label: 'إجمالي الاستبيانات', data: Count, backgroundColor: getGrad(ctx, 'rgba(59,130,246,0.85)', 'rgba(59,130,246,0.2)'), borderRadius: 10, yAxisID: 'y' }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
      scales: { x: { grid: { display: false } }, y: { position: 'right', title: { display: true, text: 'العدد' }, grid: { color: 'rgba(255,255,255,0.04)' } }, y1: { position: 'left', max: 100, title: { display: true, text: 'الرضا %' }, grid: { drawOnChartArea: false } } }
    }
  });
  if (L.length) {
    var best = s.teamStats.reduce(function(a, b) { return b.count > a.count ? b : a; });
    setInsight('smartInsightTeam', 'فريق "' + best.name + '" يتصدر الإنتاجية بـ ' + best.count.toLocaleString('en-US') + ' استبيان بنسبة رضا ' + best.satisfaction + '%.', best.satisfaction >= 70 ? 'good' : 'warn');
  }
}

function renderTop3(s) {
  var c = document.getElementById('top3Container');
  var top3 = s.top3Teams || [];
  if (!top3.length) { c.innerHTML = '<p style="padding:40px;text-align:center;color:#94a3b8;">لا توجد بيانات</p>'; return; }
  var em = ['🥇','🥈','🥉'], cl = ['gold','silver','bronze'];
  c.innerHTML = top3.map(function(t, i) {
    return '<div class="medal-card ' + cl[i] + '"><span class="medal-emoji">' + em[i] + '</span>' +
      '<div class="medal-name">فريق أ ' + t.name + '</div>' +
      '<div class="medal-count">' + t.count.toLocaleString('en-US') + '</div>' +
      '<div class="medal-label">استبيان • ' + t.satisfaction + '% رضا</div></div>';
  }).join('');
}

function renderTeamTable(s) {
  var tb = document.querySelector('#teamDetailsTable tbody');
  if (!tb) return;
  var stats = s.teamStats || [];
  if (!stats.length) { tb.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:20px;color:#94a3b8;">لا توجد بيانات</td></tr>'; return; }
  tb.innerHTML = stats.map(function(t) {
    var col = t.satisfaction >= 70 ? '#34d399' : t.satisfaction >= 50 ? '#fbbf24' : '#f87171';
    var fac = Object.keys(t.facilities || {}).length;
    return '<tr>' +
      '<td><strong style="font-size:1rem;">فريق أ ' + t.name + '</strong></td>' +
      '<td><span style="background:rgba(59,130,246,0.18);color:#93c5fd;border:1px solid rgba(59,130,246,0.4);padding:5px 14px;border-radius:20px;font-weight:800;">' + t.count.toLocaleString('en-US') + '</span></td>' +
      '<td><strong style="color:' + col + ';font-size:1.2rem;">' + t.satisfaction + '%</strong></td>' +
      '<td style="color:#94a3b8;">' + fac + ' منشأة</td>' +
      '</tr>';
  }).join('');
}

function renderEmployeeBubble(s) {
  var teamSatMap = {};
  (s.teamStats || []).forEach(function(t) { teamSatMap[t.name] = t.satisfaction; });
  var emps = (s.employeeStats || []).slice(0, 20).map(function(e) {
    var sat = (e.satisfaction !== undefined && e.satisfaction !== null) ? Number(e.satisfaction) : (teamSatMap[e.team] || 0);
    return { x: e.count, y: Math.round(sat), r: Math.max(8, Math.min(32, Math.sqrt(e.count || 1) * 0.7)), label: e.team + ' — ' + e.employee };
  });
  destroyChart('empBubble');
  charts.empBubble = new Chart(document.getElementById('employeeBubbleChart'), {
    type: 'bubble',
    data: { datasets: [{ label: 'الموظفون', data: emps, backgroundColor: 'rgba(139,92,246,0.65)', borderColor: 'rgba(255,255,255,0.3)', borderWidth: 1 }] },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: { x: { title: { display: true, text: 'عدد الاستبيانات' } }, y: { title: { display: true, text: 'نسبة الرضا %' }, max: 100, min: 0 } },
      plugins: { tooltip: { callbacks: { label: function(c) { return c.raw.label + ' | ' + c.raw.x + ' استبيان، ' + c.raw.y + '% رضا'; } } }, legend: { display: false } }
    }
  });
  if (emps.length) {
    var best = emps.reduce(function(a, b) { return (b.y > a.y || (b.y === a.y && b.x > a.x)) ? b : a; });
    setInsight('smartInsightBubble', '"' + best.label + '" يحقق أعلى توازن: ' + best.x + ' استبيان بنسبة رضا ' + best.y + '%.', best.y >= 70 ? 'good' : 'info');
  }
}

function renderTeamsQualityAndNotes(s) {
  var ul = document.getElementById('dynamicTeamsNotesList');
  if (!ul) return;
  var items = [];
  var rep = (s.qualityAlerts && s.qualityAlerts.repeatedNotes) || [];
  if (rep.length) {
    rep.slice(0, 3).forEach(function(r) {
      items.push('<li><span class="note-icon">⚠️</span><span class="note-text">تنبيه جودة إدخال: تكرر النص «' + r.text + '» عدد <strong>' + r.count + ' مرة</strong> في هذه الفترة — يوصى بالمراجعة الميدانية.</span></li>');
    });
  } else {
    items.push('<li><span class="note-icon">✅</span><span class="note-text">جودة الإدخال ممتازة في هذه الفترة — لم تُرصد نصوص ملاحظات مكررة بشكل غير طبيعي.</span></li>');
  }

  var cats = s.noteCatCounts || {};
  var labels = {
    meds: ['💊', 'ملاحظات حول توافر الأدوية والصيدلية'],
    waiting: ['⏱️', 'ملاحظات حول طول الانتظار والحجز والتكدس'],
    security: ['🛡️', 'ملاحظات حول التعامل والاستقبال والأمن'],
    diagnostics: ['🔬', 'ملاحظات حول المعامل والأشعة'],
    praise: ['⭐', 'إشادات إيجابية من المنتفعين']
  };
  Object.keys(labels).forEach(function(k) {
    if (cats[k]) {
      items.push('<li><span class="note-icon">' + labels[k][0] + '</span><span class="note-text">' + labels[k][1] + ': <strong>' + cats[k].toLocaleString('en-US') + ' ملاحظة</strong> مرصودة خلال الفترة.</span></li>');
    }
  });
  ul.innerHTML = items.join('');
}

function setInsight(id, text, type) {
  var el = document.getElementById(id);
  if (!el) return;
  var icon = { good: '✅', warn: '⚠️', danger: '🔴', info: '📌' }[type] || '💡';
  var cls  = { good: 'insight-good', warn: 'insight-warn', danger: 'insight-danger', info: 'insight-info' }[type] || 'insight-info';
  el.className = 'panel-insight ' + cls;
  el.innerHTML = '<span>' + icon + '</span><span>' + text + '</span>';
}

// ═══════════════════════════════════════════════
// LIVE NOTES & OBSERVATIONS SECTION (حسب الفترة)
// ═══════════════════════════════════════════════
var currentFacTypeFilter = 'all';
var currentCatFilter = 'all';

function updateNotesSectionForPeriod(s) {
  ACTIVE_NOTES_DATA = (s && Array.isArray(s.facilityNotes) && s.facilityNotes.length)
    ? s.facilityNotes
    : (window.FACILITY_NOTES_DATA || []);

  var pName = (s && s.period && s.period.name) || CURRENT_PERIOD_CODE;
  var sub = document.getElementById('notesPeriodSubtitle');
  if (sub) sub.textContent = 'تحليل نوعي حي للملاحظات والمقترحات الميدانية — فترة: ' + pName;

  var badge = document.getElementById('notesSurveyCountBadge');
  if (badge) badge.textContent = '📊 تم الفرز من ' + ((s && s.surveyCount) || 0).toLocaleString('en-US') + ' استبيان';

  var sel = document.getElementById('notesFacilitySelect');
  if (sel) {
    var opts = '<option value="all">🏥 عرض جميع المنشآت (' + ACTIVE_NOTES_DATA.length + ' منشأة)</option>';
    ACTIVE_NOTES_DATA.forEach(function(f) {
      opts += '<option value="' + f.name + '">' + f.name + ' (' + f.total_notes + ' ملاحظة)</option>';
    });
    sel.innerHTML = opts;
  }

  var totalNotes = ACTIVE_NOTES_DATA.reduce(function(acc, f) { return acc + (f.total_notes || 0); }, 0);
  var hospCount = ACTIVE_NOTES_DATA.filter(function(f) { return f.name.indexOf('مستشفى') !== -1; }).length;
  var unitCount = ACTIVE_NOTES_DATA.length - hospCount;

  var setTxt = function(id, v) { var el = document.getElementById(id); if (el) el.innerText = v; };
  setTxt('statTotalNotes', totalNotes.toLocaleString('en-US'));
  setTxt('statTotalFacs', ACTIVE_NOTES_DATA.length);
  setTxt('statHospNotesFacs', hospCount);
  setTxt('statUnitNotesFacs', unitCount);

  renderFacilityNotesCards();
}

function setFacTypeFilter(type, btn) {
  currentFacTypeFilter = type;
  if (btn && btn.parentElement) {
    btn.parentElement.querySelectorAll('button').forEach(function(b) { b.classList.remove('active'); });
    btn.classList.add('active');
  }
  renderFacilityNotesCards();
}

function setCatFilter(cat, btn) {
  currentCatFilter = cat;
  if (btn && btn.parentElement) {
    btn.parentElement.querySelectorAll('button').forEach(function(b) { b.classList.remove('active'); });
    btn.classList.add('active');
  }
  renderFacilityNotesCards();
}

function onFacilityDropdownChange() {
  var sel = document.getElementById('notesFacilitySelect');
  var val = sel ? sel.value : 'all';
  renderFacilityNotesCards();
  if (val !== 'all') {
    var targetCard = document.getElementById('fac-card-' + encodeURIComponent(val));
    if (targetCard) targetCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function filterNotesCards() { renderFacilityNotesCards(); }

function renderFacilityNotesCards() {
  var container = document.getElementById('facilityNotesCardsContainer');
  if (!container) return;

  var data = ACTIVE_NOTES_DATA || [];
  var searchInput = document.getElementById('notesSearchInput');
  var query = searchInput ? searchInput.value.trim().toLowerCase() : '';
  var selFac = document.getElementById('notesFacilitySelect');
  var selectedFacName = selFac ? selFac.value : 'all';

  var filtered = data.filter(function(fac) {
    if (selectedFacName !== 'all' && fac.name !== selectedFacName) return false;
    if (currentFacTypeFilter === 'hospital' && fac.name.indexOf('مستشفى') === -1) return false;
    if (currentFacTypeFilter === 'center_unit' && fac.name.indexOf('مستشفى') !== -1) return false;

    if (currentCatFilter !== 'all') {
      var hasCat = (fac.highlights || []).some(function(h) {
        var c = (h.category || '') + ' ' + (h.title || '');
        if (currentCatFilter === 'meds') return /أدوية|صيدلية|علاج/.test(c);
        if (currentCatFilter === 'waiting') return /انتظار|تكدس|مواعيد|حجز/.test(c);
        if (currentCatFilter === 'diagnostics') return /أشعة|معمل|معامل|فحوص/.test(c);
        if (currentCatFilter === 'security') return /أمن|تعامل|استقبال/.test(c);
        if (currentCatFilter === 'praise') return /إشاد|تميز/.test(c);
        return false;
      });
      if (!hasCat) return false;
    }

    if (query) {
      var inName = (fac.name || '').toLowerCase().indexOf(query) !== -1;
      var inH = (fac.highlights || []).some(function(h) { return ((h.title || '') + ' ' + (h.text || '') + ' ' + (h.category || '')).toLowerCase().indexOf(query) !== -1; });
      var inR = (fac.raw_notes || []).some(function(r) { return (r.text || '').toLowerCase().indexOf(query) !== -1; });
      if (!inName && !inH && !inR) return false;
    }
    return true;
  });

  if (!filtered.length) {
    container.innerHTML = '<div style="text-align:center;padding:50px 20px;background:rgba(15,23,42,0.6);border-radius:16px;border:1px solid rgba(255,255,255,0.08);"><div style="font-size:3rem;margin-bottom:12px;">🔍</div><h3 style="color:#f8fafc;font-size:1.15rem;margin-bottom:6px;">لا توجد ملاحظات مطابقة للفلاتر الحالية</h3><p style="color:#94a3b8;font-size:0.88rem;">جرّب تغيير البحث أو اختيار فترة أخرى.</p></div>';
    return;
  }

  var renderCardHtml = function(fac, idx) {
    var isHosp = fac.name.indexOf('مستشفى') !== -1;
    var facIcon = isHosp ? '🏥' : (fac.isRegionGroup ? '📍' : (fac.name.indexOf('مركز') !== -1 ? '🏢' : '🩺'));
    var encodedId = 'fac-card-' + encodeURIComponent(fac.name);
    var drawerId = 'raw-drawer-' + idx;
    var btnId = 'raw-btn-' + idx;

    var rawBubbles = (fac.raw_notes || []).map(function(r) {
      return '<div class="raw-note-bubble">' +
        '<div class="raw-cat-tag"><span>' + (r.icon || '📝') + '</span> ' + r.category +
          (r.unitName ? ' • <strong style="color:#93c5fd;">' + r.unitName + '</strong>' : '') +
          (r.date ? ' • ' + r.date : '') +
        '</div>' +
        '<div style="color:#f1f5f9;font-weight:500;">« ' + r.text + ' »</div>' +
      '</div>';
    }).join('');

    var metaHtml = fac.isRegionGroup
      ? '<span>عدد الوحدات: <strong>' + fac.unitsCount + '</strong></span><span>•</span><span>' + (fac.surveys || 0).toLocaleString('en-US') + ' استبيان</span>' +
        (fac.satisfaction ? '<span>•</span><span style="color:#93c5fd;">رضا ' + fac.satisfaction + '%</span>' : '')
      : '<span>' + (fac.type || '') + '</span><span>•</span><span>القطاع ' + (fac.sector || '') + '</span><span>•</span><span>' + (fac.surveys || 0).toLocaleString('en-US') + ' استبيان</span>' +
        (fac.satisfaction ? '<span>•</span><span style="color:#93c5fd;">رضا ' + fac.satisfaction + '%</span>' : '');

    var unitsChipsHtml = (fac.isRegionGroup && fac.unitNames && fac.unitNames.length)
      ? '<div class="region-units-chips">' + fac.unitNames.map(function(u) {
          return '<span class="region-unit-chip">' + u.name + ' <small>(' + u.notes + ')</small></span>';
        }).join('') + '</div>'
      : '';

    return '<div class="facility-card-item calm-note-card" id="' + encodedId + '">' +
      '<div>' +
        '<div class="facility-card-top">' +
          '<div class="fac-title-group">' +
            '<div class="fac-avatar">' + facIcon + '</div>' +
            '<div>' +
              '<h2 class="fac-name">' + fac.name + '</h2>' +
              '<div class="fac-meta">' + metaHtml + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="fac-badge-group">' +
            '<span class="calm-notes-count">📝 ' + (fac.total_notes || 0).toLocaleString('en-US') + ' ملاحظة</span>' +
          '</div>' +
        '</div>' +
        unitsChipsHtml +
        '<div class="calm-highlights-list">' +
          (fac.highlights || []).map(function(h) {
            var tone = h.severity === 'high' ? 'tone-high' : (h.severity === 'positive' ? 'tone-pos' : 'tone-med');
            return '<div class="calm-highlight-row ' + tone + '">' +
              '<div class="calm-hl-head"><span class="calm-hl-title">' + (h.icon || '📌') + ' ' + h.title + '</span></div>' +
              '<p class="calm-hl-quote">« ' + h.text + ' »</p>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div>' +
        '<div class="calm-card-footer">' +
          '<button class="raw-toggle-btn calm-toggle-btn" id="' + btnId + '" onclick="toggleRawNotes(\'' + btnId + '\', \'' + drawerId + '\')">' +
            '<span>👁️ استعراض أحدث الملاحظات (' + (fac.raw_notes || []).length + ')</span><span style="font-size:0.72rem;">▼</span>' +
          '</button>' +
        '</div>' +
        '<div class="raw-notes-drawer" id="' + drawerId + '">' +
          '<div class="calm-drawer-title">أحدث الملاحظات المسجلة من المنتفعين في الفترة:</div>' +
          '<div class="raw-notes-grid">' + rawBubbles + '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  };

  var hospitalsList = filtered.filter(function(f) { return f.name.indexOf('مستشفى') !== -1; });
  var unitsList = filtered.filter(function(f) { return f.name.indexOf('مستشفى') === -1; });

  // تجميع الوحدات حسب المنطقة إذا لم يبحث المستخدم عن وحدة بعينها
  var regionCards = [];
  if (unitsList.length > 0 && selectedFacName === 'all') {
    var regMap = {};
    unitsList.forEach(function(u) {
      var reg = (u.location && u.location !== 'غير محدد') ? u.location : 'مناطق أخرى';
      if (!regMap[reg]) {
        regMap[reg] = {
          isRegionGroup: true,
          name: 'منطقة ' + reg,
          location: reg,
          unitsCount: 0,
          unitNames: [],
          surveys: 0,
          satW: 0,
          total_notes: 0,
          catBuckets: {},
          raw_notes: []
        };
      }
      var rg = regMap[reg];
      rg.unitsCount++;
      rg.unitNames.push({ name: u.name, notes: u.total_notes || 0 });
      rg.surveys += (u.surveys || 0);
      rg.satW += (u.satisfaction || 0) * (u.surveys || 0);
      rg.total_notes += (u.total_notes || 0);

      (u.highlights || []).forEach(function(h) {
        var cntMatch = String(h.title || '').match(/\((\d+)/);
        var cnt = cntMatch ? parseInt(cntMatch[1], 10) : 1;
        var key = h.category || 'عام';
        if (!rg.catBuckets[key]) {
          rg.catBuckets[key] = { category: key, icon: h.icon || '📌', severity: h.severity || 'medium', count: 0, sample: h.text || '' };
        }
        rg.catBuckets[key].count += cnt;
      });

      (u.raw_notes || []).forEach(function(rn) {
        if (rg.raw_notes.length < 18) {
          rg.raw_notes.push({ category: rn.category, icon: rn.icon, text: rn.text, date: rn.date, unitName: u.name });
        }
      });
    });

    regionCards = Object.keys(regMap).map(function(k) {
      var rg = regMap[k];
      var bks = Object.keys(rg.catBuckets).map(function(bk) { return rg.catBuckets[bk]; }).sort(function(a, b) { return b.count - a.count; });
      return {
        isRegionGroup: true,
        name: rg.name,
        unitsCount: rg.unitsCount,
        unitNames: rg.unitNames.sort(function(a, b) { return b.notes - a.notes; }),
        surveys: rg.surveys,
        satisfaction: rg.surveys ? Math.round(rg.satW / rg.surveys) : 0,
        total_notes: rg.total_notes,
        highlights: bks.slice(0, 4).map(function(b) {
          return { category: b.category, icon: b.icon, severity: b.severity, title: b.category + ' (' + b.count + ' ملاحظة)', text: b.sample };
        }),
        raw_notes: rg.raw_notes
      };
    }).sort(function(a, b) { return b.total_notes - a.total_notes; });
  } else {
    regionCards = unitsList;
  }

  var outHtml = '';
  var idxCounter = 0;

  if (hospitalsList.length > 0) {
    outHtml += '<div class="notes-group-heading"><span>🏥 المستشفيات (كل مستشفى على حدة — ' + hospitalsList.length + ')</span></div>';
    outHtml += '<div class="notes-cards-grid">' + hospitalsList.map(function(f) { return renderCardHtml(f, idxCounter++); }).join('') + '</div>';
  }

  if (regionCards.length > 0) {
    var unitsTitle = selectedFacName === 'all'
      ? '🩺 وحدات ومراكز الرعاية الأولية حسب المنطقة (' + regionCards.length + ' مناطق • ' + unitsList.length + ' وحدة)'
      : '🩺 الوحدة / المركز المختار';
    outHtml += '<div class="notes-group-heading" style="margin-top:26px;"><span>' + unitsTitle + '</span></div>';
    outHtml += '<div class="notes-cards-grid">' + regionCards.map(function(f) { return renderCardHtml(f, idxCounter++); }).join('') + '</div>';
  }

  container.innerHTML = outHtml;
}

function toggleRawNotes(btnId, drawerId) {
  var drawer = document.getElementById(drawerId);
  var btn = document.getElementById(btnId);
  if (!drawer || !btn) return;
  var isOpen = drawer.classList.contains('open');
  drawer.classList.toggle('open', !isOpen);
  btn.querySelector('span:first-child').innerText = isOpen
    ? btn.querySelector('span:first-child').innerText.replace('إخفاء', 'عرض')
    : btn.querySelector('span:first-child').innerText.replace('عرض', 'إخفاء');
  btn.querySelector('span:last-child').innerText = isOpen ? '▼' : '▲';
}

// ═══════════════════════════════════════════════
// EXPORT REPORTS (UTF-8 BOM Excel CSV — Period Scoped)
// ═══════════════════════════════════════════════
function csvEscapeCell(val) {
  var str = val === null || val === undefined ? '' : String(val);
  return /[",\r\n]/.test(str) ? '"' + str.replace(/"/g, '""') + '"' : str;
}

function downloadCSV(filename, rows) {
  try {
    var csvContent = '\uFEFF' + rows.map(function(row) { return row.map(csvEscapeCell).join(','); }).join('\r\n');
    var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
  } catch (e) {
    console.error('CSV export error:', e);
    showDashBanner('❌ تعذر تصدير الملف: ' + e.message, 'error');
  }
}

function getTodayStamp() {
  var d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function exportSurveyReportCSV() {
  if (!LAST_SURVEY_DATA) return;
  var s = LAST_SURVEY_DATA;
  var pName = (s.period && s.period.name) || CURRENT_PERIOD_CODE;
  var rows = [
    ['تقرير مؤشرات رضا المنتفعين — الهيئة العامة للتأمين الصحي الشامل (فرع الأقصر)'],
    ['الفترة', pName],
    ['تاريخ التصدير', new Date().toLocaleString('ar-EG')],
    [],
    ['المؤشرات الرئيسية (KPIs)', 'القيمة'],
    ['إجمالي الاستبيانات المنجزة', s.surveyCount || 0],
    ['متوسط نسبة الرضا (%)', (s.avgSatisfaction || 0) + '%'],
    ['مؤشر التوصية (NPS)', s.npsScore || 0],
    ['المنشآت الصحية المغطاة', s.coveredFacilities || 0],
    [],
    ['ترتيب المنشآت الصحية', 'التصنيف', 'عدد الاستبيانات', 'نسبة الرضا (%)']
  ];
  (s.facilityRanking || []).forEach(function(f) { rows.push([f.label || '', f.cat || '', f.count || 0, (f.satisfaction || 0) + '%']); });
  rows.push([], ['تحليل أسئلة الاستبيان', 'الإجمالي', 'راضٍ جداً', 'راضٍ', 'غير راضٍ', 'نعم', 'لا']);
  (s.questionAnalysis || []).forEach(function(q) { rows.push([q.text || '', q.total || 0, q.satisfied_very || 0, q.satisfied || 0, q.unsatisfied || 0, q.yes || 0, q.no || 0]); });
  downloadCSV('UHIA_Report_' + CURRENT_PERIOD_CODE + '_' + getTodayStamp() + '.csv', rows);
}

function exportTargetsCSV() {
  if (!LAST_SURVEY_DATA) return;
  var s = LAST_SURVEY_DATA;
  var full = buildFullTargetsRows(s, LAST_COMPARE_DATA);
  var rows = [
    ['تقرير متابعة تحقيق المستهدف (10%) للـ 60 منشأة — ' + ((s.period && s.period.name) || CURRENT_PERIOD_CODE)],
    ['المنشأة', 'النوع', 'المركز', 'الفريق', 'التردد', 'المستهدف (10%)', 'المتوسط اليومي', 'المُنجز بالفترة', 'المتبقي', 'نسبة التحقيق %', 'نسبة الرضا %', 'تفصيل الأقسام']
  ];
  full.forEach(function(r) {
    rows.push([
      r.name,
      r.type === 'hospital' ? 'مستشفى' : 'وحدة/مركز رعاية أولية',
      r.location,
      r.team,
      r.freq,
      r.target,
      r.daily,
      r.done,
      r.remaining,
      r.pct + '%',
      r.sat !== null ? r.sat + '%' : '—',
      r.brkNote || ''
    ]);
  });
  downloadCSV('UHIA_Targets_60Facilities_' + CURRENT_PERIOD_CODE + '_' + getTodayStamp() + '.csv', rows);
}

function exportTeamsCSV() {
  if (!LAST_SURVEY_DATA) return;
  var s = LAST_SURVEY_DATA;
  var rows = [
    ['تقرير أداء الفرق والموظفين — ' + ((s.period && s.period.name) || CURRENT_PERIOD_CODE)],
    ['اسم الفريق', 'إجمالي الاستبيانات', 'نسبة الرضا (%)', 'عدد المنشآت المغطاة']
  ];
  (s.teamStats || []).forEach(function(t) { rows.push([t.name || '', t.count || 0, (t.satisfaction || 0) + '%', Object.keys(t.facilities || {}).length]); });
  rows.push([], ['الفريق', 'الموظف', 'عدد الاستبيانات', 'نسبة الرضا (%)']);
  (s.employeeStats || []).forEach(function(e) { rows.push([e.team || '', e.employee || '', e.count || 0, (e.satisfaction || 0) + '%']); });
  downloadCSV('UHIA_Teams_' + CURRENT_PERIOD_CODE + '_' + getTodayStamp() + '.csv', rows);
}

function exportNotesCSV() {
  if (!ACTIVE_NOTES_DATA.length) return;
  var rows = [['اسم المنشأة', 'النوع', 'القطاع', 'عدد الاستبيانات', 'إجمالي الملاحظات', 'أبرز المحاور', 'الملاحظات الأصلية']];
  ACTIVE_NOTES_DATA.forEach(function(f) {
    var h = (f.highlights || []).map(function(x) { return x.category + ': ' + x.title; }).join(' | ');
    var r = (f.raw_notes || []).map(function(x) { return '[' + x.category + '] ' + x.text; }).join(' | ');
    rows.push([f.name || '', f.type || '', f.sector || '', f.surveys || 0, f.total_notes || 0, h, r]);
  });
  downloadCSV('UHIA_Notes_' + CURRENT_PERIOD_CODE + '_' + getTodayStamp() + '.csv', rows);
}
