function applyTheme(theme) {
  if (theme !== 'light' && theme !== 'dark') return;
  document.documentElement.dataset.theme = theme;
  document.getElementById('themeToggle').textContent = theme === 'dark' ? '☀️' : '🌙';
  document.getElementById('themeToggle').setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`);
  try {
    localStorage.setItem('quorb-theme', theme);
  } catch (error) {
    console.error('Unable to save the selected theme.', error);
  }
}

try {
  applyTheme(localStorage.getItem('quorb-theme') || 'dark');
} catch (error) {
  console.error('Unable to read the saved theme.', error);
  applyTheme('dark');
}

document.getElementById('themeToggle').addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(theme);
  if (window.parent !== window) {
    window.parent.postMessage({ type: 'quorb-theme-change', theme }, window.location.origin);
  }
});

window.addEventListener('message', (event) => {
  if (event.origin === window.location.origin && event.data?.type === 'quorb-theme') {
    applyTheme(event.data.theme);
  }
});

/* ======================================================================
   DATA
====================================================================== */
const KPIS = [
  {n:'12,430', l:'kpi_users', v:'dashboard', trend:'+4.2%', up:true},
  {n:'1,840', l:'kpi_sellers', v:'sellers', trend:'+1.8%', up:true},
  {n:'6,210', l:'kpi_businesses', v:'businesses', trend:'+2.1%', up:true},
  {n:'18,420', l:'kpi_listings', v:'products', trend:'+3.0%', up:true},
  {n:'127', l:'kpi_pending', v:'moderation', trend:'', up:false, flag:true},
  {n:'14', l:'kpi_blocked', v:'blocked', trend:'', up:false, flag:true},
  {n:'8', l:'kpi_reports', v:'reports', trend:'', up:false, flag:true},
  {n:'3', l:'kpi_critical', v:'notifications', trend:'', up:false, flag:true},
];

const ALERTS = [
  {sev:'high', title:'14 suspicious uploads detected', meta:'Automated Safety Check · 12 min ago', target:'moderation'},
  {sev:'high', title:'8 customer reports awaiting review', meta:'Report Center · 27 min ago', target:'reports'},
  {sev:'med', title:'3 sellers reached their violation threshold', meta:'Strike System · 1 hour ago', target:'strikes'},
  {sev:'med', title:'1 business has unusual activity', meta:'Business Analytics · 2 hours ago', target:'businesses'},
  {sev:'low', title:'2 government service records require verification', meta:'Government Services · 3 hours ago', target:'gov'},
];

const USERS = [
  {name:'Layla Haddad', id:'#4412', reg:'2024-03-11', active:'2 min ago', orders:14, bookings:6, reports:0, status:'active', risk:'low'},
  {name:'Omar Faris', id:'#3390', reg:'2023-11-02', active:'1 hr ago', orders:2, bookings:0, reports:1, status:'restricted', risk:'medium'},
  {name:'Nadia Younes', id:'#5521', reg:'2025-01-18', active:'5 min ago', orders:31, bookings:12, reports:0, status:'active', risk:'low'},
  {name:'Karim Aziz', id:'#1882', reg:'2022-06-30', active:'3 days ago', orders:0, bookings:0, reports:4, status:'suspended', risk:'high'},
  {name:'Sara Malik', id:'#6710', reg:'2025-05-04', active:'10 min ago', orders:8, bookings:3, reports:0, status:'active', risk:'low'},
  {name:'Yousef Rami', id:'#2201', reg:'2021-09-12', active:'2 hrs ago', orders:1, bookings:0, reports:2, status:'restricted', risk:'medium'},
  {name:'Huda Nasser', id:'#7742', reg:'2025-07-21', active:'just now', orders:5, bookings:2, reports:0, status:'active', risk:'low'},
  {name:'Adel Rostom', id:'#0921', reg:'2020-02-14', active:'2 weeks ago', orders:0, bookings:0, reports:9, status:'banned', risk:'high'},
];

const SELLERS = [
  {name:'Urban Store', biz:3, listings:82, orders:410, reports:2, violations:1, trust:76, status:'active'},
  {name:'Elite Barber Co.', biz:1, listings:6, orders:920, reports:0, violations:0, trust:96, status:'active'},
  {name:'Burger House', biz:2, listings:24, orders:1220, reports:0, violations:0, trust:91, status:'active'},
  {name:'FitZone Supplies', biz:1, listings:44, orders:88, reports:5, violations:3, trust:38, status:'restricted'},
  {name:'Nightlyfe Ent.', biz:1, listings:9, orders:12, reports:8, violations:4, trust:21, status:'suspended'},
  {name:'Slow Drip Co.', biz:1, listings:5, orders:301, reports:0, violations:0, trust:98, status:'active'},
];

const BIZ = [
  {name:'Burger House — Downtown', owner:'Burger House', cat:'Restaurants', loc:'Downtown', ver:'verified', rating:'4.8', listings:12, status:'active'},
  {name:'Elite Barber — Main St', owner:'Elite Barber Co.', cat:'Beauty', loc:'Main St', ver:'verified', rating:'4.9', listings:6, status:'active'},
  {name:'Urban Store — Warehouse', owner:'Urban Store', cat:'Shopping', loc:'Industrial Zone', ver:'pending', rating:'3.9', listings:82, status:'pending'},
  {name:'Nightlyfe Lounge', owner:'Nightlyfe Ent.', cat:'Entertainment', loc:'Riverside', ver:'rejected', rating:'2.1', listings:9, status:'suspended'},
];

const PRODUCTS = [
  {name:'Classic Cheeseburger', seller:'Burger House', cat:'Food', price:'$8.50', up:'Today 09:12', mod:'approved', risk:2},
  {name:'Fade Haircut', seller:'Elite Barber Co.', cat:'Beauty', price:'$12', up:'Today 08:40', mod:'approved', risk:1},
  {name:'Protein Powder 2kg', seller:'FitZone Supplies', cat:'Fitness', price:'$34', up:'Yesterday', mod:'pending', risk:41},
  {name:'Product Image #8821', seller:'Urban Store', cat:'Shopping', price:'—', up:'Today 14:32', mod:'quarantined', risk:93},
  {name:'Evening Gown', seller:'Urban Store', cat:'Shopping', price:'$120', up:'2 days ago', mod:'approved', risk:6},
];

const REPORTS = [
  {id:'#R-2291', target:'Product #8821 (Urban Store)', cat:'Sexual content', by:'User #4412', date:'Today 14:35', status:'pending'},
  {id:'#R-2290', target:'Seller: Nightlyfe Ent.', cat:'Fraud', by:'User #2201', date:'Today 13:02', status:'review'},
  {id:'#R-2288', target:'Review on Burger House', cat:'Harassment', by:'User #6710', date:'Yesterday', status:'resolved'},
  {id:'#R-2285', target:'Business: Urban Store', cat:'Fake business', by:'User #3390', date:'2 days ago', status:'pending'},
  {id:'#R-2281', target:'Video #7710', cat:'Dangerous content', by:'User #5521', date:'3 days ago', status:'resolved'},
];

const BLOCKED = [
  {c:'Product Image #8821', s:'Urban Store', reason:'Sexual / explicit content', date:'Today 14:33', by:'Automated System'},
  {c:'Video #7710', s:'Nightlyfe Ent.', reason:'Prohibited content, repeated', date:'Yesterday', by:'Admin Sarah'},
  {c:'Listing "XL Kitchen Knife Set"', s:'Urban Store', reason:'Dangerous product', date:'2 days ago', by:'Admin Omar'},
];

const STRIKES = [
  {seller:'Nightlyfe Ent.', strike:'3', reason:'Repeated explicit uploads', date:'Today', by:'Admin Sarah', appeal:'pending'},
  {seller:'FitZone Supplies', strike:'2', reason:'Fraudulent claims in description', date:'3 days ago', by:'Admin Omar', appeal:'—'},
  {seller:'Urban Store', strike:'1', reason:'Sexual content — removed', date:'Today', by:'Automated System', appeal:'—'},
];

const RULES = [
  {cat:'Sexual / Explicit Content', enabled:true, action:'Block', threshold:60, mod:'Admin Sarah · 2 days ago'},
  {cat:'Prohibited Adult Products', enabled:true, action:'Block', threshold:55, mod:'Admin Sarah · 2 days ago'},
  {cat:'Nudity', enabled:true, action:'Review', threshold:45, mod:'Admin Omar · 1 week ago'},
  {cat:'Violence', enabled:true, action:'Review', threshold:50, mod:'Admin Omar · 1 week ago'},
  {cat:'Drugs', enabled:true, action:'Block', threshold:60, mod:'Admin Sarah · 3 weeks ago'},
  {cat:'Fraud / Scam', enabled:true, action:'Block', threshold:65, mod:'Admin Ahmed · 1 month ago'},
  {cat:'Spam', enabled:true, action:'Block', threshold:70, mod:'System Default'},
  {cat:'Hate / Harassment', enabled:true, action:'Block', threshold:55, mod:'Admin Sarah · 1 month ago'},
  {cat:'Dangerous Products', enabled:true, action:'Review', threshold:50, mod:'Admin Omar · 2 weeks ago'},
];

const APPEALS = [
  {id:'#AP-114', seller:'Nightlyfe Ent.', decision:'Content Removed', date:'Today', reviewer:'Unassigned', status:'pending'},
  {id:'#AP-109', seller:'FitZone Supplies', decision:'Strike Issued', date:'3 days ago', reviewer:'Admin Ahmed', status:'under review'},
  {id:'#AP-101', seller:'Urban Store', decision:'Listing Blocked', date:'1 week ago', reviewer:'Admin Sarah', status:'rejected'},
];

const ADMINS = [
  {name:'Sarah Kassem', role:'Super Admin', login:'2 min ago', tfa:true, status:'active'},
  {name:'Omar Nabil', role:'Moderation Admin', login:'10 min ago', tfa:true, status:'active'},
  {name:'Ahmed Zaki', role:'Seller Manager', login:'1 hr ago', tfa:true, status:'active'},
  {name:'Dina Farouk', role:'Government Manager', login:'Yesterday', tfa:false, status:'active'},
  {name:'Mona Sami', role:'Support Agent', login:'3 hrs ago', tfa:true, status:'active'},
  {name:'Yara Adel', role:'Analyst', login:'2 days ago', tfa:true, status:'inactive'},
];

const AUDIT = [
  {t:'14:32', admin:'Sarah Kassem', action:'Suspended Seller', target:'#1882', prev:'Active', nw:'Suspended', reason:'Repeated policy violations'},
  {t:'14:41', admin:'Omar Nabil', action:'Approved Business', target:'#902', prev:'Pending', nw:'Approved', reason:'Verification complete'},
  {t:'14:47', admin:'Sarah Kassem', action:'Changed Safety Rule', target:'Nudity', prev:'Allow', nw:'Review', reason:'Policy update'},
  {t:'14:51', admin:'System', action:'Blocked Video', target:'#8821', prev:'Quarantined', nw:'Blocked', reason:'Risk score 93%'},
  {t:'15:03', admin:'Ahmed Zaki', action:'Restored User', target:'#4412', prev:'Restricted', nw:'Active', reason:'Appeal approved'},
];

const PERMS = ['View Users','Create Users','Edit Users','Suspend Users','View Sellers','Approve Sellers','Moderate Content','Change Safety Rules','View Revenue','Manage Government Services','Manage Admins','View Audit Logs'];
const ROLES_M = {
  'Super Admin': PERMS.map(()=>1),
  'Moderation Admin': [1,0,0,0,1,0,1,1,0,0,0,1],
  'Seller Manager': [1,0,1,0,1,1,0,0,0,0,0,0],
  'Government Manager': [1,0,0,0,0,0,0,0,0,1,0,0],
  'Support Agent': [1,0,1,0,1,0,0,0,0,0,0,0],
  'Finance Admin': [1,0,0,0,0,0,0,0,1,0,0,1],
  'Analyst': [1,0,0,0,1,0,0,0,1,0,0,1],
};

const NOTIFS = [
  {cat:'crit', ic:'🔴', text:'3 severe moderation alerts', time:'5 min ago'},
  {cat:'safety', ic:'🟠', text:'8 reports waiting for review', time:'27 min ago'},
  {cat:'seller', ic:'🟡', text:'5 sellers waiting for verification', time:'1 hr ago'},
  {cat:'gov', ic:'🏛', text:'2 government service records need verification', time:'3 hrs ago'},
  {cat:'system', ic:'🟢', text:'System operating normally', time:'Today, 06:00'},
];

/* ======================================================================
   i18n — core dashboard strings
====================================================================== */
const T = {
  cc_title:{ar:'سيتي'}, cc_sub:{ar:'مركز التحكم'},
  g_overview:{ar:'نظرة عامة'}, g_ops:{ar:'العمليات'}, g_safety:{ar:'السلامة والثقة'}, g_analytics:{ar:'التحليلات'}, g_system:{ar:'النظام'},
  nv_dashboard:{ar:'لوحة التحكم'}, nv_users:{ar:'المستخدمون'}, nv_sellers:{ar:'البائعون'}, nv_businesses:{ar:'الأعمال التجارية'},
  nv_products:{ar:'المنتجات والخدمات'}, nv_orders:{ar:'الطلبات والحجوزات'}, nv_reviews:{ar:'التقييمات'}, nv_events:{ar:'الفعاليات'}, nv_gov:{ar:'الخدمات الحكومية'},
  nv_moderation:{ar:'قائمة المراجعة'}, nv_reports:{ar:'البلاغات'}, nv_blocked:{ar:'المحتوى المحظور'}, nv_strikes:{ar:'مخالفات البائعين'},
  nv_saferules:{ar:'قواعد السلامة'}, nv_appeals:{ar:'الاستئنافات'}, nv_cityactivity:{ar:'نشاط المدينة'}, nv_analytics:{ar:'التحليلات'},
  nv_notifications:{ar:'الإشعارات'}, nv_admins:{ar:'حسابات المسؤولين'}, nv_roles:{ar:'الأدوار والصلاحيات'}, nv_audit:{ar:'سجل التدقيق'}, nv_settings:{ar:'الإعدادات'},
  foot_monitor:{ar:'مراقبة · كشف · تصرف'},
  gs_ph:{ar:'ابحث عن مستخدمين، بائعين، أعمال، أرقام تعريف...'},
  loc_all:{ar:'كل المدن'}, notif_center:{ar:'مركز الإشعارات'}, mark_read:{ar:'وضع الكل كمقروء'},
  dash_title:{ar:'ما الذي يحتاج انتباهك الآن؟'}, dash_sub:{ar:'نظرة عامة على المنصة · آخر تحديث قبل دقيقتين'}, export_report:{ar:'تصدير تقرير'},
  kpi_users:{ar:'المستخدمون'}, kpi_sellers:{ar:'البائعون'}, kpi_businesses:{ar:'الأعمال التجارية'}, kpi_listings:{ar:'القوائم'},
  kpi_pending:{ar:'قيد المراجعة'}, kpi_blocked:{ar:'محتوى محظور'}, kpi_reports:{ar:'بلاغات مفتوحة'}, kpi_critical:{ar:'تنبيهات حرجة'},
  platform_pulse:{ar:'نبض المنصة'}, live:{ar:'مباشر'}, needs_attention:{ar:'يحتاج انتباهك'}, view_all:{ar:'عرض الكل'},
  users_sub:{ar:'12,430 مستخدم مسجل'}, btn_export:{ar:'تصدير CSV'},
  tab_all:{ar:'الكل'}, tab_active:{ar:'نشط'}, tab_suspended:{ar:'موقوف'}, tab_restricted:{ar:'مقيد'}, tab_banned:{ar:'محظور'},
  tab_pending:{ar:'بانتظار التحقق'}, tab_products:{ar:'منتجات'}, tab_services:{ar:'خدمات'}, tab_rejected:{ar:'مرفوض'}, tab_removed:{ar:'محذوف'},
  tab_images:{ar:'صور'}, tab_videos:{ar:'فيديوهات'}, tab_text:{ar:'نصوص وقوائم'},
  tf_search_users:{ar:'ابحث بالاسم أو البريد أو الرقم...'}, filter_risk:{ar:'مستوى الخطورة'}, filter_date:{ar:'نطاق التاريخ'},
  col_user:{ar:'المستخدم'}, col_id:{ar:'الرقم'}, col_reg:{ar:'تاريخ التسجيل'}, col_lastactive:{ar:'آخر نشاط'},
  col_orders:{ar:'الطلبات'}, col_bookings:{ar:'الحجوزات'}, col_reports:{ar:'البلاغات'}, col_status:{ar:'الحالة'}, col_risk:{ar:'الخطورة'}, col_actions:{ar:'إجراءات'},
  pager_showing:{ar:'عرض ١–٨ من ١٢,٤٣٠'}, prev:{ar:'السابق'}, next:{ar:'التالي'},
  sellers_sub:{ar:'1,840 بائع مسجل'}, tf_search_sellers:{ar:'ابحث عن بائعين...'}, filter_trust:{ar:'درجة الثقة'},
  col_seller:{ar:'البائع'}, col_businesses:{ar:'الأعمال'}, col_listings:{ar:'القوائم'}, col_violations:{ar:'المخالفات'}, col_trust:{ar:'درجة الثقة'},
  biz_sub:{ar:'6,210 عمل تجاري مدرج'}, tf_search_biz:{ar:'ابحث عن أعمال تجارية...'},
  filter_category:{ar:'الفئة'}, filter_location:{ar:'الموقع'}, filter_verification:{ar:'التحقق'},
  col_business:{ar:'العمل التجاري'}, col_owner:{ar:'المالك'}, col_category:{ar:'الفئة'}, col_location:{ar:'الموقع'}, col_verification:{ar:'التحقق'}, col_rating:{ar:'التقييم'},
  prod_sub:{ar:'18,420 قائمة نشطة'}, col_item:{ar:'العنصر'}, col_price:{ar:'السعر'}, col_uploaded:{ar:'تاريخ الرفع'}, col_modstatus:{ar:'حالة المراجعة'},
  orders_sub:{ar:'4,902 هذا الشهر'}, col_customer:{ar:'العميل'}, col_type:{ar:'النوع'}, col_amount:{ar:'المبلغ'}, col_date:{ar:'التاريخ'},
  reviews_sub:{ar:'التقييمات المميزة والحديثة'}, col_reviewer:{ar:'المُقيّم'}, col_content:{ar:'المحتوى'},
  events_sub:{ar:'الفعاليات القادمة والمباشرة'}, col_event:{ar:'الفعالية'}, col_organizer:{ar:'المنظم'},
  gov_manager_title:{ar:'إدارة الخدمات الحكومية'}, gov_manager_sub:{ar:'المكاتب والخدمات والإعلانات العامة'}, add_office:{ar:'+ إضافة مكتب'},
  col_office:{ar:'المكتب'}, col_service:{ar:'الخدمة'}, col_hours:{ar:'ساعات العمل'}, col_closures:{ar:'الإغلاقات'},
  recent_change:{ar:'آخر تغيير:'}, gov_audit_example:{ar:'قامت المسؤولة سارة بتغيير وقت إغلاق مكتب الجوازات من 3:00 إلى 2:30 مساءً · قبل ساعتين'},
  mod_queue_title:{ar:'قائمة المراجعة'}, mod_queue_sub:{ar:'127 عنصرًا بانتظار المراجعة البشرية'}, view_pipeline:{ar:'عرض مسار العمل'},
  pipeline_title:{ar:'مسار مراجعة المحتوى'}, pl_upload:{ar:'الرفع'}, pl_auto:{ar:'فحص السلامة الآلي'}, pl_risk:{ar:'درجة الخطورة'}, pl_decision:{ar:'القرار'},
  pl_safe:{ar:'آمن ← نشر'}, pl_uncertain:{ar:'غير مؤكد ← مراجعة بشرية'}, pl_high:{ar:'خطورة عالية ← حظر'}, pl_severe:{ar:'مخالفة جسيمة/متكررة ← حظر + تنبيه'},
  report_center_title:{ar:'مركز البلاغات'}, report_center_sub:{ar:'8 بلاغات بانتظار المراجعة'}, tf_search_reports:{ar:'ابحث في البلاغات...'}, filter_status:{ar:'الحالة'},
  col_reportid:{ar:'رقم البلاغ'}, col_target:{ar:'الهدف'}, col_reportedby:{ar:'مقدّم البلاغ'},
  blocked_sub:{ar:'14 عنصرًا تمت إزالته عبر المراجعة الآلية أو اليدوية'}, col_reason:{ar:'السبب'}, col_blockedby:{ar:'حظر بواسطة'},
  strike_title:{ar:'مخالفات البائعين'}, strike_sub:{ar:'سلم التصعيد وسجل المخالفات'},
  strike1:{ar:'المخالفة الأولى'}, strike1d:{ar:'تحذير + إزالة المحتوى'}, strike2:{ar:'المخالفة الثانية'}, strike2d:{ar:'تقييد مؤقت للرفع'},
  strike3:{ar:'المخالفة الثالثة'}, strike3d:{ar:'إيقاف البائع'}, strike4:{ar:'مخالفة جسيمة'}, strike4d:{ar:'إيقاف فوري / حظر دائم'},
  col_strike:{ar:'المخالفة'}, col_issuedby:{ar:'صدرت بواسطة'}, col_appeal:{ar:'الاستئناف'},
  saferules_title:{ar:'قواعد السلامة'}, saferules_sub:{ar:'تهيئة فئات المراجعة الآلية · التغييرات تتطلب تأكيدًا'},
  col_enabled:{ar:'مفعّل'}, col_action:{ar:'الإجراء'}, col_threshold:{ar:'الحد'}, col_lastmodified:{ar:'آخر تعديل'},
  appeals_sub:{ar:'البائعون الذين يعترضون على قرارات المراجعة'}, col_appealid:{ar:'رقم الاستئناف'}, col_originaldecision:{ar:'القرار الأصلي'}, col_appeal_reviewer:{ar:'المراجع'},
  cityact_title:{ar:'نشاط المدينة'}, cityact_sub:{ar:'نشاط مجمّع ومجهول حسب المنطقة'},
  f_food:{ar:'مطاعم'}, f_fitness:{ar:'لياقة'}, f_beauty:{ar:'تجميل'}, f_ent:{ar:'ترفيه'}, f_gov:{ar:'حكومي'}, f_services:{ar:'خدمات'}, f_reports:{ar:'بلاغات'},
  cityact_placeholder:{ar:'خريطة حرارية على مستوى الأحياء — نشاط مجمّع فقط، دون كشف مواقع فردية'},
  cityact_downtown:{ar:'وسط المدينة'}, cityact_riverside:{ar:'ريفرسايد'}, cityact_active:{ar:'نشط'},
  analytics_sub:{ar:'افهم ما تحتاجه مدينتك فعليًا'},
  tab_user_an:{ar:'تحليلات المستخدمين'}, tab_seller_an:{ar:'تحليلات البائعين'}, tab_business_an:{ar:'تحليلات الأعمال'}, tab_search_an:{ar:'تحليلات البحث'},
  notif_sub:{ar:'جميع إشعارات النظام والسلامة'},
  admin_mgmt_title:{ar:'إدارة المسؤولين'}, admin_mgmt_sub:{ar:'صلاحيات محدودة عبر المنصة'}, invite_admin:{ar:'+ دعوة مسؤول'},
  col_admin:{ar:'المسؤول'}, col_role:{ar:'الدور'}, col_lastlogin:{ar:'آخر تسجيل دخول'}, col_2fa:{ar:'التحقق الثنائي'},
  roles_sub:{ar:'الإجراءات عالية الخطورة تتطلب صلاحيات مرتفعة'},
  audit_title:{ar:'سجل تدقيق المسؤولين'}, audit_sub:{ar:'سجل غير قابل للتعديل للإجراءات الحساسة'},
  tf_search_audit:{ar:'تصفية حسب المسؤول أو الإجراء أو الهدف...'},
  col_time:{ar:'الوقت'}, col_prev:{ar:'السابق'}, col_newval:{ar:'الجديد'},
  settings_sub:{ar:'إعدادات المنصة والأمان'}, security_title:{ar:'الأمان'}, s_2fa:{ar:'التحقق الثنائي'}, s_enabled:{ar:'مفعّل'},
  s_session:{ar:'مهلة الجلسة'}, s_loginhistory:{ar:'سجل تسجيل الدخول'}, s_view:{ar:'عرض ←'}, s_activesessions:{ar:'الجلسات النشطة'}, s_manage:{ar:'إدارة ←'},
  general_title:{ar:'عام'}, s_platform:{ar:'اسم المنصة'}, s_defaultlang:{ar:'اللغة الافتراضية'}, s_english:{ar:'الإنجليزية'}, s_timezone:{ar:'المنطقة الزمنية'},
  reason_label:{ar:'السبب'}, cancel:{ar:'إلغاء'}, confirm:{ar:'تأكيد'},
};

let currentLang='en';
function tr(key){ return (currentLang==='ar' && T[key] && T[key].ar) ? T[key].ar : null; }

function applyStaticI18n(){
  document.querySelectorAll('[data-i18n]').forEach(el=>{
    if(!el.dataset.orig) el.dataset.orig = el.innerHTML;
    const key = el.dataset.i18n;
    el.innerHTML = tr(key) || el.dataset.orig;
  });
  document.querySelectorAll('[data-i18n-ph]').forEach(el=>{
    if(!el.dataset.origph) el.dataset.origph = el.placeholder;
    const key = el.dataset.i18nPh;
    el.placeholder = tr(key) || el.dataset.origph;
  });
}

function setLang(lang){
  currentLang = lang;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang==='ar' ? 'rtl' : 'ltr';
  document.documentElement.classList.toggle('rtl', lang==='ar');
  document.getElementById('segEN').classList.toggle('active', lang==='en');
  document.getElementById('segAR').classList.toggle('active', lang==='ar');
  applyStaticI18n();
  renderAll(); // re-render dynamic tables so their translated labels refresh
}
document.getElementById('langToggle').addEventListener('click', ()=> setLang(currentLang==='en'?'ar':'en'));

/* ======================================================================
   NAVIGATION
====================================================================== */
document.querySelectorAll('.nav-item[data-view]').forEach(item=>{
  item.addEventListener('click', ()=>{
    document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
    item.classList.add('active');
    const v = item.dataset.view;
    document.querySelectorAll('.view').forEach(s=>s.classList.remove('active'));
    document.getElementById('view-'+v).classList.add('active');
    const label = item.querySelector('[data-i18n]');
    document.getElementById('breadcrumb').textContent = label ? label.textContent : v;
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarScrim').classList.remove('show');
    window.scrollTo({top:0, behavior:'smooth'});
  });
});
function goView(v){
  const item = document.querySelector('.nav-item[data-view="'+v+'"]');
  if(item) item.click();
}
document.getElementById('hamburgerBtn').addEventListener('click', ()=>{
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebarScrim').classList.add('show');
});
document.getElementById('sidebarScrim').addEventListener('click', ()=>{
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarScrim').classList.remove('show');
});

/* ======================================================================
   TOAST
====================================================================== */
function toast(msg, danger){
  const wrap = document.getElementById('toastWrap');
  const el = document.createElement('div');
  el.className = 'toast' + (danger ? ' danger' : '');
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(()=>{ el.style.opacity='0'; el.style.transition='opacity .3s'; setTimeout(()=>el.remove(),300); }, 3200);
}
function unavailableAction(){
  toast(currentLang==='ar' ? 'هذا الإجراء غير متصل بواجهة الإدارة الفعلية.' : 'This action is not connected to the live admin API.', true);
}

/* ======================================================================
   CONFIRM MODAL (reason required for destructive actions)
====================================================================== */
const confirmOverlay = document.getElementById('confirmOverlay');
let pendingConfirm = null;
function askConfirm(title, sub, onConfirm){
  document.getElementById('confirmTitle').textContent = title;
  document.getElementById('confirmSub').textContent = sub;
  document.getElementById('confirmReason').value = '';
  pendingConfirm = onConfirm;
  confirmOverlay.classList.add('show');
}
document.getElementById('confirmCancel').addEventListener('click', ()=> confirmOverlay.classList.remove('show'));
document.getElementById('confirmOk').addEventListener('click', ()=>{
  const reason = document.getElementById('confirmReason').value.trim();
  if(!reason){ toast(currentLang==='ar' ? 'الرجاء إدخال سبب' : 'Please provide a reason', true); return; }
  confirmOverlay.classList.remove('show');
  if(pendingConfirm) pendingConfirm(reason);
});

/* ======================================================================
   DRAWER (user / seller profile)
====================================================================== */
const drawerOverlay = document.getElementById('drawerOverlay');
const profileDrawer = document.getElementById('profileDrawer');
function openDrawer(){ drawerOverlay.classList.add('show'); profileDrawer.classList.add('show'); }
function closeDrawer(){ drawerOverlay.classList.remove('show'); profileDrawer.classList.remove('show'); }
drawerOverlay.addEventListener('click', closeDrawer);
document.getElementById('drawerClose').addEventListener('click', closeDrawer);

function openUserProfile(u){
  document.getElementById('drawerName').textContent = u.name;
  document.getElementById('drawerSub').textContent = u.id + ' · ' + (currentLang==='ar'?'مسجل منذ ':'Registered ') + u.reg;
  const tl = [
    ['14:24', currentLang==='ar'?'تسجيل الدخول':'Logged in'],
    ['14:31', currentLang==='ar'?'بحث عن "مطاعم قريبة"':'Searched "restaurants nearby"'],
    ['14:34', currentLang==='ar'?'عرض مطعم برجر هاوس':'Viewed Burger House'],
    ['14:38', currentLang==='ar'?'حجز خدمة':'Booked a service'],
    ['14:44', currentLang==='ar'?'أرسل تقييمًا':'Submitted a review'],
  ];
  document.getElementById('drawerBody').innerHTML = `
    <div class="chart-grid" style="grid-template-columns:1fr 1fr; margin-bottom:18px;">
      <div class="panel"><div class="kpi-num" style="font-size:20px">${u.orders}</div><div class="kpi-label">${currentLang==='ar'?'الطلبات':'Orders'}</div></div>
      <div class="panel"><div class="kpi-num" style="font-size:20px">${u.bookings}</div><div class="kpi-label">${currentLang==='ar'?'الحجوزات':'Bookings'}</div></div>
      <div class="panel"><div class="kpi-num" style="font-size:20px">${u.reports}</div><div class="kpi-label">${currentLang==='ar'?'بلاغات مقدمة':'Reports filed'}</div></div>
      <div class="panel"><div class="kpi-num" style="font-size:20px"><span class="badge-status ${u.status}">${statusLabel(u.status)}</span></div><div class="kpi-label">${currentLang==='ar'?'الحالة':'Status'}</div></div>
    </div>
    <div class="section-title" style="margin-bottom:8px;">${currentLang==='ar'?'المخطط الزمني للنشاط':'Activity Timeline'}</div>
    <div class="timeline">${tl.map(t=>`<div class="tl-item"><div class="tl-time">${t[0]}</div><div class="tl-text">${t[1]}</div></div>`).join('')}</div>
    <div class="section-title" style="margin:20px 0 10px;">${currentLang==='ar'?'إجراءات المسؤول':'Admin Actions'}</div>
    <div style="display:flex; flex-wrap:wrap; gap:8px;">
      <button class="btn warn sm" onclick="askConfirm('${currentLang==='ar'?'تحذير المستخدم؟':'Warn User?'}','${u.name} — ${u.id}', r=>{toast('${currentLang==='ar'?'تم إرسال التحذير':'Warning sent'}'); closeDrawer();})">${currentLang==='ar'?'تحذير':'Warn'}</button>
      <button class="btn sm" onclick="askConfirm('${currentLang==='ar'?'تقييد المستخدم؟':'Restrict User?'}','${u.name} — ${u.id}', r=>{toast('${currentLang==='ar'?'تم تقييد المستخدم':'User restricted'}'); closeDrawer();})">${currentLang==='ar'?'تقييد':'Restrict'}</button>
      <button class="btn danger sm" onclick="askConfirm('${currentLang==='ar'?'إيقاف المستخدم؟':'Suspend User?'}','${u.name} — ${u.id}', r=>{toast('${currentLang==='ar'?'تم إيقاف المستخدم':'User suspended'}', true); closeDrawer();})">${currentLang==='ar'?'إيقاف':'Suspend'}</button>
      <button class="btn danger sm" onclick="askConfirm('${currentLang==='ar'?'حظر المستخدم؟':'Ban User?'}','${u.name} — ${u.id}', r=>{toast('${currentLang==='ar'?'تم حظر المستخدم':'User banned'}', true); closeDrawer();})">${currentLang==='ar'?'حظر':'Ban'}</button>
      <button class="btn ghost sm" onclick="toast('${currentLang==='ar'?'تمت استعادة الحساب':'Account restored'}'); closeDrawer();">${currentLang==='ar'?'استعادة الحساب':'Restore Account'}</button>
    </div>
  `;
  openDrawer();
}

function openSellerProfile(s){
  document.getElementById('drawerName').textContent = s.name;
  document.getElementById('drawerSub').textContent = (currentLang==='ar'?'ملف مخاطر البائع':'Seller Trust Profile');
  const riskColor = s.trust>70? 'var(--green)' : s.trust>40? 'var(--amber)' : 'var(--red)';
  const riskLabel = s.trust>70? (currentLang==='ar'?'مخاطرة منخفضة':'Low Risk') : s.trust>40? (currentLang==='ar'?'مخاطرة متوسطة':'Medium Risk') : (currentLang==='ar'?'مخاطرة عالية':'High Risk');
  document.getElementById('drawerBody').innerHTML = `
    <div class="panel" style="text-align:center; margin-bottom:18px;">
      <div class="risk-score" style="color:${riskColor}">${s.trust}<span style="font-size:16px; color:var(--text-dim)">/100</span></div>
      <div class="badge-status" style="background:${riskColor}22; color:${riskColor}; margin-top:6px;">${riskLabel}</div>
      <div class="risk-meter" style="margin-top:14px;"><i style="width:${s.trust}%; background:${riskColor};"></i></div>
    </div>
    <div class="legend-list" style="margin-bottom:18px;">
      <div class="legend-row"><span>${currentLang==='ar'?'حالة التحقق':'Verification status'}</span><b>${currentLang==='ar'?'موثّق':'Verified'}</b></div>
      <div class="legend-row"><span>${currentLang==='ar'?'عمر الحساب':'Account age'}</span><b>2.4 yrs</b></div>
      <div class="legend-row"><span>${currentLang==='ar'?'بلاغات العملاء':'Customer reports'}</span><b>${s.reports}</b></div>
      <div class="legend-row"><span>${currentLang==='ar'?'القوائم المزالة':'Removed listings'}</span><b>${s.violations}</b></div>
      <div class="legend-row"><span>${currentLang==='ar'?'معدل الاسترجاع':'Refund rate'}</span><b>3.2%</b></div>
      <div class="legend-row"><span>${currentLang==='ar'?'رضا العملاء':'Customer satisfaction'}</span><b>4.6/5</b></div>
    </div>
    <div style="display:flex; flex-wrap:wrap; gap:8px;">
      <button class="btn sm" onclick="toast('${currentLang==='ar'?'تمت الموافقة':'Approved'}'); closeDrawer();">${currentLang==='ar'?'موافقة':'Approve'}</button>
      <button class="btn sm" onclick="toast('${currentLang==='ar'?'تم طلب التحقق':'Verification requested'}'); closeDrawer();">${currentLang==='ar'?'طلب تحقق':'Request Verification'}</button>
      <button class="btn warn sm" onclick="askConfirm('${currentLang==='ar'?'تحذير البائع؟':'Warn Seller?'}','${s.name}', r=>{toast('${currentLang==='ar'?'تم إرسال التحذير':'Warning sent'}'); closeDrawer();})">${currentLang==='ar'?'تحذير':'Warn'}</button>
      <button class="btn warn sm" onclick="askConfirm('${currentLang==='ar'?'إيقاف القوائم؟':'Pause Listings?'}','${s.name}', r=>{toast('${currentLang==='ar'?'تم إيقاف القوائم':'Listings paused'}'); closeDrawer();})">${currentLang==='ar'?'إيقاف القوائم':'Pause Listings'}</button>
      <button class="btn danger sm" onclick="askConfirm('${currentLang==='ar'?'إيقاف البائع؟':'Suspend Seller?'}','${s.name}', r=>{toast('${currentLang==='ar'?'تم إيقاف البائع':'Seller suspended'}', true); closeDrawer();})">${currentLang==='ar'?'إيقاف':'Suspend'}</button>
      <button class="btn danger sm" onclick="askConfirm('${currentLang==='ar'?'حظر البائع؟':'Ban Seller?'}','${s.name}', r=>{toast('${currentLang==='ar'?'تم حظر البائع':'Seller banned'}', true); closeDrawer();})">${currentLang==='ar'?'حظر':'Ban'}</button>
    </div>
  `;
  openDrawer();
}

function statusLabel(s){
  const map = {active:{en:'Active',ar:'نشط'}, suspended:{en:'Suspended',ar:'موقوف'}, restricted:{en:'Restricted',ar:'مقيد'}, banned:{en:'Banned',ar:'محظور'}, pending:{en:'Pending',ar:'قيد الانتظار'}, approved:{en:'Approved',ar:'موافق عليه'}, quarantined:{en:'Quarantined',ar:'محجور'}, rejected:{en:'Rejected',ar:'مرفوض'}};
  const m = map[s]; if(!m) return s;
  return currentLang==='ar' ? m.ar : m.en;
}

/* ======================================================================
   RENDER: DASHBOARD KPI + ALERTS + PULSE
====================================================================== */
function renderKPIs(){
  const grid = document.getElementById('kpiGrid');
  grid.innerHTML = KPIS.map(k=>`
    <div class="kpi-card ${k.flag?'flag':''}" onclick="goView('${k.v}')">
      <div class="kpi-num">${k.n}</div>
      <div class="kpi-label"><span>${tr(k.l)||labelFallback(k.l)}</span>${k.trend?`<span class="kpi-trend ${k.up?'up':''}">${k.trend}</span>`:''}</div>
    </div>`).join('');
}
function labelFallback(key){
  const map = {kpi_users:'Users',kpi_sellers:'Sellers',kpi_businesses:'Businesses',kpi_listings:'Listings',kpi_pending:'Pending Moderation',kpi_blocked:'Blocked Uploads',kpi_reports:'Open Reports',kpi_critical:'Critical Alerts'};
  return map[key]||key;
}

function renderAlerts(){
  const list = document.getElementById('alertList');
  const sevMap = {high:'', med:'med', low:'low'};
  const actionsEn = ['Investigate','Resolve','Dismiss'];
  const actionsAr = ['تحقيق','حل','رفض'];
  list.innerHTML = ALERTS.map(a=>`
    <div class="alert-card ${sevMap[a.sev]}">
      <div class="alert-sev">${a.sev==='high'?(currentLang==='ar'?'عالٍ':'HIGH'):a.sev==='med'?(currentLang==='ar'?'متوسط':'MED'):(currentLang==='ar'?'منخفض':'LOW')}</div>
      <div class="alert-body"><div class="alert-title">${a.title}</div><div class="alert-meta">${a.meta}</div></div>
      <div class="alert-actions">
        ${(currentLang==='ar'?actionsAr:actionsEn).map((act,i)=>`<button class="btn sm ${i===0?'pri':'ghost'}" onclick="${i===0?`goView('${a.target}')`:'unavailableAction()'}">${act}</button>`).join('')}
      </div>
    </div>`).join('');
}

const PULSE_DATA = {
  '1h':[4,6,3,8,5,9,7,10,6,8,12,9],
  '24h':[12,18,9,22,15,30,25,40,32,28,45,38],
  '7d':[80,95,70,110,90,130,105],
  '30d':[210,240,190,260,300,280,320,290,310,340,330,360],
};
let pulseRange = '1h';
function renderPulse(){
  const data = PULSE_DATA[pulseRange];
  const max = Math.max(...data);
  document.getElementById('pulseChart').innerHTML = data.map(v=>`<div class="bar" data-v="${v}" style="height:${(v/max*100)}%"></div>`).join('');
  const legendItems = [
    [currentLang==='ar'?'مستخدمون جدد':'New users', 'var(--teal)', Math.round(data[data.length-1]*3.1)],
    [currentLang==='ar'?'بائعون جدد':'New sellers', 'var(--amber)', Math.round(data[data.length-1]*0.4)],
    [currentLang==='ar'?'طلبات':'Orders', 'var(--green)', Math.round(data[data.length-1]*5.2)],
    [currentLang==='ar'?'عمليات بحث':'Searches', 'var(--text-soft)', Math.round(data[data.length-1]*12)],
    [currentLang==='ar'?'إجراءات مراجعة':'Moderation actions', 'var(--red)', Math.round(data[data.length-1]*0.8)],
  ];
  document.getElementById('pulseLegend').innerHTML = legendItems.map(l=>`
    <div class="legend-row"><span><span class="legend-dot" style="background:${l[1]}"></span>${l[0]}</span><b>${l[2]}</b></div>`).join('');
}
document.getElementById('pulseRange').addEventListener('click', e=>{
  if(e.target.tagName!=='BUTTON') return;
  document.querySelectorAll('#pulseRange button').forEach(b=>b.classList.remove('on'));
  e.target.classList.add('on');
  pulseRange = e.target.dataset.r;
  renderPulse();
});

/* ======================================================================
   RENDER: USERS TABLE
====================================================================== */
function renderUsers(){
  document.getElementById('userTbody').innerHTML = USERS.map((u,i)=>`
    <tr>
      <td onclick="event.stopPropagation()"><input type="checkbox" class="userChk" data-i="${i}"></td>
      <td onclick="openUserProfile(USERS[${i}])"><div class="row-flex"><span class="avatar-sm">${u.name[0]}</span><div><div class="cell-main">${u.name}</div></div></div></td>
      <td class="cell-sub" onclick="openUserProfile(USERS[${i}])">${u.id}</td>
      <td onclick="openUserProfile(USERS[${i}])">${u.reg}</td>
      <td onclick="openUserProfile(USERS[${i}])">${u.active}</td>
      <td onclick="openUserProfile(USERS[${i}])">${u.orders}</td>
      <td onclick="openUserProfile(USERS[${i}])">${u.bookings}</td>
      <td onclick="openUserProfile(USERS[${i}])">${u.reports}</td>
      <td onclick="openUserProfile(USERS[${i}])"><span class="badge-status ${u.status}"><span class="dot"></span>${statusLabel(u.status)}</span></td>
      <td onclick="openUserProfile(USERS[${i}])"><span class="badge-status ${u.risk}">${u.risk==='low'?(currentLang==='ar'?'منخفض':'Low'):u.risk==='medium'?(currentLang==='ar'?'متوسط':'Medium'):(currentLang==='ar'?'عالٍ':'High')}</span></td>
      <td onclick="event.stopPropagation()"><button class="btn sm ghost" onclick="openUserProfile(USERS[${i}])">${currentLang==='ar'?'عرض':'View'}</button></td>
    </tr>`).join('');
  bindBulk('userChk','userBulkBar','userBulkCount');
}
function bindBulk(chkClass, barId, countId){
  const boxes = document.querySelectorAll('.'+chkClass);
  boxes.forEach(b=> b.addEventListener('change', updateBulk));
  function updateBulk(){
    const checked = document.querySelectorAll('.'+chkClass+':checked').length;
    const bar = document.getElementById(barId);
    bar.classList.toggle('show', checked>0);
    document.getElementById(countId).textContent = checked + (currentLang==='ar'?' محدد':' selected');
  }
}
document.getElementById('userSelAll').addEventListener('change', e=>{
  document.querySelectorAll('.userChk').forEach(c=> c.checked = e.target.checked);
  document.querySelectorAll('.userChk')[0]?.dispatchEvent(new Event('change'));
});
document.getElementById('userBulkBar').addEventListener('click', e=>{
  if(e.target.tagName!=='BUTTON') return;
  toast(currentLang==='ar'?'تم تنفيذ الإجراء الجماعي':'Bulk action applied', e.target.dataset.act==='suspend');
});
document.getElementById('userSearch').addEventListener('input', e=>{
  const q = e.target.value.toLowerCase();
  document.querySelectorAll('#userTbody tr').forEach(tr=>{
    tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
});
document.getElementById('userTabs').addEventListener('click', e=>{
  if(!e.target.classList.contains('tab')) return;
  document.querySelectorAll('#userTabs .tab').forEach(t=>t.classList.remove('on'));
  e.target.classList.add('on');
  const tab = e.target.dataset.tab;
  document.querySelectorAll('#userTbody tr').forEach((tr,i)=>{
    tr.style.display = (tab==='all' || USERS[i].status===tab) ? '' : 'none';
  });
});

/* ======================================================================
   RENDER: SELLERS
====================================================================== */
function renderSellers(){
  document.getElementById('sellerTbody').innerHTML = SELLERS.map((s,i)=>{
    const rc = s.trust>70?'var(--green)':s.trust>40?'var(--amber)':'var(--red)';
    return `<tr onclick="openSellerProfile(SELLERS[${i}])">
      <td><div class="row-flex"><span class="avatar-sm">${s.name[0]}</span><div class="cell-main">${s.name}</div></div></td>
      <td>${s.biz}</td><td>${s.listings}</td><td>${s.orders}</td><td>${s.reports}</td><td>${s.violations}</td>
      <td><div style="display:flex; align-items:center; gap:8px;"><b style="color:${rc}">${s.trust}</b><div class="risk-meter" style="width:60px;"><i style="width:${s.trust}%; background:${rc};"></i></div></div></td>
      <td><span class="badge-status ${s.status}">${statusLabel(s.status)}</span></td>
      <td onclick="event.stopPropagation()"><button class="btn sm ghost" onclick="openSellerProfile(SELLERS[${i}])">${currentLang==='ar'?'عرض':'View'}</button></td>
    </tr>`;
  }).join('');
}

/* ======================================================================
   RENDER: BUSINESSES / PRODUCTS / ORDERS / REVIEWS / EVENTS / GOV
====================================================================== */
function renderBiz(){
  document.getElementById('bizTbody').innerHTML = BIZ.map(b=>`
    <tr><td class="cell-main">${b.name}</td><td>${b.owner}</td><td>${b.cat}</td><td>${b.loc}</td>
    <td><span class="badge-status ${b.ver==='verified'?'active':b.ver==='pending'?'pending':'rejected'}">${b.ver}</span></td>
    <td>★ ${b.rating}</td><td>${b.listings}</td><td><span class="badge-status ${b.status}">${statusLabel(b.status)}</span></td>
    <td><button class="btn sm ghost">${currentLang==='ar'?'إدارة':'Manage'}</button></td></tr>`).join('');
}
function renderProducts(){
  document.getElementById('prodTbody').innerHTML = PRODUCTS.map(p=>{
    const rc = p.risk>70?'var(--red)':p.risk>30?'var(--amber)':'var(--green)';
    return `<tr><td class="cell-main">${p.name}</td><td>${p.seller}</td><td>${p.cat}</td><td>${p.price}</td><td class="cell-sub">${p.up}</td>
    <td><span class="badge-status ${p.mod}">${statusLabel(p.mod)}</span></td>
    <td><b style="color:${rc}">${p.risk}%</b></td>
    <td><button class="btn sm ghost">${currentLang==='ar'?'مراجعة':'Review'}</button></td></tr>`;
  }).join('');
}
const ORDERS = [
  {id:'#O-9021', c:'Layla Haddad', b:'Burger House', type:'Order', amt:'$24', date:'Today 12:10', status:'active'},
  {id:'#O-9019', c:'Sara Malik', b:'Elite Barber Co.', type:'Booking', amt:'$12', date:'Today 11:40', status:'active'},
  {id:'#O-9014', c:'Nadia Younes', b:'Slow Drip Co.', type:'Order', amt:'$6', date:'Today 09:15', status:'active'},
];
const REVIEWS = [
  {r:'Karim Aziz', b:'Urban Store', rating:'2★', content:'Item not as described...', status:'pending'},
  {r:'Huda Nasser', b:'Burger House', rating:'5★', content:'Amazing service, fast delivery.', status:'approved'},
];
const EVENTS = [
  {name:'City Music Festival', org:'City Events Co.', date:'Sep 6, 2026', loc:'Riverside Park', status:'active'},
  {name:'Night Market', org:'Downtown Assoc.', date:'Sep 5, 2026', loc:'Downtown', status:'active'},
];
const GOV = [
  {office:'Passport Office', service:'Passport Renewal', hours:'8:00–14:30', closures:'None', status:'active'},
  {office:'Vehicle Licensing', service:'Driving License', hours:'8:00–15:00', closures:'Sep 10', status:'active'},
];
function renderSimple(){
  document.getElementById('orderTbody').innerHTML = ORDERS.map(o=>`<tr><td class="cell-sub">${o.id}</td><td>${o.c}</td><td>${o.b}</td><td>${o.type}</td><td>${o.amt}</td><td class="cell-sub">${o.date}</td><td><span class="badge-status ${o.status}">${statusLabel(o.status)}</span></td></tr>`).join('');
  document.getElementById('reviewTbody').innerHTML = REVIEWS.map(r=>`<tr><td>${r.r}</td><td>${r.b}</td><td>${r.rating}</td><td>${r.content}</td><td><span class="badge-status ${r.status}">${statusLabel(r.status)}</span></td><td><button class="btn sm ghost">${currentLang==='ar'?'مراجعة':'Review'}</button></td></tr>`).join('');
  document.getElementById('eventTbody').innerHTML = EVENTS.map(e=>`<tr><td class="cell-main">${e.name}</td><td>${e.org}</td><td>${e.date}</td><td>${e.loc}</td><td><span class="badge-status ${e.status}">${statusLabel(e.status)}</span></td><td><button class="btn sm ghost">${currentLang==='ar'?'إدارة':'Manage'}</button></td></tr>`).join('');
  document.getElementById('govTbody').innerHTML = GOV.map(g=>`<tr><td class="cell-main">${g.office}</td><td>${g.service}</td><td>${g.hours}</td><td>${g.closures}</td><td><span class="badge-status ${g.status}">${statusLabel(g.status)}</span></td><td><button class="btn sm ghost">${currentLang==='ar'?'تعديل':'Edit'}</button></td></tr>`).join('');
}

/* ======================================================================
   RENDER: MODERATION QUEUE (quarantine cards)
====================================================================== */
const QUEUE = [
  {seller:'Urban Store', type:'Product Image', up:'14:32', risk:93, cat:'Sexual Content', prev:2},
  {seller:'FitZone Supplies', type:'Product Description', up:'13:10', risk:41, cat:'Fraud / Scam', prev:0},
  {seller:'Nightlyfe Ent.', type:'Video', up:'12:55', risk:91, cat:'Sexual Content', prev:1},
  {seller:'Urban Store', type:'Business Image', up:'11:20', risk:28, cat:'Uncertain', prev:2},
  {seller:'New Seller #221', type:'Profile Image', up:'10:05', risk:15, cat:'Uncertain', prev:0},
  {seller:'Nightlyfe Ent.', type:'Advertisement', up:'09:44', risk:76, cat:'Nudity', prev:1},
];
function renderQueue(){
  document.getElementById('qGrid').innerHTML = QUEUE.map((q,i)=>{
    const rc = q.risk>70?'var(--red)':q.risk>40?'var(--amber)':'var(--green)';
    return `<div class="q-card">
      <div class="q-thumb" id="qthumb${i}"><span class="lock">🔒</span></div>
      <div class="q-body">
        <div class="q-top"><div><div class="cell-main" style="font-size:13px">${q.seller}</div><div class="cell-sub">${q.type} · ${q.up}</div></div><div class="q-risk" style="color:${rc}">${q.risk}%</div></div>
        <div class="q-meta">${currentLang==='ar'?'الفئة':'Category'}: ${q.cat}<br>${currentLang==='ar'?'مخالفات سابقة':'Previous violations'}: ${q.prev}</div>
        <div style="margin-bottom:10px;"><span class="badge-status pending">${currentLang==='ar'?'محجور':'QUARANTINED'}</span></div>
        <div class="q-actions">
          <button class="btn sm ghost" onclick="revealThumb(${i})">${currentLang==='ar'?'معاينة مقيدة':'Reveal (restricted)'}</button>
          <button class="btn sm" onclick="toast('${currentLang==='ar'?'تمت الموافقة':'Approved'}')">${currentLang==='ar'?'موافقة':'Approve'}</button>
          <button class="btn sm warn" onclick="toast('${currentLang==='ar'?'تم رفضه':'Rejected'}', true)">${currentLang==='ar'?'رفض':'Reject'}</button>
          <button class="btn sm danger" onclick="askConfirm('${currentLang==='ar'?'إصدار مخالفة للبائع؟':'Issue Strike to Seller?'}','${q.seller}', r=>toast('${currentLang==='ar'?'تم إصدار المخالفة':'Strike issued'}', true))">${currentLang==='ar'?'إصدار مخالفة':'Issue Strike'}</button>
          <button class="btn sm ghost" onclick="toast('${currentLang==='ar'?'تم التصعيد':'Escalated'}')">${currentLang==='ar'?'تصعيد':'Escalate'}</button>
        </div>
      </div>
    </div>`;
  }).join('');
}
function revealThumb(i){
  const el = document.getElementById('qthumb'+i);
  el.classList.toggle('revealed');
  toast(currentLang==='ar' ? 'معاينة مقيدة مسجلة في سجل التدقيق' : 'Restricted preview logged to audit trail');
}

/* ======================================================================
   RENDER: REPORTS / BLOCKED / STRIKES / RULES / APPEALS
====================================================================== */
function renderReports(){
  document.getElementById('reportTbody').innerHTML = REPORTS.map(r=>`
    <tr><td class="cell-sub">${r.id}</td><td>${r.target}</td><td>${r.cat}</td><td>${r.by}</td><td class="cell-sub">${r.date}</td>
    <td><span class="badge-status ${r.status}">${statusLabel(r.status)}</span></td>
    <td><button class="btn sm ghost" onclick="toast('${currentLang==='ar'?'قيد التحقيق':'Investigating'}')">${currentLang==='ar'?'تحقيق':'Investigate'}</button></td></tr>`).join('');
}
function renderBlocked(){
  document.getElementById('blockedTbody').innerHTML = BLOCKED.map(b=>`
    <tr><td class="cell-main">${b.c}</td><td>${b.s}</td><td>${b.reason}</td><td class="cell-sub">${b.date}</td><td>${b.by}</td>
    <td><button class="btn sm ghost">${currentLang==='ar'?'عرض':'View'}</button></td></tr>`).join('');
}
function renderStrikes(){
  document.getElementById('strikeTbody').innerHTML = STRIKES.map(s=>`
    <tr><td class="cell-main">${s.seller}</td><td><span class="badge-status ${s.strike==='3'?'high':s.strike==='2'?'medium':'low'}">${currentLang==='ar'?'مخالفة':'Strike'} ${s.strike}</span></td>
    <td>${s.reason}</td><td class="cell-sub">${s.date}</td><td>${s.by}</td><td>${s.appeal}</td></tr>`).join('');
}
function renderRules(){
  document.getElementById('ruleTbody').innerHTML = RULES.map((r,i)=>`
    <tr><td class="cell-main">${r.cat}</td>
    <td><label style="position:relative; display:inline-block; width:36px; height:20px;">
      <input type="checkbox" ${r.enabled?'checked':''} style="opacity:0; width:0; height:0;" onchange="askConfirm('${currentLang==='ar'?'تغيير قاعدة السلامة؟':'Change Safety Rule?'}','${r.cat}', reason=>toast('${currentLang==='ar'?'تم تحديث القاعدة':'Rule updated'}'))">
      <span style="position:absolute; inset:0; background:${r.enabled?'var(--teal)':'var(--panel-3)'}; border-radius:20px;"></span>
    </label></td>
    <td><span class="badge-status ${r.action==='Block'?'high':r.action==='Review'?'medium':'low'}">${r.action}</span></td>
    <td>${r.threshold}%</td><td class="cell-sub">${r.mod}</td>
    <td><button class="btn sm ghost" onclick="askConfirm('${currentLang==='ar'?'تعديل القاعدة؟':'Edit Rule?'}','${r.cat}', reason=>toast('${currentLang==='ar'?'تم الحفظ':'Saved'}'))">${currentLang==='ar'?'تعديل':'Edit'}</button></td></tr>`).join('');
}
function renderAppeals(){
  document.getElementById('appealTbody').innerHTML = APPEALS.map(a=>`
    <tr><td class="cell-sub">${a.id}</td><td>${a.seller}</td><td>${a.decision}</td><td class="cell-sub">${a.date}</td><td>${a.reviewer}</td>
    <td><span class="badge-status ${a.status.replace(' ','')==='underreview'?'pending':a.status}">${a.status}</span></td>
    <td><button class="btn sm ghost">${currentLang==='ar'?'مراجعة':'Review'}</button></td></tr>`).join('');
}

/* ======================================================================
   RENDER: ANALYTICS
====================================================================== */
const AN_DATA = {
  user:{chart:[8,10,7,13,11,16,14], legend:[['DAU','var(--teal)','4,120'],['WAU','var(--amber)','18,900'],['MAU','var(--green)','48,300'],['Retention (30d)','var(--text-soft)','62%']],
    head:['Metric','This Week','Last Week','Change'], rows:[['New registrations','842','790','+6.6%'],['User growth','+3.1%','+2.4%','+0.7pt']]},
  seller:{chart:[3,5,4,6,5,8,6], legend:[['Active sellers','var(--teal)','1,840'],['New sellers','var(--amber)','62'],['Retention','var(--green)','88%'],['Violations','var(--red)','19']],
    head:['Metric','This Week','Last Week','Change'], rows:[['Avg. sales / seller','$412','$390','+5.6%'],['Violation rate','1.0%','1.3%','-0.3pt']]},
  business:{chart:[12,15,9,18,14,20,17], legend:[['Most viewed','var(--teal)','Burger House'],['Most searched cat.','var(--amber)','Restaurants'],['Most booked','var(--green)','Elite Barber'],['Top location','var(--text-soft)','Downtown']],
    head:['Business','Views','Bookings','Category'], rows:[['Burger House','12,400','1,220','Restaurants'],['Elite Barber Co.','8,900','920','Beauty']]},
  search:{chart:[20,32,18,40,29,50,44], legend:[['Top term','var(--teal)','"restaurants near me"'],['No-result rate','var(--red)','4.2%'],['Trending','var(--amber)','"barber under $10"'],['Top category demand','var(--green)','Food']],
    head:['Search Term','Volume','No Results','Trend'], rows:[['restaurants near me','9,200','No','↑'],['quiet cafés','2,100','No','↑'],['24hr pharmacy','640','Yes','↑']]},
};
let anTab='user';
function renderAnalytics(){
  const d = AN_DATA[anTab];
  const max = Math.max(...d.chart);
  document.getElementById('anChart').innerHTML = d.chart.map(v=>`<div class="bar" data-v="${v}" style="height:${v/max*100}%"></div>`).join('');
  document.getElementById('anLegend').innerHTML = d.legend.map(l=>`<div class="legend-row"><span><span class="legend-dot" style="background:${l[1]}"></span>${l[0]}</span><b>${l[2]}</b></div>`).join('');
  document.getElementById('anTableHead').innerHTML = '<tr>'+d.head.map(h=>`<th>${h}</th>`).join('')+'</tr>';
  document.getElementById('anTableBody').innerHTML = d.rows.map(r=>'<tr>'+r.map(c=>`<td>${c}</td>`).join('')+'</tr>').join('');
}
document.getElementById('analyticsTabs').addEventListener('click', e=>{
  if(!e.target.classList.contains('tab')) return;
  document.querySelectorAll('#analyticsTabs .tab').forEach(t=>t.classList.remove('on'));
  e.target.classList.add('on');
  anTab = e.target.dataset.t;
  renderAnalytics();
});

/* ======================================================================
   RENDER: NOTIFICATIONS
====================================================================== */
function renderNotifs(){
  const html = NOTIFS.map(n=>`<div class="notif-item"><div class="n-ic">${n.ic}</div><div><div>${n.text}</div><div class="n-time">${n.time}</div></div></div>`).join('');
  document.getElementById('notifList').innerHTML = html;
  document.getElementById('fullNotifList').innerHTML = NOTIFS.map(n=>`
    <div class="alert-card ${n.cat==='crit'?'':n.cat==='system'?'low':'med'}">
      <div class="alert-sev">${n.ic}</div>
      <div class="alert-body"><div class="alert-title">${n.text}</div><div class="alert-meta">${n.time}</div></div>
      <div class="alert-actions"><button class="btn sm ghost">${currentLang==='ar'?'وضع كمقروء':'Mark read'}</button></div>
    </div>`).join('');
}
document.getElementById('notifBtn').addEventListener('click', ()=> document.getElementById('notifPanel').classList.toggle('show'));
document.addEventListener('click', e=>{
  if(!e.target.closest('#notifPanel') && !e.target.closest('#notifBtn')){
    document.getElementById('notifPanel').classList.remove('show');
  }
});

/* ======================================================================
   RENDER: ADMINS + ROLES MATRIX
====================================================================== */
function renderAdmins(){
  document.getElementById('adminTbody').innerHTML = ADMINS.map(a=>`
    <tr><td><div class="row-flex"><span class="avatar-sm">${a.name[0]}</span>${a.name}</div></td>
    <td><span class="badge-status low">${a.role}</span></td><td class="cell-sub">${a.login}</td>
    <td>${a.tfa?'✅':'❌'}</td><td><span class="badge-status ${a.status==='active'?'active':'restricted'}">${statusLabel(a.status==='active'?'active':'restricted')}</span></td>
    <td><button class="btn sm ghost">${currentLang==='ar'?'إدارة':'Manage'}</button></td></tr>`).join('');
}
function renderMatrix(){
  const roles = Object.keys(ROLES_M);
  let html = '<thead><tr><th>'+(currentLang==='ar'?'الصلاحية':'Permission')+'</th>'+roles.map(r=>`<th>${r}</th>`).join('')+'</tr></thead><tbody>';
  PERMS.forEach((p,pi)=>{
    html += `<tr><td>${p}</td>`+roles.map(r=> `<td>${ROLES_M[r][pi] ? '<span style="color:var(--teal)">✓</span>' : '<span style="color:var(--text-dim)">—</span>'}</td>`).join('')+'</tr>';
  });
  html += '</tbody>';
  document.getElementById('permMatrix').innerHTML = html;
}

/* ======================================================================
   RENDER: AUDIT LOG
====================================================================== */
function renderAudit(){
  document.getElementById('auditTbody').innerHTML = AUDIT.map(a=>`
    <tr><td class="cell-sub">${a.t}</td><td>${a.admin}</td><td>${a.action}</td><td class="cell-sub">${a.target}</td>
    <td class="cell-sub">${a.prev}</td><td class="cell-sub">${a.nw}</td><td>${a.reason}</td></tr>`).join('');
}

/* ======================================================================
   GLOBAL SEARCH
====================================================================== */
const SEARCH_INDEX = [
  ...USERS.map(u=>({type:'User', name:u.name+' '+u.id, action:()=>{goView('users'); setTimeout(()=>openUserProfile(u),150);}})),
  ...SELLERS.map(s=>({type:'Seller', name:s.name, action:()=>{goView('sellers'); setTimeout(()=>openSellerProfile(s),150);}})),
  ...BIZ.map(b=>({type:'Business', name:b.name, action:()=>goView('businesses')})),
  {type:'Seller', name:'#1882 Karim Aziz (banned)', action:()=>goView('users')},
];
const gsInput = document.getElementById('globalSearch');
const gsResults = document.getElementById('gsResults');
gsInput.addEventListener('input', ()=>{
  const q = gsInput.value.toLowerCase().trim();
  if(!q){ gsResults.classList.remove('show'); return; }
  const matches = SEARCH_INDEX.filter(s=> s.name.toLowerCase().includes(q)).slice(0,8);
  gsResults.innerHTML = matches.length ? matches.map((m,i)=>`<div class="gs-row" data-i="${i}"><span>${m.name}</span><span class="t">${m.type}</span></div>`).join('') : `<div class="gs-row">${currentLang==='ar'?'لا نتائج':'No results'}</div>`;
  gsResults.classList.add('show');
  gsResults.querySelectorAll('.gs-row').forEach((row,i)=> row.addEventListener('click', ()=>{ matches[i].action(); gsResults.classList.remove('show'); gsInput.value=''; }));
});
document.addEventListener('click', e=>{ if(!e.target.closest('.gsearch')) gsResults.classList.remove('show'); });

/* ======================================================================
   INIT
====================================================================== */
function renderAll(){
  renderKPIs(); renderAlerts(); renderPulse();
  renderUsers(); renderSellers(); renderBiz(); renderProducts(); renderSimple();
  renderQueue(); renderReports(); renderBlocked(); renderStrikes(); renderRules(); renderAppeals();
  renderAnalytics(); renderNotifs(); renderAdmins(); renderMatrix(); renderAudit();
}
renderAll();
