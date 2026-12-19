// ================================================================
// UHIA Luxor System v6.0 — Frontend Survey Logic
// دعم الكورترات (اختيار الفترة اختياري) + حفظ الجلسة + Offline Queue
// ================================================================

var SESSION_KEY = 'uhia_field_session_v6';
var OFFLINE_QUEUE_KEY = 'uhia_offline_queue_v6';

var APP = {
  step: 1,
  periodCode: window.DEFAULT_PERIOD_CODE || 'Q4_2026',
  periodName: 'الربع الرابع 2026 (أكتوبر - نوفمبر - ديسمبر)',
  periods: Array.isArray(window.DEFAULT_PERIODS) ? window.DEFAULT_PERIODS.slice() : [],
  teamName: '',
  employeeNumber: '',
  sector: '',
  category: '',
  providerCode: '',
  providerName: '',
  location: '',
  surveyAnswers: {},
  isSubmitting: false
};

var STEP_PCT   = { '1':16, '2':33, '3':50, '4':66, '5':83, '6':100, 'ok':100 };
var STEP_LABEL = {
  '1': 'الفريق',
  '2': 'رقم الموظف',
  '3': 'القطاع',
  '4': 'نوع المنشأة',
  '5': 'اختيار المنشأة',
  '6': 'الاستبيان',
  'ok': 'تم بنجاح ✅'
};

var toastTimer = null;

// ─── Init ───
document.addEventListener('DOMContentLoaded', initApp);

function initApp() {
  try {
    var teamSelect = document.getElementById('teamSelect');
    if (teamSelect && Array.isArray(window.TEAMS)) {
      window.TEAMS.forEach(function(team) {
        var opt = document.createElement('option');
        opt.value = team;
        opt.textContent = team;
        teamSelect.appendChild(opt);
      });
    }
    renderSectors();
    populatePeriodsDropdown(APP.periods);
    fetchPeriodsFromServer();
    restoreSavedSessionBanner();
    updateOfflineQueueUI();

    window.addEventListener('online', function() {
      showToast('🌐 عاد الاتصال بالإنترنت — جارٍ مزامنة الاستبيانات المحفوظة...', 'info');
      flushOfflineQueue(false);
    });
  } catch (e) {
    console.error('initApp error:', e);
  }
}

// ─── Toast Notification ───
function showToast(msg, type) {
  var el = document.getElementById('appToast');
  if (!el) return;
  el.textContent = msg;
  el.className = 'app-toast show' + (type === 'error' ? ' is-error' : type === 'warn' ? ' is-warn' : type === 'success' ? ' is-success' : '');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function() { el.classList.remove('show'); }, 4500);
}

// ─── Periods (Optional Selection — Active Period is Default) ───
function fetchPeriodsFromServer() {
  if (!window.SCRIPT_URL) return;
  fetch(window.SCRIPT_URL + '?action=getPeriods')
    .then(function(r) { return r.ok ? r.json() : null; })
    .then(function(res) {
      if (res && res.success && Array.isArray(res.periods) && res.periods.length > 0) {
        var cleanPeriods = res.periods.filter(function(p) { return p.periodCode !== 'الربع_الجديد_2026_2027'; });
        if (cleanPeriods.length > 0) res.periods = cleanPeriods;
        APP.periods = res.periods;
        populatePeriodsDropdown(res.periods);
      }
    })
    .catch(function() { /* نعتمد على DEFAULT_PERIODS بصمت */ });
}

function populatePeriodsDropdown(periods) {
  var sel = document.getElementById('periodSelect');
  if (!sel || !Array.isArray(periods)) return;
  sel.innerHTML = '';

  var defaultP = periods.find(function(p) { return p.isDefault && !p.isClosed; })
    || periods.find(function(p) { return !p.isClosed; })
    || periods[0];

  if (defaultP) {
    APP.periodCode = defaultP.periodCode;
    APP.periodName = defaultP.periodName || defaultP.periodCode;
  }

  periods.forEach(function(p) {
    var opt = document.createElement('option');
    opt.value = p.periodCode;
    opt.textContent = (p.isClosed ? '🔒 ' : '🟢 ') + (p.periodName || p.periodCode) + (p.isClosed ? ' (مغلقة)' : ' (نشطة)');
    if (p.isClosed) opt.disabled = true;
    if (p.periodCode === APP.periodCode) opt.selected = true;
    sel.appendChild(opt);
  });

  syncPeriodLabelsUI();
}

