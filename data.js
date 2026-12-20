// ========================================================
// UHIA Luxor System v4.0 - Data Layer
// الهيئة العامة للتأمين الصحي الشامل - فرع الأقصر
// ========================================================

// ─── قائمة الفرق ───
var TEAMS = [
  'عبد الرحمن',
  'اماني',
  'شريف',
  'ممدوح',
  'شمس',
  'هاني'
];

// ─── أيقونات القطاعات والأقسام ───
var SECTOR_META = {
  'حكومي': { icon: '🏛️', color: '#1A365D' },
  'خاص':   { icon: '🏥', color: '#2D6A4F' }
};
var CATEGORY_META = {
  'وحدات الرعاية الأولية':              { icon: '🏡' },
  'المستشفيات - العيادات الخارجية':     { icon: '🩺' },
  'المستشفيات - أقسام الطوارئ':         { icon: '🚨' },
  'المستشفيات - الأقسام الداخلية':      { icon: '🛏️' },
  'مراكز العيون':                       { icon: '👁️' },
  'مراكز الرعاية المركزة (ICU)':        { icon: '💉' },
  'المعامل':                            { icon: '🔬' },
  'الصيدليات':                          { icon: '💊' }
};

var STATIC_DATA = {

  // ─── الأقسام تحت كل قطاع ───
  sectors: {
    'حكومي': [
      'وحدات الرعاية الأولية',
      'المستشفيات - العيادات الخارجية',
      'المستشفيات - أقسام الطوارئ',
      'المستشفيات - الأقسام الداخلية'
    ],
    'خاص': [
      'مراكز العيون',
      'مراكز الرعاية المركزة (ICU)',
      'المعامل',
      'الصيدليات'
    ]
  },

  // ─── المنشآت (كاملة من قاعدة البيانات الأصلية) ───
  providers: {

    'وحدات الرعاية الأولية': [
      // ── إسنا ──
      {name:'وحدة طب أسرة الشغب',           code:'UNIT001', location:'إسنا'},
      {name:'وحدة طب أسرة الحليلة',          code:'UNIT002', location:'إسنا'},
      {name:'وحدة طب أسرة الغريرة',          code:'UNIT003', location:'إسنا'},
      {name:'وحدة طب أسرة الزنيقة',          code:'UNIT004', location:'إسنا'},
      {name:'وحدة طب أسرة توماس 2',          code:'UNIT005', location:'إسنا'},
      {name:'وحدة طب أسرة الحلة',            code:'UNIT006', location:'إسنا'},
      {name:'وحدة طب أسرة أحمد سعيد',        code:'UNIT007', location:'إسنا'},
      {name:'وحدة طب أسرة الدبابية',         code:'UNIT008', location:'إسنا'},
      {name:'وحدة طب أسرة الهنادي',          code:'UNIT009', location:'إسنا'},
      {name:'مركز طب أسرة إسنا',             code:'UNIT010', location:'إسنا'},
      {name:'وحدة طب أسرة النمسا',           code:'UNIT011', location:'إسنا'},
      {name:'وحدة طب أسرة القرايا',          code:'UNIT012', location:'إسنا'},
      {name:'وحدة طب أسرة القرية',           code:'UNIT013', location:'إسنا'},
      {name:'وحدة طب أسرة زرنيخ',            code:'UNIT014', location:'إسنا'},
      {name:'مركز طب أسرة أصفون',            code:'UNIT015', location:'إسنا'},
      {name:'وحدة طب أسرة الدقيرة',          code:'UNIT016', location:'إسنا'},
      {name:'وحدة طب أسرة النجوع بحري',      code:'UNIT017', location:'إسنا'},
      {name:'مركز طب أسرة الدير',            code:'UNIT018', location:'إسنا'},
      {name:'وحدة طب أسرة العضايمة',         code:'UNIT019', location:'إسنا'},
      {name:'إسنا الرئيسي',                  code:'UNIT020', location:'إسنا'},
      // ── أرمنت ──
      {name:'وحدة طب أسرة حاجر المحاميد قبلي', code:'UNIT021', location:'أرمنت'},
      {name:'وحدة طب أسرة الرزيقات بحري',    code:'UNIT022', location:'أرمنت'},
      {name:'مركز طب أسرة أرمنت الحيط',      code:'UNIT023', location:'أرمنت'},
      {name:'وحدة طب أسرة الرزيقات قبلي',    code:'UNIT024', location:'أرمنت'},
      {name:'وحدة طب أسرة أبو دغار',         code:'UNIT025', location:'أرمنت'},
      {name:'وحدة طب أسرة حاجر الرزيقات بحري', code:'UNIT026', location:'أرمنت'},
      {name:'وحدة طب أسرة جزيرة أرمنت الحيط', code:'UNIT027', location:'أرمنت'},
      {name:'وحدة طب أسرة أرمنت الوابورات',  code:'UNIT028', location:'أرمنت'},
      {name:'وحدة طب أسرة الرياينة',          code:'UNIT029', location:'أرمنت'},
      {name:'مركز طب أسرة الشهيد د. محمد بغدادي', code:'UNIT030', location:'أرمنت'},
      {name:'وحدة طب أسرة المريس',            code:'UNIT031', location:'أرمنت'},
      {name:'أرمنت الرئيسي',                  code:'UNIT032', location:'أرمنت'},
      // ── أرمنت - شرق ──
      {name:'مركز طب أسرة الطود',             code:'UNIT033', location:'أرمنت - شرق'},
      {name:'وحدة طب أسرة منشية النوبة',       code:'UNIT034', location:'أرمنت - شرق'},
      {name:'وحدة طب أسرة الضمان',            code:'UNIT035', location:'أرمنت - شرق'},
      {name:'وحدة طب أسرة العديسات قبلي',     code:'UNIT036', location:'أرمنت - شرق'},
      // ── الأقصر - غرب ──
      {name:'وحدة طب أسرة البعيرات',          code:'UNIT037', location:'الأقصر - غرب'},
      {name:'وحدة طب أسرة القبلي قمولا',      code:'UNIT038', location:'الأقصر - غرب'},
      {name:'وحدة طب أسرة آل عثمان',          code:'UNIT039', location:'الأقصر - غرب'},
      {name:'وحدة طب أسرة نجع البركة',        code:'UNIT040', location:'الأقصر - غرب'},
      {name:'وحدة طب أسرة الزمامي',           code:'UNIT041', location:'الأقصر - غرب'},
      {name:'وحدة طب أسرة الأقالتة',          code:'UNIT042', location:'الأقصر - غرب'},
      {name:'مركز طب أسرة الشهيد محمود ناصر', code:'UNIT043', location:'الأقصر - غرب'},
      // ── الأقصر ──
      {name:'وحدة طب أسرة القباحي الغربي',    code:'UNIT044', location:'الأقصر'},
      {name:'مركز طب أسرة الأقصر',            code:'UNIT045', location:'الأقصر'},
      {name:'وحدة طب أسرة نجع الخطباء',       code:'UNIT046', location:'الأقصر'},
      {name:'مركز طب منشأة العماري',           code:'UNIT047', location:'الأقصر'},
      {name:'وحدة طب أسرة الشيخ موسى',        code:'UNIT048', location:'الأقصر'},
      {name:'مركز طب أسرة الكرنك الجديد',     code:'UNIT049', location:'الأقصر'},
      {name:'وحدة طب أسرة الدولي',            code:'UNIT050', location:'الأقصر'},
      {name:'مركز طب أسرة الزناقطة',          code:'UNIT051', location:'الأقصر'},
      {name:'مركز طب أسرة العوامية',           code:'UNIT052', location:'الأقصر'},
      {name:'وحدة طب أسرة البغدادي',           code:'UNIT053', location:'الأقصر'},
      {name:'وحدة طب أسرة الحبيل',            code:'UNIT054', location:'الأقصر'},
      {name:'وحدة طب أسرة طيبة',              code:'UNIT055', location:'الأقصر'},
      {name:'وحدة طب أسرة أبو طربوش',         code:'UNIT056', location:'الأقصر'}
    ],

    // مستشفيات الرعاية (تظهر في العيادات والطوارئ والداخلي)
    'المستشفيات - العيادات الخارجية': [
      {name:'مستشفى طيبة التخصصي',    code:'CARE001', location:'إسنا'},
      {name:'مستشفى حورس التخصصي',    code:'CARE002', location:'أرمنت'},
      {name:'مستشفى العديسات التخصصي', code:'CARE003', location:'أرمنت - شرق'},
      {name:'مستشفى الكرنك الدولي',   code:'CARE004', location:'الأقصر'},
      {name:'مستشفى الأقصر الدولي',   code:'CARE005', location:'الأقصر'},
      {name:'مستشفى إيزيس التخصصي',   code:'CARE006', location:'الأقصر'},
      {name:'مستشفى كليوباترا الأقصر', code:'CARE007', location:'الأقصر'},
      {name:'مستشفى الكمال الأقصر',   code:'CARE008', location:'الأقصر'},
      {name:'مستشفى الندى الأقصر',    code:'CARE009', location:'الأقصر'}
    ],
    'المستشفيات - أقسام الطوارئ': [
      {name:'مستشفى طيبة التخصصي',    code:'CARE001', location:'إسنا'},
      {name:'مستشفى حورس التخصصي',    code:'CARE002', location:'أرمنت'},
      {name:'مستشفى العديسات التخصصي', code:'CARE003', location:'أرمنت - شرق'},
      {name:'مستشفى الكرنك الدولي',   code:'CARE004', location:'الأقصر'},
      {name:'مستشفى الأقصر الدولي',   code:'CARE005', location:'الأقصر'},
      {name:'مستشفى إيزيس التخصصي',   code:'CARE006', location:'الأقصر'},
      {name:'مستشفى كليوباترا الأقصر', code:'CARE007', location:'الأقصر'},
      {name:'مستشفى الكمال الأقصر',   code:'CARE008', location:'الأقصر'},
      {name:'مستشفى الندى الأقصر',    code:'CARE009', location:'الأقصر'}
    ],
    'المستشفيات - الأقسام الداخلية': [
      {name:'مستشفى طيبة التخصصي',    code:'CARE001', location:'إسنا'},
      {name:'مستشفى حورس التخصصي',    code:'CARE002', location:'أرمنت'},
      {name:'مستشفى العديسات التخصصي', code:'CARE003', location:'أرمنت - شرق'},
      {name:'مستشفى الكرنك الدولي',   code:'CARE004', location:'الأقصر'},
      {name:'مستشفى الأقصر الدولي',   code:'CARE005', location:'الأقصر'},
      {name:'مستشفى إيزيس التخصصي',   code:'CARE006', location:'الأقصر'},
      {name:'مستشفى كليوباترا الأقصر', code:'CARE007', location:'الأقصر'},
      {name:'مستشفى الكمال الأقصر',   code:'CARE008', location:'الأقصر'},
      {name:'مستشفى الندى الأقصر',    code:'CARE009', location:'الأقصر'}
    ],

    // القطاع الخاص
    'مراكز العيون': [
      {name:'مستشفى العيون الدولي',   code:'EYE001', location:'الأقصر'},
      {name:'مستشفى رؤية',            code:'EYE002', location:'الأقصر'}
    ],
    'مراكز الرعاية المركزة (ICU)': [
      {name:'مستشفى كليوباترا - الأقصر', code:'CONT001', location:'الأقصر'},
      {name:'مستشفى الندى - الأقصر',     code:'CONT002', location:'الأقصر'},
      {name:'مستشفى شفاء الأورمان',      code:'CONT003', location:'الأقصر'},
      {name:'مستشفى الكمال',             code:'CONT004', location:'الأقصر'}
    ],
    'المعامل': [
      {name:'معمل البرج - فرع الأقصر',  code:'LAB001', location:'الأقصر'},
      {name:'معمل المختبر - فرع الأقصر', code:'LAB002', location:'الأقصر'},
      {name:'معمل رويال لاب',            code:'LAB003', location:'الأقصر'},
      {name:'معمل الاسراء',              code:'LAB004', location:'الأقصر'}
    ],
    'الصيدليات': [
      {name:'صيدلية المواساة', code:'PHR001', location:'الأقصر'}
    ]
  },

  // ─── الأسئلة ───
  questions: {

    // == الأسئلة العامة الموحدة (تُعرض في كل الأنواع) ==
    shared: [
      {
        code: 'Q_GEN_01',
        type: 'rating3',
        text: 'كيف تقيم مدى سهولة حجز الموعد والحصول على الخدمة؟',
        hint: 'معيار: إمكانية الوصول وسهولة الإجراءات',
        options: ['راضٍ جداً', 'راضٍ', 'غير راضٍ']
      },
      {
        code: 'Q_GEN_02',
        type: 'rating3',
        text: 'ما مدى رضاك عن سرعة وبساطة إجراءات التسجيل ودخول المنشأة؟',
        hint: 'معيار: كفاءة العمليات الإدارية',
        options: ['راضٍ جداً', 'راضٍ', 'غير راضٍ']
      },
      {
        code: 'Q_GEN_03',
        type: 'rating3',
        text: 'هل تعامل معك الفريق الطبي والإداري باحترام واهتمام بخصوصيتك؟',
        hint: 'معيار: احترام حقوق المريض والسرية المهنية',
        options: ['راضٍ جداً', 'راضٍ', 'غير راضٍ']
      }
    ],

    // == الأسئلة الختامية (تُعرض في نهاية الاستبيان) ==
    final: [
      {
        code: 'Q_GEN_04',
        type: 'yesno',
        text: 'هل تنصح أحد معارفك بتلقي العلاج هنا؟',
        hint: 'معيار: مؤشر ولاء ورضاء العملاء العام',
        options: ['نعم', 'لا']
      },
      {
        code: 'Q_GEN_05_NOTES',
        type: 'textarea',
        text: 'ملاحظات أو اقتراحات إضافية (اختياري)',
        hint: 'أضف أي ملاحظات خاصة بالاستبيان هنا',
        options: []
      }
    ],

    // == الأسئلة المخصصة حسب نوع المنشأة ==
    specific: {

      // أ. وحدات الرعاية الأولية (54 وحدة)
      'وحدات الرعاية الأولية': [
        {
          code: 'Q_PRI_01',
          type: 'yesno',
          text: 'هل قام طبيب الأسرة بالاستماع لك جيداً وشرح خطة العلاج بطريقة واضحة؟',
          hint: 'معيار: جودة الرعاية السريرية وفعالية التواصل الطبي',
          options: ['نعم', 'لا']
        },
        {
          code: 'Q_PRI_02',
          type: 'yesno',
          text: 'هل تم صرف الأدوية المقررة لك بالكامل وبشكل ميسر من صيدلية الوحدة؟',
          hint: 'معيار: استمرارية تقديم الخدمة وسلسلة الإمداد',
          options: ['نعم', 'لا']
        }
      ],

      // ب. المستشفيات - العيادات الخارجية
      'المستشفيات - العيادات الخارجية': [
        {
          code: 'Q_OUT_01',
          type: 'yesno',
          text: 'هل كان وقت الانتظار داخل العيادة التخصصية مناسباً لطبيعة الكشف؟',
          hint: 'معيار: كفاءة إدارة الوقت وتقليل الهدر',
          options: ['نعم', 'لا']
        },
        {
          code: 'Q_OUT_02',
          type: 'rating3',
          text: 'ما مدى سهولة إجراء الفحوصات (معمل / أشعة) الموصوفة داخل المستشفى؟',
          hint: 'معيار: التكامل وتكامل الخدمة التشخيصية',
          options: ['راضٍ جداً', 'راضٍ', 'غير راضٍ']
        }
      ],

      // ج. المستشفيات - أقسام الطوارئ
      'المستشفيات - أقسام الطوارئ': [
        {
          code: 'Q_EMR_01',
          type: 'rating3',
          text: 'كيف تقيم سرعة تدخل الفريق الطبي لإسعاف الحالة عند الوصول؟',
          hint: 'معيار: الأمان السريري وسرعة الاستجابة للحالات الحرجة',
          options: ['راضٍ جداً', 'راضٍ', 'غير راضٍ']
        },
        {
          code: 'Q_EMR_02',
          type: 'yesno',
          text: 'هل تم إبلاغك أنت أو المرافق بخطة الإسعاف والتعامل الطبي بوضوح؟',
          hint: 'معيار: التواصل الفعال في الأزمات',
          options: ['نعم', 'لا']
        }
      ],

      // د. المستشفيات - الأقسام الداخلية (Inpatient)
      'المستشفيات - الأقسام الداخلية': [
        {
          code: 'Q_INP_01',
          type: 'rating3',
          text: 'كيف تقيم نظافة الغرف، دورات المياه، ومستوى الراحة أثناء الإقامة؟',
          hint: 'معيار: مكافحة العدوى والبيئة الفيزيائية للشفاء',
          options: ['راضٍ جداً', 'راضٍ', 'غير راضٍ']
        },
        {
          code: 'Q_INP_02',
          type: 'yesno',
          text: 'هل استجاب فريق التمريض لاحتياجاتك الطبية والخدمية بالسرعة الكافية طوال فترة إقامتك؟',
          hint: 'معيار: استمرارية رعاية المريض وسلامته',
          options: ['نعم', 'لا']
        }
      ],

      // هـ. مراكز العيون (خاص)
      'مراكز العيون': [
        {
          code: 'Q_EYE_01',
          type: 'rating3',
          text: 'كيف تقيم مستوى التجهيزات الطبية والأجهزة المستخدمة في فحص أو جراحة العيون؟',
          hint: 'معيار: كفاءة البنية التحتية والتكنولوجيا الطبية',
          options: ['راضٍ جداً', 'راضٍ', 'غير راضٍ']
        },
        {
          code: 'Q_EYE_02',
          type: 'yesno',
          text: 'هل وضح لك الطبيب بدقة تفاصيل العملية (أو خطة العلاج) والتعليمات المتبعة بعدها؟',
          hint: 'معيار: الأمان السريري والتواصل الفعال',
          options: ['نعم', 'لا']
        }
      ],

      // و. مراكز الرعاية المركزة / ICU (خاص)
      'مراكز الرعاية المركزة (ICU)': [
        {
          code: 'Q_ICU_01',
          type: 'rating3',
          text: 'كيف تقيم مستوى العناية الفائقة والمتابعة المستمرة للحالة داخل العناية المركزة؟',
          hint: 'معيار: سلامة المريض والتدخل الحرج',
          options: ['راضٍ جداً', 'راضٍ', 'غير راضٍ']
        },
        {
          code: 'Q_ICU_02',
          type: 'yesno',
          text: 'هل كان الفريق الطبي يوضح لكم تطورات الحالة الصحية بشفافية ووضوح؟',
          hint: 'معيار: احترام حقوق المريض والمرافق',
          options: ['نعم', 'لا']
        }
      ],

      // ز. المعامل (خاص)
      'المعامل': [
        {
          code: 'Q_LAB_01',
          type: 'rating3',
          text: 'كيف تقيم سرعة وبساطة إجراءات سحب العينات دون تكدس أو انتظار طويل؟',
          hint: 'معيار: كفاءة العمليات الإدارية وسير العمل',
          options: ['راضٍ جداً', 'راضٍ', 'غير راضٍ']
        },
        {
          code: 'Q_LAB_02',
          type: 'yesno',
          text: 'هل تم استلام نتائج التحاليل في الموعد المحدد وبالطريقة المناسبة؟',
          hint: 'معيار: الاعتمادية ومستوى الخدمة اللوجستية',
          options: ['نعم', 'لا']
        }
      ],

      // ح. الصيدليات (خاص)
      'الصيدليات': [
        {
          code: 'Q_PHA_01',
          type: 'yesno',
          text: 'هل تم صرف الأدوية المقررة لك من التأمين الصحي الشامل بالكامل دون نواقص؟',
          hint: 'معيار: استمرارية تقديم الخدمة وسلسلة الإمداد الدوائي',
          options: ['نعم', 'لا']
        },
        {
          code: 'Q_PHA_02',
          type: 'yesno',
          text: 'هل قام صيدلي القطاع الخاص بشرح طريقة الاستخدام والجرعات بوضوح؟',
          hint: 'معيار: الأمان الدوائي وتثقيف المريض',
          options: ['نعم', 'لا']
        }
      ]
    }
  }
};

