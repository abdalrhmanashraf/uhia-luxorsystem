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
    DEFAULT_SURVEY_SHEET: 'الربع_الجديد_2026_2027',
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