function toggleOptionalPeriodSelect() {
  var wrap = document.getElementById('optionalPeriodWrap');
  var btn = document.getElementById('togglePeriodBtn');
  if (!wrap) return;
  var show = wrap.style.display === 'none';
  wrap.style.display = show ? 'block' : 'none';
  if (btn) btn.textContent = show ? 'إخفاء' : 'تغيير الفترة (اختياري)';
}

function onPeriodSelectChange() {
  var sel = document.getElementById('periodSelect');
  if (!sel || !sel.value) return;
  var p = APP.periods.find(function(x) { return x.periodCode === sel.value; });
  if (p && !p.isClosed) {
    APP.periodCode = p.periodCode;
    APP.periodName = p.periodName || p.periodCode;
    syncPeriodLabelsUI();
    showToast('📅 تم تحديد الفترة: ' + APP.periodName, 'success');
  }
}

function syncPeriodLabelsUI() {
  var headerLbl = document.getElementById('activePeriodHeaderLabel');
  var dispLbl = document.getElementById('selectedPeriodDisplay');
  if (headerLbl) headerLbl.textContent = APP.periodName;
  if (dispLbl) dispLbl.textContent = APP.periodName;
}

// ─── Saved Session Helpers (تسريع الإدخال الميداني) ───
function saveFieldSession() {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({
      teamName: APP.teamName,
      employeeNumber: APP.employeeNumber
    }));
  } catch (e) {}
}

function restoreSavedSessionBanner() {
  try {
    var raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return;
    var s = JSON.parse(raw);
    if (s && s.teamName && s.employeeNumber) {
      var banner = document.getElementById('savedSessionBanner');
      var txt = document.getElementById('savedSessionText');
      if (banner && txt) {
        txt.textContent = '👤 الجلسة المحفوظة: فريق ' + s.teamName + ' — ' + s.employeeNumber;
        banner.style.display = 'flex';
      }
      var teamSel = document.getElementById('teamSelect');
      if (teamSel) teamSel.value = s.teamName;
    }
  } catch (e) {}
}

function continueSavedSession() {
  try {
    var raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return;
    var s = JSON.parse(raw);
    if (s && s.teamName && s.employeeNumber) {
      APP.teamName = s.teamName;
      APP.employeeNumber = s.employeeNumber;
      populateEmployeeOptions(s.teamName);
      var empSel = document.getElementById('employeeSelect');
      if (empSel) empSel.value = s.employeeNumber;
      goStep(3);
    }
  } catch (e) {}
}

function populateEmployeeOptions(team) {
  var empSelect = document.getElementById('employeeSelect');
  if (!empSelect) return;
  empSelect.innerHTML = '<option value="">— اختر الموظف —</option>';
  if (team === 'عبد الرحمن') {
    empSelect.innerHTML += '<option value="جمال">1 - جمال</option>';
    empSelect.innerHTML += '<option value="فتون">2 - فتون</option>';
    empSelect.innerHTML += '<option value="عبدالرحمن">3 - عبدالرحمن</option>';
    empSelect.innerHTML += '<option value="احمد">4 - احمد</option>';
    empSelect.innerHTML += '<option value="هشام">5 - هشام</option>';
    empSelect.innerHTML += '<option value="هاني عبد الجواد">6 - هاني عبد الجواد</option>';
    empSelect.innerHTML += '<option value="هاني">7 - هاني</option>';
  } else {
    empSelect.innerHTML += '<option value="1">موظف رقم 1</option>';
    empSelect.innerHTML += '<option value="2">موظف رقم 2</option>';
    empSelect.innerHTML += '<option value="3">موظف رقم 3</option>';
  }
}

