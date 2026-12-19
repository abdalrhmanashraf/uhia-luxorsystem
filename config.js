// ==========================================
// Config - Global Settings (UHIA Luxor v6.0)
// ==========================================

// رابط Google Apps Script Web App (v6.0 - نظام الكورترات)
var SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwZjsfU5I7Af09JprN7pOme4j4MMVbg_NW3hmpdS7uF6UE88UYJeGRcQbE5jw95gHR2Jw/exec';

// اسم الفرع وإصدار النظام
var BRANCH_NAME = 'فرع الأقصر';
var SYSTEM_VERSION = '6.0.0';

// إعدادات الفترات الافتراضية (تُحدَّث تلقائياً من ورقة Periods_Config في الشيت)
var DEFAULT_PERIOD_CODE = 'الربع_الجديد_2026_2027';
var DEFAULT_PERIODS = [
  {
    periodCode: 'الربع_الجديد_2026_2027',
    periodName: 'الربع الجديد 2026/2027 (ديسمبر - مارس)',
    sheetName:  'الربع_الجديد_2026_2027',
    startDate:  '2026-12-01',
    endDate:    '2027-03-15',
    status:     'نشطة',
    isClosed:   false,
    isDefault:  true
  },
  {
    periodCode: 'Q4_2026',
    periodName: 'الربع الرابع 2026 (أكتوبر - نوفمبر)',
    sheetName:  'Q4_2026',
    startDate:  '2026-10-01',
    endDate:    '2026-11-30',
    status:     'مغلقة',
    isClosed:   true,
    isDefault:  false
  },
  {
    periodCode: 'Q3_2026',
    periodName: 'الربع الثالث 2026 (يوليو - سبتمبر)',
    sheetName:  'Q3_2026',
    startDate:  '2026-07-01',
    endDate:    '2026-09-30',
    status:     'مغلقة',
    isClosed:   true,
    isDefault:  false
  }
];

// إتاحة الإعدادات عالمياً
window.SCRIPT_URL = SCRIPT_URL;
window.BRANCH_NAME = BRANCH_NAME;
window.SYSTEM_VERSION = SYSTEM_VERSION;
window.DEFAULT_PERIOD_CODE = DEFAULT_PERIOD_CODE;
window.DEFAULT_PERIODS = DEFAULT_PERIODS;

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    SCRIPT_URL: SCRIPT_URL,
    BRANCH_NAME: BRANCH_NAME,
    DEFAULT_PERIOD_CODE: DEFAULT_PERIOD_CODE,
    DEFAULT_PERIODS: DEFAULT_PERIODS
  };
}