// ─── مستهدفات الكوارتر (6 مستشفيات بالأقسام + 54 وحدة ومركز رعاية أولية) ───
var FACILITY_TARGETS = {
  "مستشفى الأقصر الدولي": {
    "type": "hospital",
    "code": "CARE005",
    "location": "الأقصر",
    "total_monthly": 42527,
    "sample": 4253,
    "daily_avg": 425.3,
    "breakdown": {
      "المستشفيات - العيادات الخارجية": 2276,
      "المستشفيات - أقسام الطوارئ": 1819,
      "المستشفيات - الأقسام الداخلية": 158
    },
    "freq_breakdown": {
      "المستشفيات - العيادات الخارجية": 22756,
      "المستشفيات - أقسام الطوارئ": 18193,
      "المستشفيات - الأقسام الداخلية": 1578
    }
  },
  "مستشفى طيبة التخصصي": {
    "type": "hospital",
    "code": "CARE001",
    "location": "إسنا",
    "total_monthly": 36018,
    "sample": 3603,
    "daily_avg": 360.3,
    "breakdown": {
      "المستشفيات - العيادات الخارجية": 2065,
      "المستشفيات - أقسام الطوارئ": 1361,
      "المستشفيات - الأقسام الداخلية": 177
    },
    "freq_breakdown": {
      "المستشفيات - العيادات الخارجية": 20648,
      "المستشفيات - أقسام الطوارئ": 13605,
      "المستشفيات - الأقسام الداخلية": 1765
    }
  },
  "مستشفى حورس التخصصي": {
    "type": "hospital",
    "code": "CARE002",
    "location": "أرمنت",
    "total_monthly": 30213,
    "sample": 3022,
    "daily_avg": 302.2,
    "breakdown": {
      "المستشفيات - العيادات الخارجية": 2043,
      "المستشفيات - أقسام الطوارئ": 872,
      "المستشفيات - الأقسام الداخلية": 107
    },
    "freq_breakdown": {
      "المستشفيات - العيادات الخارجية": 20431,
      "المستشفيات - أقسام الطوارئ": 8716,
      "المستشفيات - الأقسام الداخلية": 1066
    }
  },
  "مستشفى الكرنك الدولي": {
    "type": "hospital",
    "code": "CARE004",
    "location": "الأقصر",
    "total_monthly": 35715,
    "sample": 3572,
    "daily_avg": 357.2,
    "breakdown": {
      "المستشفيات - العيادات الخارجية": 1765,
      "المستشفيات - أقسام الطوارئ": 1690,
      "المستشفيات - الأقسام الداخلية": 117
    },
    "freq_breakdown": {
      "المستشفيات - العيادات الخارجية": 17645,
      "المستشفيات - أقسام الطوارئ": 16898,
      "المستشفيات - الأقسام الداخلية": 1172
    }
  },
  "مستشفى العديسات التخصصي": {
    "type": "hospital",
    "code": "CARE003",
    "location": "أرمنت - شرق",
    "total_monthly": 10766,
    "sample": 1076,
    "daily_avg": 107.6,
    "breakdown": {
      "المستشفيات - العيادات الخارجية": 656,
      "المستشفيات - أقسام الطوارئ": 347,
      "المستشفيات - الأقسام الداخلية": 73
    },
    "freq_breakdown": {
      "المستشفيات - العيادات الخارجية": 6564,
      "المستشفيات - أقسام الطوارئ": 3470,
      "المستشفيات - الأقسام الداخلية": 732
    }
  },
  "مستشفى إيزيس التخصصي": {
    "type": "hospital",
    "code": "CARE006",
    "location": "الأقصر",
    "total_monthly": 6564,
    "sample": 656,
    "daily_avg": 65.6,
    "breakdown": {
      "المستشفيات - العيادات الخارجية": 423,
      "المستشفيات - أقسام الطوارئ": 171,
      "المستشفيات - الأقسام الداخلية": 62
    },
    "freq_breakdown": {
      "المستشفيات - العيادات الخارجية": 4233,
      "المستشفيات - أقسام الطوارئ": 1711,
      "المستشفيات - الأقسام الداخلية": 620
    }
  },
  "مركز طب منشأة العماري": {
    "type": "unit",
    "code": "UNIT047",
    "location": "الأقصر",
    "team": "عبد الرحمن",
    "total_monthly": 3526,
    "quarter_total": 10577,
    "sample": 353,
    "daily_avg": 35.3
  },
  "وحدة طب أسرة الشيخ موسى": {
    "type": "unit",
    "code": "UNIT048",
    "location": "الأقصر",
    "team": "عبد الرحمن",
    "total_monthly": 3188,
    "quarter_total": 9565,
    "sample": 319,
    "daily_avg": 31.9
  },
  "وحدة طب أسرة القباحي الغربي": {
    "type": "unit",
    "code": "UNIT044",
    "location": "الأقصر",
    "team": "عبد الرحمن",
    "total_monthly": 2191,
    "quarter_total": 6572,
    "sample": 219,
    "daily_avg": 21.9
  },
  "مركز طب أسرة العوامية": {
    "type": "unit",
    "code": "UNIT052",
    "location": "الأقصر",
    "team": "عبد الرحمن",
    "total_monthly": 4334,
    "quarter_total": 13002,
    "sample": 433,
    "daily_avg": 43.3
  },
  "مركز طب أسرة الزناقطة": {
    "type": "unit",
    "code": "UNIT051",
    "location": "الأقصر",
    "team": "عبد الرحمن",
    "total_monthly": 1115,
    "quarter_total": 3345,
    "sample": 112,
    "daily_avg": 11.2
  },
  "مركز طب أسرة الأقصر": {
    "type": "unit",
    "code": "UNIT045",
    "location": "الأقصر",
    "team": "عبد الرحمن",
    "total_monthly": 3536,
    "quarter_total": 10609,
    "sample": 354,
    "daily_avg": 35.4
  },
  "مركز طب أسرة الكرنك الجديد": {
    "type": "unit",
    "code": "UNIT049",
    "location": "الأقصر",
    "team": "عبد الرحمن",
    "total_monthly": 4906,
    "quarter_total": 14718,
    "sample": 491,
    "daily_avg": 49.1
  },
  "وحدة طب أسرة نجع الخطباء": {
    "type": "unit",
    "code": "UNIT046",
    "location": "الأقصر",
    "team": "عبد الرحمن",
    "total_monthly": 2376,
    "quarter_total": 7127,
    "sample": 238,
    "daily_avg": 23.8
  },
  "وحدة طب أسرة الدولي": {
    "type": "unit",
    "code": "UNIT050",
    "location": "الأقصر",
    "team": "عبد الرحمن",
    "total_monthly": 2499,
    "quarter_total": 7498,
    "sample": 250,
    "daily_avg": 25.0
  },
  "وحدة طب أسرة الحبيل": {
    "type": "unit",
    "code": "UNIT054",
    "location": "البياضية",
    "team": "عبد الرحمن",
    "total_monthly": 2388,
    "quarter_total": 7163,
    "sample": 239,
    "daily_avg": 23.9
  },
  "وحدة طب أسرة البغدادي": {
    "type": "unit",
    "code": "UNIT053",
    "location": "البياضية",
    "team": "عبد الرحمن",
    "total_monthly": 2766,
    "quarter_total": 8298,
    "sample": 277,
    "daily_avg": 27.7
  },
  "وحدة طب أسرة طيبة": {
    "type": "unit",
    "code": "UNIT055",
    "location": "الزينية",
    "team": "عبد الرحمن",
    "total_monthly": 1598,
    "quarter_total": 4795,
    "sample": 160,
    "daily_avg": 16.0
  },
  "وحدة طب أسرة أبو طربوش": {
    "type": "unit",
    "code": "UNIT056",
    "location": "الزينية",
    "team": "عبد الرحمن",
    "total_monthly": 2689,
    "quarter_total": 8067,
    "sample": 269,
    "daily_avg": 26.9
  },
  "وحدة طب أسرة المريس": {
    "type": "unit",
    "code": "UNIT031",
    "location": "الطود",
    "team": "عبد الرحمن",
    "total_monthly": 2972,
    "quarter_total": 8915,
    "sample": 297,
    "daily_avg": 29.7
  },
  "وحدة طب أسرة العديسات قبلي": {
    "type": "unit",
    "code": "UNIT036",
    "location": "الطود",
    "team": "عبد الرحمن",
    "total_monthly": 3058,
    "quarter_total": 9173,
    "sample": 306,
    "daily_avg": 30.6
  },
  "وحدة طب أسرة الضمان": {
    "type": "unit",
    "code": "UNIT035",
    "location": "الطود",
    "team": "عبد الرحمن",
    "total_monthly": 1801,
    "quarter_total": 5404,
    "sample": 180,
    "daily_avg": 18.0
  },
  "مركز طب أسرة الطود": {
    "type": "unit",
    "code": "UNIT033",
    "location": "الطود",
    "team": "عبد الرحمن",
    "total_monthly": 4121,
    "quarter_total": 12362,
    "sample": 412,
    "daily_avg": 41.2
  },
  "وحدة طب أسرة منشية النوبة": {
    "type": "unit",
    "code": "UNIT034",
    "location": "الطود",
    "team": "عبد الرحمن",
    "total_monthly": 787,
    "quarter_total": 2362,
    "sample": 79,
    "daily_avg": 7.9
  },
  "وحدة طب أسرة البعيرات": {
    "type": "unit",
    "code": "UNIT037",
    "location": "القرنة",
    "team": "عبد الرحمن",
    "total_monthly": 1851,
    "quarter_total": 5554,
    "sample": 185,
    "daily_avg": 18.5
  },
  "وحدة طب أسرة القبلي قمولا": {
    "type": "unit",
    "code": "UNIT038",
    "location": "القرنة",
    "team": "عبد الرحمن",
    "total_monthly": 1388,
    "quarter_total": 4163,
    "sample": 139,
    "daily_avg": 13.9
  },
  "وحدة طب أسرة آل عثمان": {
    "type": "unit",
    "code": "UNIT039",
    "location": "القرنة",
    "team": "عبد الرحمن",
    "total_monthly": 1322,
    "quarter_total": 3967,
    "sample": 132,
    "daily_avg": 13.2
  },
  "وحدة طب أسرة نجع البركة": {
    "type": "unit",
    "code": "UNIT040",
    "location": "القرنة",
    "team": "عبد الرحمن",
    "total_monthly": 1453,
    "quarter_total": 4359,
    "sample": 145,
    "daily_avg": 14.5
  },
  "مركز طب أسرة الشهيد محمود ناصر": {
    "type": "unit",
    "code": "UNIT043",
    "location": "القرنة",
    "team": "عبد الرحمن",
    "total_monthly": 2330,
    "quarter_total": 6990,
    "sample": 233,
    "daily_avg": 23.3
  },
  "وحدة طب أسرة الأقالتة": {
    "type": "unit",
    "code": "UNIT042",
    "location": "القرنة",
    "team": "عبد الرحمن",
    "total_monthly": 2973,
    "quarter_total": 8918,
    "sample": 297,
    "daily_avg": 29.7
  },
  "وحدة طب أسرة حاجر الرزيقات بحري": {
    "type": "unit",
    "code": "UNIT026",
    "location": "أرمنت",
    "team": "أحمد إسماعيل",
    "total_monthly": 1554,
    "quarter_total": 4662,
    "sample": 155,
    "daily_avg": 15.5
  },
  "وحدة طب أسرة أبو دغار": {
    "type": "unit",
    "code": "UNIT025",
    "location": "أرمنت",
    "team": "أحمد إسماعيل",
    "total_monthly": 1480,
    "quarter_total": 4439,
    "sample": 148,
    "daily_avg": 14.8
  },
  "وحدة طب أسرة الرزيقات بحري": {
    "type": "unit",
    "code": "UNIT022",
    "location": "أرمنت",
    "team": "أحمد إسماعيل",
    "total_monthly": 1716,
    "quarter_total": 5149,
    "sample": 172,
    "daily_avg": 17.2
  },
  "وحدة طب أسرة حاجر المحاميد قبلي": {
    "type": "unit",
    "code": "UNIT021",
    "location": "أرمنت",
    "team": "أحمد إسماعيل",
    "total_monthly": 1616,
    "quarter_total": 4849,
    "sample": 162,
    "daily_avg": 16.2
  },
  "مركز طب أسرة أرمنت الحيط": {
    "type": "unit",
    "code": "UNIT023",
    "location": "أرمنت",
    "team": "أحمد إسماعيل",
    "total_monthly": 4193,
    "quarter_total": 12579,
    "sample": 419,
    "daily_avg": 41.9
  },
  "وحدة طب أسرة الرياينة": {
    "type": "unit",
    "code": "UNIT029",
    "location": "أرمنت",
    "team": "أحمد إسماعيل",
    "total_monthly": 2711,
    "quarter_total": 8134,
    "sample": 271,
    "daily_avg": 27.1
  },
  "مركز طب أسرة الشهيد د. محمد بغدادي": {
    "type": "unit",
    "code": "UNIT030",
    "location": "أرمنت",
    "team": "أحمد إسماعيل",
    "total_monthly": 2274,
    "quarter_total": 6822,
    "sample": 227,
    "daily_avg": 22.7
  },
  "وحدة طب أسرة جزيرة أرمنت الحيط": {
    "type": "unit",
    "code": "UNIT027",
    "location": "أرمنت",
    "team": "أحمد إسماعيل",
    "total_monthly": 852,
    "quarter_total": 2557,
    "sample": 85,
    "daily_avg": 8.5
  },
  "وحدة طب أسرة أرمنت الوابورات": {
    "type": "unit",
    "code": "UNIT028",
    "location": "أرمنت",
    "team": "أحمد إسماعيل",
    "total_monthly": 2043,
    "quarter_total": 6128,
    "sample": 204,
    "daily_avg": 20.4
  },
  "وحدة طب أسرة الرزيقات قبلي": {
    "type": "unit",
    "code": "UNIT024",
    "location": "أرمنت",
    "team": "أحمد إسماعيل",
    "total_monthly": 2693,
    "quarter_total": 8079,
    "sample": 269,
    "daily_avg": 26.9
  },
  "وحدة طب أسرة الزنيقة": {
    "type": "unit",
    "code": "UNIT004",
    "location": "إسنا",
    "team": "شمس",
    "total_monthly": 1192,
    "quarter_total": 3577,
    "sample": 119,
    "daily_avg": 11.9
  },
  "وحدة طب أسرة القرايا": {
    "type": "unit",
    "code": "UNIT012",
    "location": "إسنا",
    "team": "شمس",
    "total_monthly": 2394,
    "quarter_total": 7181,
    "sample": 239,
    "daily_avg": 23.9
  },
  "وحدة طب أسرة أحمد سعيد": {
    "type": "unit",
    "code": "UNIT007",
    "location": "إسنا",
    "team": "شمس",
    "total_monthly": 1601,
    "quarter_total": 4804,
    "sample": 160,
    "daily_avg": 16.0
  },
  "وحدة طب أسرة الدبابية": {
    "type": "unit",
    "code": "UNIT008",
    "location": "إسنا",
    "team": "شمس",
    "total_monthly": 2660,
    "quarter_total": 7981,
    "sample": 266,
    "daily_avg": 26.6
  },
  "وحدة طب أسرة الحليلة": {
    "type": "unit",
    "code": "UNIT002",
    "location": "إسنا",
    "team": "شمس",
    "total_monthly": 733,
    "quarter_total": 2199,
    "sample": 73,
    "daily_avg": 7.3
  },
  "وحدة طب أسرة الهنادي": {
    "type": "unit",
    "code": "UNIT009",
    "location": "إسنا",
    "team": "شمس",
    "total_monthly": 912,
    "quarter_total": 2736,
    "sample": 91,
    "daily_avg": 9.1
  },
  "وحدة طب أسرة توماس 2": {
    "type": "unit",
    "code": "UNIT005",
    "location": "إسنا",
    "team": "شمس",
    "total_monthly": 1216,
    "quarter_total": 3649,
    "sample": 122,
    "daily_avg": 12.2
  },
  "وحدة طب أسرة الزمامي": {
    "type": "unit",
    "code": "UNIT041",
    "location": "إسنا",
    "team": "شمس",
    "total_monthly": 1052,
    "quarter_total": 3157,
    "sample": 105,
    "daily_avg": 10.5
  },
  "وحدة طب أسرة الشغب": {
    "type": "unit",
    "code": "UNIT001",
    "location": "إسنا",
    "team": "شمس",
    "total_monthly": 1950,
    "quarter_total": 5849,
    "sample": 195,
    "daily_avg": 19.5
  },
  "وحدة طب أسرة الحلة": {
    "type": "unit",
    "code": "UNIT006",
    "location": "إسنا",
    "team": "شمس",
    "total_monthly": 1355,
    "quarter_total": 4064,
    "sample": 135,
    "daily_avg": 13.5
  },
  "مركز طب أسرة إسنا": {
    "type": "unit",
    "code": "UNIT010",
    "location": "إسنا",
    "team": "شمس",
    "total_monthly": 4399,
    "quarter_total": 13197,
    "sample": 440,
    "daily_avg": 44.0
  },
  "وحدة طب أسرة القرية": {
    "type": "unit",
    "code": "UNIT013",
    "location": "إسنا",
    "team": "شمس",
    "total_monthly": 3351,
    "quarter_total": 10053,
    "sample": 335,
    "daily_avg": 33.5
  },
  "وحدة طب أسرة زرنيخ": {
    "type": "unit",
    "code": "UNIT014",
    "location": "إسنا",
    "team": "شمس",
    "total_monthly": 1649,
    "quarter_total": 4948,
    "sample": 165,
    "daily_avg": 16.5
  },
  "وحدة طب أسرة العضايمة": {
    "type": "unit",
    "code": "UNIT019",
    "location": "إسنا",
    "team": "شمس",
    "total_monthly": 1795,
    "quarter_total": 5386,
    "sample": 180,
    "daily_avg": 18.0
  },
  "وحدة طب أسرة النجوع بحري": {
    "type": "unit",
    "code": "UNIT017",
    "location": "إسنا",
    "team": "شمس",
    "total_monthly": 3403,
    "quarter_total": 10210,
    "sample": 340,
    "daily_avg": 34.0
  },
  "وحدة طب أسرة النمسا": {
    "type": "unit",
    "code": "UNIT011",
    "location": "إسنا",
    "team": "شمس",
    "total_monthly": 2409,
    "quarter_total": 7228,
    "sample": 241,
    "daily_avg": 24.1
  },
  "مركز طب أسرة أصفون": {
    "type": "unit",
    "code": "UNIT015",
    "location": "إسنا",
    "team": "شمس",
    "total_monthly": 3357,
    "quarter_total": 10070,
    "sample": 336,
    "daily_avg": 33.6
  },
  "مركز طب أسرة الدير": {
    "type": "unit",
    "code": "UNIT018",
    "location": "إسنا",
    "team": "شمس",
    "total_monthly": 4021,
    "quarter_total": 12064,
    "sample": 402,
    "daily_avg": 40.2
  },
  "وحدة طب أسرة الدقيرة": {
    "type": "unit",
    "code": "UNIT016",
    "location": "إسنا",
    "team": "شمس",
    "total_monthly": 2803,
    "quarter_total": 8408,
    "sample": 280,
    "daily_avg": 28.0
  },
  "وحدة طب أسرة الغريرة": {
    "type": "unit",
    "code": "UNIT003",
    "location": "إسنا",
    "team": "شمس",
    "total_monthly": 2192,
    "quarter_total": 6577,
    "sample": 219,
    "daily_avg": 21.9
  }
};