// ─── Navigation ───
function goStep(n) {
  document.querySelectorAll('.step').forEach(function(s) { s.classList.remove('active'); });
  var targetId = (n === 'ok') ? 'stepOk' : (n === 6 ? 'step6survey' : 'step' + n);
  var el = document.getElementById(targetId);
  if (el) el.classList.add('active');

  var pct = STEP_PCT[String(n)] || 16;
  document.getElementById('progressBar').style.width = pct + '%';
  document.getElementById('progressGlow').style.width = pct + '%';
  document.getElementById('stepLabel').textContent = STEP_LABEL[String(n)] || '';
  document.getElementById('stepBadge').textContent = (n === 'ok') ? '✅' : n + ' / 6';

  window.scrollTo({ top: 0, behavior: 'smooth' });
  APP.step = n;
}

// ─── Step 1 & 2: Team and Employee ───
function goStep2() {
  var team = document.getElementById('teamSelect').value;
  var errEl = document.getElementById('err-team');
  var selEl = document.getElementById('teamSelect');

  if (!team) {
    selEl.classList.add('error');
    errEl.textContent = 'الرجاء اختيار الفريق أولاً';
    selEl.focus();
    return;
  }
  selEl.classList.remove('error');
  errEl.textContent = '';
  APP.teamName = team;
  populateEmployeeOptions(team);
  goStep(2);
}

function goStep3() {
  var empNo = document.getElementById('employeeSelect').value;
  var errEl = document.getElementById('err-employee');
  var selEl = document.getElementById('employeeSelect');

  if (!empNo) {
    selEl.classList.add('error');
    errEl.textContent = 'الرجاء اختيار الموظف';
    selEl.focus();
    return;
  }
  selEl.classList.remove('error');
  errEl.textContent = '';
  APP.employeeNumber = empNo;
  saveFieldSession();
  goStep(3);
}

// ─── Step 3: Sector ───
function renderSectors() {
  var grid = document.getElementById('sectorGrid');
  if (!grid) return;
  grid.innerHTML = '';
  Object.keys(STATIC_DATA.sectors).forEach(function(sec) {
    var meta = (typeof SECTOR_META !== 'undefined' && SECTOR_META[sec]) || { icon: '🏥' };
    var d = document.createElement('div');
    d.className = 'selection-card';
    d.setAttribute('role', 'button');
    d.setAttribute('tabindex', '0');
    d.innerHTML = '<span class="icon">' + meta.icon + '</span><span class="title">' + sec + '</span>';
    d.onclick = function() { selectSector(sec, d); };
    d.onkeydown = function(e) { if (e.key === 'Enter') selectSector(sec, d); };
    grid.appendChild(d);
  });
}

function selectSector(sec, el) {
  document.querySelectorAll('#sectorGrid .selection-card').forEach(function(c) { c.classList.remove('selected'); });
  el.classList.add('selected');
  APP.sector = sec;
  setTimeout(function() {
    renderCategories(sec);
    goStep(4);
  }, 180);
}

// ─── Step 4: Category ───
function renderCategories(sec) {
  var grid = document.getElementById('categoryGrid');
  if (!grid) return;
  grid.innerHTML = '';
  (STATIC_DATA.sectors[sec] || []).forEach(function(cat) {
    var meta = (typeof CATEGORY_META !== 'undefined' && CATEGORY_META[cat]) || { icon: '📁' };
    var d = document.createElement('div');
    d.className = 'selection-card';
    d.setAttribute('role', 'button');
    d.setAttribute('tabindex', '0');
    d.innerHTML = '<span class="icon">' + meta.icon + '</span><span class="title">' + cat + '</span>';
    d.onclick = function() { selectCategory(cat, d); };
    d.onkeydown = function(e) { if (e.key === 'Enter') selectCategory(cat, d); };
    grid.appendChild(d);
  });
}

function selectCategory(cat, el) {
  document.querySelectorAll('#categoryGrid .selection-card').forEach(function(c) { c.classList.remove('selected'); });
  el.classList.add('selected');
  APP.category = cat;
  setTimeout(function() {
    renderProviders(STATIC_DATA.providers[cat] || []);
    goStep(5);
  }, 180);
}

// ─── Step 5: Provider ───
function renderProviders(list) {
  var sel = document.getElementById('providerSelect');
  sel.innerHTML = '<option value="">— اختر المنشأة —</option>';
  list.forEach(function(p) {
    var o = document.createElement('option');
    o.value = p.code;
    o.textContent = p.name + (p.location ? ' (' + p.location + ')' : '');
    o.dataset.name = p.name;
    o.dataset.loc  = p.location || '';
    sel.appendChild(o);
  });
  document.getElementById('actionBtns').style.display = 'none';
}

function providerChanged() {
  var sel = document.getElementById('providerSelect');
  var opt = sel.options[sel.selectedIndex];
  if (sel.value) {
    APP.providerCode = sel.value;
    APP.providerName = opt.dataset.name;
    APP.location     = opt.dataset.loc;
    document.getElementById('actionBtns').style.display = 'block';
  } else {
    document.getElementById('actionBtns').style.display = 'none';
  }
}

// ─── Step 6: Survey Questions ───
function goSurvey() {
  APP.surveyAnswers = {};
  var container = document.getElementById('surveyQuestions');
  container.innerHTML = '';

  var sharedQs = STATIC_DATA.questions.shared || [];
  var specQs   = (STATIC_DATA.questions.specific || {})[APP.category] || [];

  var infoBox = document.createElement('div');
  infoBox.className = 'survey-info-box';
  infoBox.innerHTML =
    '<div class="sib-row"><span class="sib-label">الفترة</span><span class="sib-val" style="color:#6ee7b7">' + APP.periodName + '</span></div>' +
    '<div class="sib-row"><span class="sib-label">الفريق</span><span class="sib-val">' + APP.teamName + '</span></div>' +
    '<div class="sib-row"><span class="sib-label">الموظف</span><span class="sib-val">' + APP.employeeNumber + '</span></div>' +
    '<div class="sib-row"><span class="sib-label">التصنيف</span><span class="sib-val">' + APP.category + '</span></div>' +
    '<div class="sib-row"><span class="sib-label">المنشأة</span><span class="sib-val">' + APP.providerName + '</span></div>';
  container.appendChild(infoBox);

  container.appendChild(buildSectionTitle('📋 الأسئلة العامة الموحدة'));
  sharedQs.forEach(function(q) { container.appendChild(buildQuestion(q)); });

  if (specQs.length > 0) {
    container.appendChild(buildSectionTitle('🎯 أسئلة متخصصة — ' + APP.category));
    specQs.forEach(function(q) { container.appendChild(buildQuestion(q)); });
  }

  var finalQs = STATIC_DATA.questions.final || [];
  if (finalQs.length > 0) {
    container.appendChild(buildSectionTitle('🌟 التقييم العام'));
    finalQs.forEach(function(q) { container.appendChild(buildQuestion(q)); });
  }

  renderDynamicFacilityNotes(APP.providerName);
  loadFacilityTargetAndCount();

  var btn = document.getElementById('surveyBtn');
  if (btn) btn.disabled = false;
  APP.isSubmitting = false;

  goStep(6);
}