// أسماء بديلة لضمان مطابقة 100% بين الشيتات والواجهة
var FACILITY_TARGET_ALIASES = {
  'مجمع الأقصر الطبي الدولي': 'مستشفى الأقصر الدولي',
  'المجمع الطبي الدولي': 'مستشفى الأقصر الدولي',
  'مستشفى طيبة التخصصي بإسنا': 'مستشفى طيبة التخصصي',
  'مستشفى حورس التخصصي بأرمنت': 'مستشفى حورس التخصصي',
  'مستشفى الأطفال التخصصي بالعديسات': 'مستشفى العديسات التخصصي',
  'مستشفى الأطفال التخصصي': 'مستشفى العديسات التخصصي',
  'مركز طب أسرة منشأة العماري': 'مركز طب منشأة العماري',
  'وحدة طب أسرة الزناقطة': 'مركز طب أسرة الزناقطة',
  'وحدة طب أسرة الخطباء': 'وحدة طب أسرة نجع الخطباء',
  'وحدة طب أسرة مدامود ابوطربوش': 'وحدة طب أسرة أبو طربوش',
  'وحدة طب أسرة القبلي قامولا': 'وحدة طب أسرة القبلي قمولا',
  'مركز طب اسرة الشهيد محمود ناصر محجوب': 'مركز طب أسرة الشهيد محمود ناصر',
  'وحدة طب أسرة حاجر الرزيقات': 'وحدة طب أسرة حاجر الرزيقات بحري',
  'وحدة طب أسرة ابودغار': 'وحدة طب أسرة أبو دغار',
  'مركز طب أسرة الشهيد محمد بغدادي': 'مركز طب أسرة الشهيد د. محمد بغدادي',
  'وحدة طب اسرة جزيرة ارمنت': 'وحدة طب أسرة جزيرة أرمنت الحيط',
  'وحدة طب أسرة حى القريه': 'وحدة طب أسرة القرية'
};