function loadFacilityTargetAndCount() {
  var statsBoard = document.getElementById('statsBoard');
  var cardTotal  = document.getElementById('cardStatTotal');
  var cardSample = document.getElementById('cardStatSample');
  var statDone   = document.getElementById('statDone');

  statsBoard.style.display = 'grid';
  statDone.innerHTML = '<span class="spinner-small"></span>';

  var resolved = (typeof window.getFacilityTarget === 'function')
    ? window.getFacilityTarget(APP.providerName, APP.category)
    : null;
  var targetSample = resolved ? resolved.sample : null;
  var totalMonthly = resolved ? resolved.total_monthly : null;

  if (resolved && targetSample !== null) {
    var freqLblEl = cardTotal.querySelector('.stat-label');
    if (freqLblEl) {
      freqLblEl.textContent = (resolved.entry && resolved.entry.type === 'hospital')
        ? 'التردد الفعلي للقسم'
        : 'متوسط التردد الشهري';
    }
    document.getElementById('statTotal').textContent = Number(totalMonthly || 0).toLocaleString('en-US');
    document.getElementById('statSample').textContent = Number(targetSample).toLocaleString('en-US');
    cardTotal.style.display = 'flex';
    cardSample.style.display = 'flex';
    statsBoard.style.gridTemplateColumns = 'repeat(3, 1fr)';
  } else {
    cardTotal.style.display = 'none';
    cardSample.style.display = 'none';
    statsBoard.style.gridTemplateColumns = '1fr';
  }

  var countPayload = {
    action: 'getCounts',
    periodCode: APP.periodCode,
    providerName: APP.providerName,
    category: APP.category
  };
  fetch(SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(countPayload)
  })
  .then(function(r) { return r.json(); })
  .then(function(res) {
    if (res && res.success) {
      var doneNum = Number(res.count || 0);
      if (targetSample && targetSample > 0) {
        var pct = Math.min(999, Math.round((doneNum / targetSample) * 100));
        statDone.textContent = doneNum.toLocaleString('en-US') + ' (' + pct + '%)';
      } else {
        statDone.textContent = doneNum.toLocaleString('en-US');
      }
    } else {
      statDone.textContent = '—';
    }
  })
  .catch(function() { statDone.textContent = '—'; });
}

function renderDynamicFacilityNotes(providerName) {
  var notesBox = document.getElementById('notesHighlightSection');
  var tagsGrid = document.getElementById('notesTagsGrid');
  var summaryItems = document.getElementById('successSummaryItems');
  var summaryTitle = document.querySelector('#successNotesSummary h3');

  var facNotes = null;
  if (typeof window.FACILITY_NOTES_DATA !== 'undefined' && Array.isArray(window.FACILITY_NOTES_DATA)) {
    facNotes = window.FACILITY_NOTES_DATA.find(function(f) { return f.name === providerName; });
  }

  if (facNotes && Array.isArray(facNotes.highlights) && facNotes.highlights.length > 0) {
    if (tagsGrid) {
      tagsGrid.innerHTML = facNotes.highlights.slice(0, 5).map(function(h) {
        var cls = h.severity === 'high' ? 'red' : (h.severity === 'positive' ? 'green' : 'orange');
        return '<span class="note-tag ' + cls + '">' + (h.icon || '📌') + ' ' + h.title + '</span>';
      }).join('');
    }
    if (notesBox) notesBox.style.display = 'block';

    if (summaryTitle) summaryTitle.textContent = '📊 أبرز ملاحظات المنتفعين في ' + providerName;
    if (summaryItems) {
      summaryItems.innerHTML = facNotes.highlights.slice(0, 4).map(function(h) {
        var cls = h.severity === 'high' ? 'red' : (h.severity === 'positive' ? 'green' : 'orange');
        return '<div class="summary-item ' + cls + '">' +
          '<span class="summary-icon">' + (h.icon || '📝') + '</span>' +
          '<div><strong>' + h.title + '</strong><small>' + (h.text || h.category) + '</small></div>' +
        '</div>';
      }).join('');
    }
  } else {
    if (notesBox) notesBox.style.display = 'none';
    if (summaryTitle) summaryTitle.textContent = '📊 أبرز محاور التقييم الميداني — ' + (providerName || 'فرع الأقصر');
  }
}

function buildSectionTitle(text) {
  var div = document.createElement('div');
  div.className = 'section-title';
  div.textContent = text;
  return div;
}

function buildQuestion(q) {
  var w = document.createElement('div');
  w.className = 'q-block';
  w.id = 'qwrap_' + q.code;

  var reqMark = q.type === 'textarea' ? '' : ' <span class="q-req">*</span>';
  var html = '<div class="q-text">' + q.text + reqMark + '</div>';
  if (q.hint) html += '<div class="q-hint">💡 ' + q.hint + '</div>';

  if (q.type === 'rating3') {
    var icons   = ['😊', '🙂', '😞'];
    var classes = ['opt-great', 'opt-good', 'opt-bad'];
    html += '<div class="rating3-wrap">';
    q.options.forEach(function(o, i) {
      html += '<div class="rating3-btn ' + classes[i] + '" onclick="selR(\'' + q.code + '\',this,\'' + o + '\')" role="button" tabindex="0">' +
        '<span class="r3-icon">' + icons[i] + '</span>' +
        '<span class="r3-label">' + o + '</span>' +
        '</div>';
    });
    html += '</div>';
  } else if (q.type === 'yesno') {
    html += '<div class="yesno-wrap">' +
      '<div class="yesno-btn yes" onclick="selR(\'' + q.code + '\',this,\'نعم\')" role="button" tabindex="0">✅ نعم</div>' +
      '<div class="yesno-btn no"  onclick="selR(\'' + q.code + '\',this,\'لا\')" role="button" tabindex="0">❌ لا</div>' +
      '</div>';
  } else if (q.type === 'textarea') {
    html += '<textarea class="q-textarea" placeholder="' + q.text + '" oninput="APP.surveyAnswers[\'' + q.code + '\'] = this.value;"></textarea>';
  }

  w.innerHTML = html;
  return w;
}

function selR(qcode, el, val) {
  var wrap = document.getElementById('qwrap_' + qcode);
  if (wrap) wrap.style.borderColor = '';
  var parent = el.parentElement;
  Array.from(parent.children).forEach(function(c) { c.classList.remove('sel'); });
  el.classList.add('sel');
  APP.surveyAnswers[qcode] = val;
  if (navigator.vibrate) navigator.vibrate(15);
}

// ─── Offline Queue Helpers ───
function readOfflineQueue() {
  try {
    var raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) { return []; }
}

function writeOfflineQueue(arr) {
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(arr || []));
  } catch (e) {}
  updateOfflineQueueUI();
}

function enqueueOfflineSurvey(payload) {
  var q = readOfflineQueue();
  q.push(payload);
  writeOfflineQueue(q);
}

function updateOfflineQueueUI() {
  var bar = document.getElementById('offlineQueueBar');
  var txt = document.getElementById('offlineQueueText');
  if (!bar || !txt) return;
  var q = readOfflineQueue();
  if (q.length > 0) {
    txt.textContent = '📡 لديك ' + q.length + ' استبيان محفوظ محلياً بانتظار الإرسال';
    bar.style.display = 'flex';
  } else {
    bar.style.display = 'none';
  }
}

function flushOfflineQueue(showFeedback) {
  var q = readOfflineQueue();
  if (!q.length) return;
  var syncBtn = document.getElementById('offlineSyncBtn');
  if (syncBtn) syncBtn.disabled = true;

  var remaining = [];
  var sent = 0;

  var chain = Promise.resolve();
  q.forEach(function(item) {
    chain = chain.then(function() {
      return fetch(SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(item)
      })
      .then(function(r) { return r.json(); })
      .then(function(res) {
        if (res && res.success) sent++;
        else remaining.push(item);
      })
      .catch(function() { remaining.push(item); });
    });
  });

  chain.then(function() {
    writeOfflineQueue(remaining);
    if (syncBtn) syncBtn.disabled = false;
    if (sent > 0) showToast('✅ تم إرسال ' + sent + ' استبيان محفوظ بنجاح!', 'success');
    else if (showFeedback) showToast('⚠️ لا يزال الاتصال غير مستقر — ستظل الاستبيانات محفوظة بأمان.', 'warn');
  });
}