// الحفاظ على التوافق العكسي مع HOSPITAL_TARGETS
var HOSPITAL_TARGETS = FACILITY_TARGETS;

function normalizeArabicFacilityName(name) {
  return String(name || '')
    .trim()
    .replace(/[إأآا]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ّ/g, '')
    .replace(/\s+/g, ' ');
}

function getFacilityTarget(providerName, category) {
  if (!providerName) return null;
  var raw = String(providerName).trim();
  var canonical = FACILITY_TARGET_ALIASES[raw] || raw;
  var entry = FACILITY_TARGETS[canonical];

  if (!entry) {
    var normTarget = normalizeArabicFacilityName(canonical);
    var keys = Object.keys(FACILITY_TARGETS);
    for (var i = 0; i < keys.length; i++) {
      if (normalizeArabicFacilityName(keys[i]) === normTarget) {
        entry = FACILITY_TARGETS[keys[i]];
        break;
      }
    }
  }
  if (!entry) return null;

  var sample = entry.sample;
  var freq = entry.total_monthly;
  if (category && entry.breakdown && entry.breakdown[category] !== undefined) {
    sample = entry.breakdown[category];
    if (entry.freq_breakdown && entry.freq_breakdown[category] !== undefined) {
      freq = entry.freq_breakdown[category];
    }
  }
  return {
    entry: entry,
    total_monthly: freq,
    sample: sample,
    daily_avg: entry.breakdown && category && entry.breakdown[category] !== undefined
      ? Math.round((sample / 10) * 10) / 10
      : entry.daily_avg
  };
}

if (typeof window !== 'undefined') {
  window.FACILITY_TARGETS = FACILITY_TARGETS;
  window.HOSPITAL_TARGETS = HOSPITAL_TARGETS;
  window.getFacilityTarget = getFacilityTarget;
}