// ─── Submit Survey ───
function submitSurvey() {
  if (APP.isSubmitting) return;

  var sharedQs = STATIC_DATA.questions.shared || [];
  var specQs   = (STATIC_DATA.questions.specific || {})[APP.category] || [];
  var finalQs  = STATIC_DATA.questions.final || [];
  var allQs    = sharedQs.concat(specQs).concat(finalQs);

  var missing = false;
  var firstMissingEl = null;
  allQs.forEach(function(q) {
    var v = APP.surveyAnswers[q.code];
    var wrap = document.getElementById('qwrap_' + q.code);
    if (!v && q.type !== 'textarea') {
      if (wrap) wrap.style.borderColor = '#F43F5E';
      if (!firstMissingEl) firstMissingEl = wrap;
      missing = true;
    } else if (wrap) {
      wrap.style.borderColor = '';
    }
  });

  if (missing) {
    showToast('⚠️ الرجاء الإجابة على جميع الأسئلة المطلوبة أولاً', 'warn');
    if (firstMissingEl) firstMissingEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  APP.isSubmitting = true;
  var btn = document.getElementById('surveyBtn');
  if (btn) btn.disabled = true;
  document.getElementById('loadingOverlay').style.display = 'flex';

  var payloadAnswers = {};
  allQs.forEach(function(q) {
    if (APP.surveyAnswers[q.code]) {
      payloadAnswers[q.text] = APP.surveyAnswers[q.code];
    }
  });

  var clientId = 'CID-' + Date.now() + '-' + Math.floor(Math.random() * 100000);
  var payload = {
    action:         'saveSurvey',
    clientId:       clientId,
    periodCode:     APP.periodCode,
    teamName:       APP.teamName,
    employeeNumber: APP.employeeNumber,
    sector:         APP.sector,
    category:       APP.category,
    providerCode:   APP.providerCode,
    providerName:   APP.providerName,
    location:       APP.location,
    answers:        payloadAnswers
  };

  fetch(SCRIPT_URL, {
    method:  'POST',
    headers: { 'Content-Type': 'text/plain' },
    body:    JSON.stringify(payload)
  })
  .then(function(r) { return r.json(); })
  .then(function(res) {
    if (res && res.success) {
      var okMsg = document.getElementById('successMsg');
      if (okMsg) {
        okMsg.innerHTML = 'تم التسجيل في فترة <strong>' + (res.periodName || APP.periodName) + '</strong><br>شكراً على مساهمتك في تحسين جودة الخدمات الصحية بالأقصر';
      }
      goStep('ok');
      flushOfflineQueue(false);
    } else {
      showToast('❌ تعذر الحفظ: ' + ((res && (res.error || res.message)) || 'خطأ غير متوقع'), 'error');
      if (btn) btn.disabled = false;
    }
  })
  .catch(function(err) {
    console.error('submitSurvey network error:', err);
    enqueueOfflineSurvey(payload);
    showToast('📡 انقطع الاتصال — تم حفظ الاستبيان محلياً وسيُرسل تلقائياً فور عودة الشبكة!', 'warn');
    var okMsg = document.getElementById('successMsg');
    if (okMsg) {
      okMsg.innerHTML = '📡 تم حفظ التقييم محلياً بأمان (وضع بدون إنترنت)<br>سيُرسل تلقائياً إلى <strong>' + APP.periodName + '</strong> فور عودة الشبكة';
    }
    goStep('ok');
  })
  .finally(function() {
    document.getElementById('loadingOverlay').style.display = 'none';
    APP.isSubmitting = false;
  });
}

// ─── Quick Next / Reset Flows ───
function startSameFacilitySurvey() {
  APP.surveyAnswers = {};
  goSurvey();
}

function resetForNewFacility() {
  APP.sector = '';
  APP.category = '';
  APP.providerCode = '';
  APP.providerName = '';
  APP.location = '';
  APP.surveyAnswers = {};
  document.getElementById('providerSelect').innerHTML = '<option value="">— اختر المنشأة —</option>';
  document.getElementById('actionBtns').style.display = 'none';
  goStep(3);
}

function resetApp() {
  APP.teamName = '';
  APP.employeeNumber = '';
  APP.sector = '';
  APP.category = '';
  APP.providerCode = '';
  APP.providerName = '';
  APP.location = '';
  APP.surveyAnswers = {};

  document.getElementById('teamSelect').value = '';
  document.getElementById('employeeSelect').value = '';
  document.getElementById('providerSelect').innerHTML = '<option value="">— اختر المنشأة —</option>';
  document.getElementById('actionBtns').style.display = 'none';

  var btn = document.getElementById('surveyBtn');
  if (btn) btn.disabled = false;

  restoreSavedSessionBanner();
  goStep(1);
}
