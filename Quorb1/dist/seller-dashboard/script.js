/* ======================================================================
   i18n
====================================================================== */
const T = {
  hub_title:{ar:'سيتي'}, hub_sub:{ar:'مركز البائع'},
  g_overview:{ar:'نظرة عامة'}, g_mybiz:{ar:'عملي التجاري'}, g_ops:{ar:'العمليات'}, g_growth:{ar:'النمو'}, g_reputation:{ar:'السمعة'}, g_finance:{ar:'المالية'}, g_account:{ar:'الحساب'},
  nv_dashboard:{ar:'لوحة التحكم'}, nv_profile:{ar:'الملف التجاري'}, nv_branches:{ar:'الفروع'}, nv_catalog:{ar:'المنتجات والخدمات'}, nv_availability:{ar:'التوفر'}, nv_team:{ar:'الفريق'},
  nv_orders:{ar:'الطلبات'}, nv_bookings:{ar:'الحجوزات'}, nv_customers:{ar:'العملاء'}, nv_inbox:{ar:'الرسائل'},
  nv_analytics:{ar:'التحليلات'}, nv_searchinsights:{ar:'رؤى البحث'}, nv_marketinsights:{ar:'رؤى السوق'}, nv_offers:{ar:'العروض'}, nv_posts:{ar:'المنشورات'},
  nv_reviews:{ar:'التقييمات'}, nv_health:{ar:'صحة الحساب'}, nv_verification:{ar:'التحقق'},
  nv_earnings:{ar:'الأرباح'}, nv_transactions:{ar:'المعاملات'}, nv_payouts:{ar:'التحويلات'},
  nv_notifications:{ar:'الإشعارات'}, nv_settings:{ar:'الإعدادات'}, nv_help:{ar:'المساعدة والدعم'},
  gs_ph:{ar:'ابحث عن منتجات، طلبات، عملاء، حجوزات...'}, branch_all:{ar:'كل الفروع'},
  notif_center:{ar:'الإشعارات'}, mark_read:{ar:'وضع الكل كمقروء'},
  greet_sub:{ar:'إليك كيف يسير عملك اليوم.'}, status_open:{ar:'مفتوح'}, status_verified:{ar:'عمل موثّق ✓'},
  quick_actions:{ar:'إجراءات سريعة'}, todays_activity:{ar:'نشاط اليوم'}, needs_attention:{ar:'يحتاج انتباهك'},
  profile_sub:{ar:'أدر كيف يراك العملاء على سيتي'}, view_public:{ar:'عرض الملف العام ←'},
  basic_info:{ar:'المعلومات الأساسية'}, f_bizname:{ar:'اسم النشاط'}, f_desc:{ar:'الوصف'}, f_category:{ar:'الفئة'}, f_phone:{ar:'الهاتف'}, save_changes:{ar:'حفظ التغييرات'},
  profile_completion:{ar:'اكتمال الملف'}, rec_cover:{ar:'أضف صورة غلاف'}, rec_desc:{ar:'أضف وصف النشاط'}, rec_services:{ar:'أضف خدمات'}, complete_profile:{ar:'أكمل الملف'},
  opening_hours:{ar:'ساعات العمل'}, d_sat:{ar:'السبت'}, d_sun:{ar:'الأحد'}, d_mon:{ar:'الاثنين'}, closed:{ar:'مغلق'},
  branches_sub:{ar:'3 مواقع'}, add_branch:{ar:'+ إضافة فرع'},
  catalog_sub:{ar:'المنتجات والخدمات التي تقدمها'}, add_product:{ar:'+ إضافة منتج'},
  tab_products:{ar:'منتجات'}, tab_services:{ar:'خدمات'}, tab_drafts:{ar:'مسودات'}, tab_pending:{ar:'قيد المراجعة'}, tab_rejected:{ar:'مرفوض'},
  avail_sub:{ar:'ساعات العمل، الاستراحات والسعة'}, col_day:{ar:'اليوم'}, col_hours:{ar:'الساعات'}, col_break:{ar:'استراحة'}, col_duration:{ar:'مدة الموعد'}, col_capacity:{ar:'السعة'},
  team_sub:{ar:'الموظفون والأدوار والأداء'}, add_member:{ar:'+ إضافة عضو'},
  orders_sub:{ar:'7 طلبات اليوم'},
  bookings_sub:{ar:'جدول اليوم'}, cal_day:{ar:'يوم'}, cal_week:{ar:'أسبوع'}, cal_month:{ar:'شهر'},
  customers_sub:{ar:'رؤى مجمّعة تحترم الخصوصية'}, customer_journey:{ar:'رحلة العميل'},
  fn_search:{ar:'عملية بحث'}, fn_profile:{ar:'زيارة ملف'}, fn_product:{ar:'مشاهدة منتج/خدمة'}, fn_booking:{ar:'حجز'},
  inbox_sub:{ar:'محادثات العملاء والحجوزات والطلبات'}, tab_customers:{ar:'العملاء'}, tab_bookingsT:{ar:'الحجوزات'}, tab_ordersT:{ar:'الطلبات'}, tab_support:{ar:'الدعم'},
  qr_yes:{ar:'نعم، متاح لدينا'}, qr_next:{ar:'أقرب موعد الساعة ٨'}, qr_book:{ar:'يرجى الحجز عبر سيتي'},
  analytics_sub:{ar:'افهم أداء نشاطك التجاري'},
  si_title:{ar:'كيف يجدك العملاء'}, si_sub:{ar:'مصطلحات البحث التي تقود إلى نشاطك'},
  so_title:{ar:'💡 فرص بحث'}, opp_text1:{ar:'بحث العملاء القريبون منك عن'}, opp_text2:{ar:'"قص شعر أطفال" ٤٢٠ مرة هذا الشهر.'},
  opp_text3:{ar:'أنت لا تقدم هذه الخدمة حاليًا.'}, add_this_service:{ar:'أضف هذه الخدمة'},
  mi_title:{ar:'سوقك'}, mi_sub:{ar:'مقاييس مجمّعة — دون بيانات منافسين سرية'},
  mi_price:{ar:'سعرك'}, mi_areaavg:{ar:'متوسط المنطقة'}, mi_rating:{ar:'تقييمك'}, mi_areaavgrating:{ar:'متوسط تقييم المنطقة'},
  mi_response:{ar:'وقت استجابتك'}, mi_areaavgresponse:{ar:'متوسط استجابة المنطقة'}, mi_perform:{ar:'أداؤك أفضل من ٧٦٪ من الأعمال المماثلة في منطقتك.'},
  offers_sub:{ar:'خصومات وعروض وحملات'}, create_offer:{ar:'+ إنشاء عرض'},
  posts_sub:{ar:'تحديثات وإعلانات ومنتجات جديدة'}, create_post:{ar:'+ إنشاء منشور'},
  col_post:{ar:'المنشور'}, col_type:{ar:'النوع'},
  reviews_sub:{ar:'٤.٨ ⭐ · ٦٨٤ تقييمًا'}, cust_feedback:{ar:'آراء العملاء'},
  fb_service:{ar:'الخدمة'}, fb_clean:{ar:'النظافة'}, fb_price:{ar:'السعر'}, fb_wait:{ar:'وقت الانتظار'}, fb_positive:{ar:'إيجابي'}, fb_needsimprove:{ar:'يحتاج تحسين'},
  health_sub:{ar:'ما الذي يؤثر على مكانتك'}, good_standing:{ar:'وضع جيد'},
  h_verification:{ar:'التحقق'}, h_warnings:{ar:'التحذيرات'}, h_strikes:{ar:'المخالفات'}, h_rejected:{ar:'رفع مرفوض'}, h_reports:{ar:'بلاغات العملاء'},
  content_status:{ar:'حالة المحتوى'}, listing_removed:{ar:'تمت إزالة القائمة'}, removed_reason:{ar:'السبب: مخالفة سياسة المحتوى'}, view_details:{ar:'عرض التفاصيل'}, appeal:{ar:'استئناف'},
  vc_title:{ar:'مركز التحقق'}, vc_sub:{ar:'إشارات الثقة الظاهرة للعملاء'}, verified_badge:{ar:'موثّق ✓'},
  vc_bizinfo:{ar:'معلومات النشاط'}, vc_contact:{ar:'معلومات التواصل'}, vc_bizver:{ar:'توثيق النشاط'}, vc_payment:{ar:'إعداد الدفع'},
  finance_sub:{ar:'نظرة عامة على الأرباح'}, tx_sub:{ar:'كل النشاط المالي'}, payout_sub:{ar:'التحويلات إلى حسابك البنكي'},
  col_tx:{ar:'المعاملة'}, col_customer:{ar:'العميل'}, col_amount:{ar:'المبلغ'}, col_fee:{ar:'رسوم سيتي'}, col_net:{ar:'الصافي'}, col_status:{ar:'الحالة'}, col_date:{ar:'التاريخ'},
  col_payoutid:{ar:'رقم التحويل'}, col_method:{ar:'الطريقة'},
  notif_sub_full:{ar:'الطلبات والحجوزات والتقييمات والمراجعة والمزيد'},
  settings_sub:{ar:'الأعمال والحساب والإشعارات والأمان'},
  security_title:{ar:'الأمان'}, s_2fa:{ar:'التحقق الثنائي'}, s_enabled:{ar:'مفعّل'}, s_loginhistory:{ar:'سجل الدخول'}, s_view:{ar:'عرض ←'},
  s_activesessions:{ar:'الجلسات النشطة'}, s_manage:{ar:'إدارة ←'}, s_password:{ar:'كلمة المرور'}, s_change:{ar:'تغيير ←'},
  general_title:{ar:'عام'}, s_email:{ar:'البريد الإلكتروني'}, s_phone:{ar:'الهاتف'}, s_defaultlang:{ar:'اللغة'}, s_english:{ar:'الإنجليزية'}, s_payout:{ar:'طريقة الدفع'}, s_bank:{ar:'تحويل بنكي'},
  help_sub:{ar:'أدلة وأسئلة شائعة وتذاكر دعم'}, new_ticket:{ar:'+ تذكرة جديدة'},
  col_ticket:{ar:'التذكرة'}, col_topic:{ar:'الموضوع'},
  cancel:{ar:'إلغاء'}, confirm:{ar:'تأكيد'},
};
let currentLang='en';
function tr(k){ return (currentLang==='ar' && T[k] && T[k].ar) ? T[k].ar : null; }
function applyStaticI18n(){
  document.querySelectorAll('[data-i18n]').forEach(el=>{
    if(!el.dataset.orig) el.dataset.orig = el.innerHTML;
    el.innerHTML = tr(el.dataset.i18n) || el.dataset.orig;
  });
  document.querySelectorAll('[data-i18n-ph]').forEach(el=>{
    if(!el.dataset.origph) el.dataset.origph = el.placeholder;
    el.placeholder = tr(el.dataset.i18nPh) || el.dataset.origph;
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
  document.getElementById('greetH').textContent = (lang==='ar' ? 'مساء الخير، أوربان كوفي' : 'Good afternoon, Urban Coffee');
  renderAll();
}
document.getElementById('langToggle').addEventListener('click', ()=> setLang(currentLang==='en'?'ar':'en'));

/* ======================================================================
   NAV
====================================================================== */
document.querySelectorAll('.nav-item[data-view]').forEach(item=>{
  item.addEventListener('click', ()=>{
    document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
    item.classList.add('active');
    const v = item.dataset.view;
    document.querySelectorAll('.view').forEach(s=>s.classList.remove('active'));
    document.getElementById('view-'+v).classList.add('active');
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarScrim').classList.remove('show');
    window.scrollTo({top:0, behavior:'smooth'});
  });
});
function goView(v){ document.querySelector('.nav-item[data-view="'+v+'"]')?.click(); }
document.getElementById('hamburgerBtn').addEventListener('click', ()=>{
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebarScrim').classList.add('show');
});
document.getElementById('sidebarScrim').addEventListener('click', ()=>{
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarScrim').classList.remove('show');
});
document.getElementById('collapseBtn').addEventListener('click', ()=> document.getElementById('sidebar').classList.toggle('collapsed'));

/* ======================================================================
   TOAST / CONFIRM / DRAWER
====================================================================== */
function toast(msg, type){
  const wrap = document.getElementById('toastWrap');
  const el = document.createElement('div');
  el.className = 'toast' + (type==='danger'?' danger':type==='ok'?' ok':'');
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(()=>{ el.style.opacity='0'; el.style.transition='opacity .3s'; setTimeout(()=>el.remove(),300); }, 3000);
}
function unavailableAction(){
  toast(L({en:'This action is not connected in the legacy dashboard. Use the main Quorb app for live account actions.',ar:'هذا الإجراء غير متصل بلوحة التحكم القديمة. استخدم تطبيق Quorb الرئيسي للإجراءات الفعلية.'}), 'danger');
}
const drawerOverlay = document.getElementById('drawerOverlay');
const profileDrawer = document.getElementById('profileDrawer');
function openDrawer(){ drawerOverlay.classList.add('show'); profileDrawer.classList.add('show'); }
function closeDrawer(){ drawerOverlay.classList.remove('show'); profileDrawer.classList.remove('show'); }
drawerOverlay.addEventListener('click', closeDrawer);
document.getElementById('drawerClose').addEventListener('click', closeDrawer);

/* ======================================================================
   DATA
====================================================================== */
const KPIS = [
  {l:'kpi_revenue', v:'4,820 EGP', t:'↑ 12%', target:'earnings'},
  {l:'kpi_orders', v:'38', t:'↑ 8%', target:'orders'},
  {l:'kpi_bookings', v:'7', t:'↑ 14%', target:'bookings'},
  {l:'kpi_views', v:'482', t:'↑ 21%', target:'analytics'},
  {l:'kpi_newcust', v:'21', t:'↑ 18%', target:'customers'},
  {l:'kpi_rating', v:'4.8 ⭐', t:'684 reviews', target:'reviews'},
];
const KPI_LABELS = {kpi_revenue:{en:"Today's Revenue",ar:'إيرادات اليوم'}, kpi_orders:{en:'Orders',ar:'الطلبات'}, kpi_bookings:{en:'Bookings',ar:'الحجوزات'},
  kpi_views:{en:'Profile Views',ar:'مشاهدات الملف'}, kpi_newcust:{en:'New Customers',ar:'عملاء جدد'}, kpi_rating:{en:'Rating',ar:'التقييم'}};

const QA = [
  {ic:'📦', l:{en:'Add Product',ar:'إضافة منتج'}}, {ic:'💈', l:{en:'Add Service',ar:'إضافة خدمة'}},
  {ic:'🏷️', l:{en:'Create Offer',ar:'إنشاء عرض'}}, {ic:'📣', l:{en:'Create Post',ar:'إنشاء منشور'}},
  {ic:'🎉', l:{en:'Add Event',ar:'إضافة فعالية'}}, {ic:'🗓️', l:{en:'Manage Availability',ar:'إدارة التوفر'}},
];

const ACTIVITY = [
  ['14:32', {en:'New order #4821',ar:'طلب جديد #4821'}],
  ['14:27', {en:'New booking from Ahmed',ar:'حجز جديد من أحمد'}],
  ['14:14', {en:'Product viewed 42 times',ar:'شوهد المنتج ٤٢ مرة'}],
  ['13:51', {en:'New customer review',ar:'تقييم عميل جديد'}],
  ['13:22', {en:'New customer followed business',ar:'عميل جديد بدأ متابعة النشاط'}],
  ['13:08', {en:'Booking completed',ar:'اكتمل الحجز'}],
];

const ATTENTION = [
  {ic:'⚠️', en:'2 products are low on stock', ar:'منتجان على وشك النفاد', act:{en:'Review',ar:'مراجعة'}, target:'catalog'},
  {ic:'🔵', en:'4 bookings awaiting confirmation', ar:'٤ حجوزات بانتظار التأكيد', act:{en:'Confirm',ar:'تأكيد'}, target:'bookings'},
  {ic:'⭐', en:'3 new reviews', ar:'٣ تقييمات جديدة', act:{en:'Reply',ar:'رد'}, target:'reviews'},
  {ic:'⚠️', en:'1 listing needs changes', ar:'قائمة واحدة تحتاج تعديل', act:{en:'Fix',ar:'إصلاح'}, target:'catalog'},
];

const BRANCHES = [
  {name:'Urban Coffee — Downtown', open:true, rev:'8,400 EGP', orders:52, bookings:12},
  {name:'Urban Coffee — University', open:true, rev:'5,200 EGP', orders:31, bookings:6},
  {name:'Urban Coffee — Mall', open:false, rev:'3,900 EGP', orders:18, bookings:0},
];

const CATALOG = {
  products:[
    {name:'Iced Latte', cat:'Coffee', price:'85 EGP', meta:{en:'Stock: 40 · 210 views',ar:'المخزون: ٤٠ · ٢١٠ مشاهدة'}, ic:'🥤'},
    {name:'Croissant', cat:'Pastry', price:'55 EGP', meta:{en:'Stock: 6 · 88 views',ar:'المخزون: ٦ · ٨٨ مشاهدة'}, ic:'🥐'},
    {name:'Espresso Beans 1kg', cat:'Retail', price:'340 EGP', meta:{en:'Stock: 15 · 44 views',ar:'المخزون: ١٥ · ٤٤ مشاهدة'}, ic:'☕'},
  ],
  services:[
    {name:'Barista Workshop', cat:'Experience', price:'250 EGP', meta:{en:'90 min · 12 bookings · ⭐4.9',ar:'٩٠ دقيقة · ١٢ حجزًا · ⭐٤.٩'}, ic:'🎓'},
  ],
  drafts:[{name:'Cold Brew Kit', cat:'Retail', price:'120 EGP', meta:{en:'Draft — not published',ar:'مسودة — غير منشورة'}, ic:'🧊'}],
  pending:[{name:'Product Image #8821', cat:'—', price:'—', meta:{en:'Under safety review',ar:'قيد مراجعة السلامة'}, ic:'🔍'}],
  rejected:[{name:'Energy Shot', cat:'Retail', price:'40 EGP', meta:{en:'Rejected — see Account Health',ar:'مرفوض — راجع صحة الحساب'}, ic:'⛔'}],
};

const AVAIL = [
  {d:{en:'Saturday',ar:'السبت'}, h:'10:00–22:00', b:'14:00–15:00', dur:'20 min', cap:'4'},
  {d:{en:'Sunday',ar:'الأحد'}, h:'10:00–22:00', b:'14:00–15:00', dur:'20 min', cap:'4'},
  {d:{en:'Monday',ar:'الاثنين'}, h:{en:'Closed',ar:'مغلق'}, b:'—', dur:'—', cap:'—'},
];

const TEAM = [
  {name:'Ahmed', role:{en:'Barista',ar:'باريستا'}, stat:{en:'34 bookings this week',ar:'٣٤ حجزًا هذا الأسبوع'}, rating:'4.9'},
  {name:'Omar', role:{en:'Barista',ar:'باريستا'}, stat:{en:'27 bookings',ar:'٢٧ حجزًا'}, rating:'4.8'},
  {name:'Nour', role:{en:'Manager',ar:'مديرة'}, stat:{en:'On shift now',ar:'في المناوبة الآن'}, rating:'—'},
];

const ORDERS = {
  New:[{id:'#4821', cust:'Ahmed M.', items:'3 items', price:'420 EGP', time:'2:43 PM'}],
  Preparing:[{id:'#4819', cust:'Sara K.', items:'1 item', price:'85 EGP', time:'2:20 PM'}],
  Ready:[{id:'#4815', cust:'Nadia Y.', items:'2 items', price:'160 EGP', time:'1:55 PM'}],
  Completed:[{id:'#4810', cust:'Omar F.', items:'4 items', price:'510 EGP', time:'1:10 PM'},{id:'#4802', cust:'Huda N.', items:'1 item', price:'55 EGP', time:'12:40 PM'}],
};

const CAL = [
  ['10:00', {en:'Haircut — Ahmed',ar:'قص شعر — أحمد'}, true],
  ['11:00', {en:'Beard Trim — Mohamed',ar:'تهذيب لحية — محمد'}, true],
  ['12:30', {en:'Available',ar:'متاح'}, false],
  ['13:00', {en:'Haircut — Omar',ar:'قص شعر — عمر'}, true],
  ['14:00', {en:'Hair + Beard',ar:'شعر ولحية'}, true],
];

const CUST_KPIS = [
  {v:'21', l:{en:'New Customers',ar:'عملاء جدد'}}, {v:'112', l:{en:'Returning Customers',ar:'عملاء عائدون'}},
  {v:'96 EGP', l:{en:'Avg. Order Value',ar:'متوسط قيمة الطلب'}}, {v:'140 EGP', l:{en:'Avg. Booking Value',ar:'متوسط قيمة الحجز'}},
  {v:'58%', l:{en:'Repeat Rate',ar:'معدل التكرار'}},
];

const AN_DATA = {
  today:{chart:[4,6,3,8,5,9,7], legend:[['Revenue','var(--teal)','4,820 EGP'],['Orders','var(--amber)','38'],['Bookings','var(--green)','7'],['Conversion','var(--ink-dim)','2.2%']]},
  '7d':{chart:[12,18,9,22,15,30,25], legend:[['Revenue','var(--teal)','29,400 EGP'],['Orders','var(--amber)','214'],['Bookings','var(--green)','48'],['Conversion','var(--ink-dim)','2.6%']]},
  '30d':{chart:[20,32,18,40,29,50,44,38,41,36,48,52], legend:[['Revenue','var(--teal)','128,900 EGP'],['Orders','var(--amber)','980'],['Bookings','var(--green)','210'],['Conversion','var(--ink-dim)','2.9%']]},
  '3m':{chart:[60,80,70,95,88,110,102], legend:[['Revenue','var(--teal)','392,000 EGP'],['Orders','var(--amber)','2,940'],['Bookings','var(--green)','640'],['Conversion','var(--ink-dim)','3.1%']]},
};
let anRange = '7d';

const SEARCH_TERMS = [
  ['"quiet café to work"', 842], ['"best coffee downtown"', 330], ['"cold brew near me"', 281], ['"café open now"', 190],
];

const OFFERS = [
  {title:'20% OFF', sub:'Iced drinks', dates:'Sep 5–10', badge:'-20%'},
  {title:'BOGO', sub:'Espresso beans', dates:'Sep 8–15', badge:'2×1'},
  {title:'Happy Hour', sub:'4–6 PM daily', dates:'Ongoing', badge:'⏰'},
];

const POSTS = [
  {t:'New seasonal blend launched', type:{en:'New product',ar:'منتج جديد'}, date:'Today', status:'published'},
  {t:'Weekend Barista Workshop', type:{en:'Event',ar:'فعالية'}, date:'Yesterday', status:'published'},
  {t:'20% OFF Iced Drinks', type:{en:'Offer',ar:'عرض'}, date:'2 days ago', status:'review'},
];

const REVIEWS = [
  {n:'Huda N.', r:5, t:'Amazing coffee and super fast service!', d:'Today'},
  {n:'Karim A.', r:3, t:'Good coffee but waited a while during rush hour.', d:'Yesterday'},
  {n:'Sara M.', r:5, t:'My favorite spot to work from. Great wifi too.', d:'2 days ago'},
];

const FIN_KPIS = [
  {v:'26,400 EGP', l:{en:'Gross Sales',ar:'إجمالي المبيعات'}},
  {v:'-1,320 EGP', l:{en:'CITY Fees',ar:'رسوم سيتي'}},
  {v:'-400 EGP', l:{en:'Refunds',ar:'المبالغ المستردة'}},
  {v:'24,680 EGP', l:{en:'Net Earnings',ar:'صافي الأرباح'}},
  {v:'8,200 EGP', l:{en:'Pending Payout',ar:'دفعة معلقة'}},
];
const TX = [
  {tx:'#T-9021', c:'Ahmed M.', amt:'420 EGP', fee:'-21 EGP', net:'399 EGP', status:'ok', date:'Today'},
  {tx:'#T-9019', c:'Sara K.', amt:'85 EGP', fee:'-4 EGP', net:'81 EGP', status:'ok', date:'Today'},
  {tx:'#T-9002', c:'Omar F.', amt:'510 EGP', fee:'-26 EGP', net:'484 EGP', status:'pending', date:'Yesterday'},
];
const PAYOUTS = [
  {id:'#P-241', amt:'18,200 EGP', method:'Bank transfer', date:'Sep 1, 2026', status:'ok'},
  {id:'#P-238', amt:'21,900 EGP', method:'Bank transfer', date:'Aug 25, 2026', status:'ok'},
];

const NOTIFS = [
  {ic:'🔵', text:{en:'New booking from Sara K.',ar:'حجز جديد من سارة ك.'}, time:'5 min ago'},
  {ic:'⭐', text:{en:'New 5★ review from Huda N.',ar:'تقييم ٥ نجوم جديد من هدى ن.'}, time:'30 min ago'},
  {ic:'🟠', text:{en:'Listing "Energy Shot" requires changes',ar:'قائمة "Energy Shot" تحتاج تعديلًا'}, time:'1 hr ago'},
  {ic:'🟢', text:{en:'Payment of 8,200 EGP completed',ar:'تمت دفعة بقيمة ٨,٢٠٠ جنيه'}, time:'3 hrs ago'},
  {ic:'🟣', text:{en:'CITY recommendation: enable online booking',ar:'توصية سيتي: فعّل الحجز الإلكتروني'}, time:'Today'},
];

const TICKETS = [
  {id:'#TK-55', topic:{en:'Payout delayed',ar:'تأخر التحويل'}, date:'Today', status:'progress'},
  {id:'#TK-49', topic:{en:'How to appeal a rejected listing',ar:'كيفية استئناف قائمة مرفوضة'}, date:'3 days ago', status:'resolved'},
];

/* ======================================================================
   RENDER FUNCTIONS
====================================================================== */
function statusLabel(s){
  const map = {ok:{en:'Completed',ar:'مكتمل'}, pending:{en:'Pending',ar:'قيد الانتظار'}, published:{en:'Published',ar:'منشور'}, review:{en:'Under Review',ar:'قيد المراجعة'}, progress:{en:'In Progress',ar:'قيد التنفيذ'}, resolved:{en:'Resolved',ar:'تم الحل'}};
  const m = map[s]; if(!m) return s; return currentLang==='ar'?m.ar:m.en;
}
function L(obj){ return currentLang==='ar' ? obj.ar : obj.en; }

function renderKPIs(){
  document.getElementById('kpiGrid').innerHTML = KPIS.map(k=>`
    <div class="kpi-card" onclick="goView('${k.target}')">
      <div class="kpi-label">${L(KPI_LABELS[k.l])}</div>
      <div class="kpi-num">${k.v}</div>
      <div class="kpi-trend">${k.t}</div>
    </div>`).join('');
}
function renderQA(){
  document.getElementById('qaGrid').innerHTML = QA.map(q=>`
    <button class="qa-btn" onclick="unavailableAction()"><span class="ic">${q.ic}</span>${L(q.l)}</button>`).join('');
}
function renderActivity(){
  document.getElementById('activityTl').innerHTML = ACTIVITY.map(a=>`<div class="tl-item"><div class="tl-time">${a[0]}</div><div class="tl-text">${L(a[1])}</div></div>`).join('');
}
function renderAttention(){
  document.getElementById('attnList').innerHTML = ATTENTION.map(a=>`
    <div class="attn-card"><div class="attn-ic">${a.ic}</div><div class="attn-text">${currentLang==='ar'?a.ar:a.en}</div>
    <button class="btn sm pri attn-actbtn" onclick="goView('${a.target}')">${L(a.act)}</button></div>`).join('');
}
function renderBranches(){
  document.getElementById('branchGrid').innerHTML = BRANCHES.map(b=>`
    <div class="branch-card">
      <div class="branch-top"><div class="branch-name">${b.name}</div><span class="badge-status ${b.open?'ok':'bad'}"><span class="dot"></span>${b.open?L({en:'OPEN',ar:'مفتوح'}):L({en:'CLOSED',ar:'مغلق'})}</span></div>
      <div class="branch-stats">
        <div class="branch-stat"><b>${b.rev}</b><span>${L({en:'Revenue',ar:'الإيرادات'})}</span></div>
        <div class="branch-stat"><b>${b.orders}</b><span>${L({en:'Orders',ar:'الطلبات'})}</span></div>
        <div class="branch-stat"><b>${b.bookings}</b><span>${L({en:'Bookings',ar:'الحجوزات'})}</span></div>
      </div>
      <div class="branch-actions">
        <button class="btn sm ghost">${L({en:'Edit',ar:'تعديل'})}</button>
        <button class="btn sm ghost">${L({en:'Manage',ar:'إدارة'})}</button>
        <button class="btn sm ghost" onclick="unavailableAction()">${L({en:'Pause',ar:'إيقاف'})}</button>
        <button class="btn sm ghost">${L({en:'View',ar:'عرض'})}</button>
      </div>
    </div>`).join('');
}
let catalogTab = 'products';
function renderCatalog(){
  const items = CATALOG[catalogTab] || [];
  document.getElementById('catalogGrid').innerHTML = items.length ? items.map(p=>`
    <div class="prod-card">
      <div class="prod-img">${p.ic}</div>
      <div class="prod-body">
        <div class="prod-name">${p.name}</div>
        <div class="prod-meta">${L(p.meta)}</div>
        <div class="prod-price">${p.price}</div>
        <div class="prod-actions">
          <button class="btn sm ghost">${L({en:'Edit',ar:'تعديل'})}</button>
          <button class="btn sm ghost">${L({en:'Duplicate',ar:'نسخ'})}</button>
          <button class="btn sm ghost">${L({en:'Promote',ar:'ترويج'})}</button>
        </div>
      </div>
    </div>`).join('') : `<div class="empty-state">${L({en:'Nothing here yet.',ar:'لا يوجد شيء هنا بعد.'})}</div>`;
}
document.getElementById('catalogTabs').addEventListener('click', e=>{
  if(!e.target.classList.contains('tab')) return;
  document.querySelectorAll('#catalogTabs .tab').forEach(t=>t.classList.remove('on'));
  e.target.classList.add('on');
  catalogTab = e.target.dataset.t;
  renderCatalog();
});
document.getElementById('addProductBtn').addEventListener('click', unavailableAction);

function renderAvail(){
  document.getElementById('availTbody').innerHTML = AVAIL.map(a=>`
    <tr><td class="cell-main">${L(a.d)}</td><td>${typeof a.h==='object'?L(a.h):a.h}</td><td>${a.b}</td><td>${a.dur}</td><td>${a.cap}</td>
    <td><button class="btn sm ghost">${L({en:'Edit',ar:'تعديل'})}</button></td></tr>`).join('');
}
function renderTeam(){
  document.getElementById('teamGrid').innerHTML = TEAM.map(t=>`
    <div class="branch-card">
      <div class="row-flex" style="margin-bottom:10px;"><span class="avatar-sm" style="width:34px;height:34px;font-size:13px;">${t.name[0]}</span><div><div class="branch-name">${t.name}</div><div class="cell-sub">${L(t.role)}</div></div></div>
      <div style="font-size:12.5px; color:var(--ink-soft); margin-bottom:8px;">${L(t.stat)}</div>
      <div style="font-size:13px; font-weight:700;">⭐ ${t.rating}</div>
    </div>`).join('');
}
function renderOrders(){
  const cols = ['New','Preparing','Ready','Completed'];
  const colLabels = {New:{en:'New',ar:'جديد'}, Preparing:{en:'Preparing',ar:'قيد التحضير'}, Ready:{en:'Ready',ar:'جاهز'}, Completed:{en:'Completed',ar:'مكتمل'}};
  document.getElementById('orderBoard').innerHTML = cols.map(c=>`
    <div><div class="order-col-head"><span>${L(colLabels[c])}</span><span>${(ORDERS[c]||[]).length}</span></div>
    ${(ORDERS[c]||[]).map(o=>`
      <div class="order-card">
        <div class="order-id">${o.id}</div><div class="order-cust">${o.cust}</div>
        <div class="order-meta">${o.items} · ${o.time}</div><div class="order-price">${o.price}</div>
        <div class="order-actions">
          ${c==='New' ? `<button class="btn sm pri" onclick="unavailableAction()">${L({en:'Accept',ar:'قبول'})}</button><button class="btn sm ghost" onclick="unavailableAction()">${L({en:'Reject',ar:'رفض'})}</button>` :
          `<button class="btn sm ghost" onclick="unavailableAction()">${L({en:'Advance',ar:'متابعة'})}</button>`}
        </div>
      </div>`).join('')}
    </div>`).join('');
}
function renderCal(){
  document.getElementById('calGrid').innerHTML = CAL.map(c=>`
    <div class="cal-time">${c[0]}</div><div class="cal-slot"><div class="cal-book ${c[2]?'':'avail'}">${L(c[1])}</div></div>`).join('');
}
function renderCustKpis(){
  document.getElementById('custKpis').innerHTML = CUST_KPIS.map(k=>`<div class="kpi-card"><div class="kpi-label">${L(k.l)}</div><div class="kpi-num">${k.v}</div></div>`).join('');
}
function renderAnalytics(){
  const d = AN_DATA[anRange]; const max = Math.max(...d.chart);
  document.getElementById('anChart').innerHTML = d.chart.map(v=>`<div class="bar" data-v="${v}" style="height:${v/max*100}%"></div>`).join('');
  document.getElementById('anLegend').innerHTML = d.legend.map(l=>`<div class="legend-row"><span><span class="legend-dot" style="background:${l[1]}"></span>${l[0]}</span><b>${l[2]}</b></div>`).join('');
}
document.getElementById('anRange').addEventListener('click', e=>{
  if(e.target.tagName!=='BUTTON') return;
  document.querySelectorAll('#anRange button').forEach(b=>b.classList.remove('on'));
  e.target.classList.add('on'); anRange = e.target.dataset.r; renderAnalytics();
});
function renderSearchInsights(){
  document.getElementById('siList').innerHTML = SEARCH_TERMS.map(s=>`<div class="si-row"><span>${s[0]}</span><b>${s[1]} ${L({en:'searches',ar:'بحثًا'})}</b></div>`).join('');
}
function renderOffers(){
  document.getElementById('offerGrid').innerHTML = OFFERS.map(o=>`
    <div class="offer-card"><div class="offer-badge">${o.badge}</div>
      <div style="font-family:var(--ff-d); font-weight:700; font-size:17px; margin-bottom:4px;">${o.title}</div>
      <div style="font-size:12.5px; color:var(--ink-soft); margin-bottom:8px;">${o.sub}</div>
      <div class="cell-sub">${o.dates}</div>
    </div>`).join('');
}
document.getElementById('createOfferBtn').addEventListener('click', unavailableAction);
function renderPosts(){
  document.getElementById('postTbody').innerHTML = POSTS.map(p=>`
    <tr><td class="cell-main">${p.t}</td><td>${L(p.type)}</td><td class="cell-sub">${p.date}</td>
    <td><span class="badge-status ${p.status==='published'?'ok':'warn'}">${statusLabel(p.status)}</span></td>
    <td><button class="btn sm ghost">${L({en:'Edit',ar:'تعديل'})}</button></td></tr>`).join('');
}
function renderReviews(){
  document.getElementById('reviewList').innerHTML = REVIEWS.map(r=>`
    <div class="rev-card"><div class="row-flex" style="justify-content:space-between; margin-bottom:6px;"><b>${r.n}</b><span>${'⭐'.repeat(r.r)}</span></div>
    <div style="font-size:13px; color:var(--ink-soft); margin-bottom:10px;">${r.t}</div>
    <div style="display:flex; justify-content:space-between; align-items:center;"><span class="cell-sub">${r.d}</span>
    <div style="display:flex; gap:6px;"><button class="btn sm ghost" onclick="unavailableAction()">${L({en:'Reply',ar:'رد'})}</button><button class="btn sm ghost" onclick="unavailableAction()">${L({en:'Report',ar:'إبلاغ'})}</button></div></div>
    </div>`).join('');
}
function renderFinance(){
  document.getElementById('financeKpis').innerHTML = FIN_KPIS.map(k=>`<div class="kpi-card"><div class="kpi-label">${L(k.l)}</div><div class="kpi-num">${k.v}</div></div>`).join('');
  document.getElementById('txTbody').innerHTML = TX.map(t=>`
    <tr><td class="cell-sub">${t.tx}</td><td>${t.c}</td><td>${t.amt}</td><td>${t.fee}</td><td>${t.net}</td>
    <td><span class="badge-status ${t.status==='ok'?'ok':'warn'}">${statusLabel(t.status)}</span></td><td class="cell-sub">${t.date}</td></tr>`).join('');
  document.getElementById('payoutTbody').innerHTML = PAYOUTS.map(p=>`
    <tr><td class="cell-sub">${p.id}</td><td>${p.amt}</td><td>${p.method}</td><td class="cell-sub">${p.date}</td>
    <td><span class="badge-status ok">${statusLabel(p.status)}</span></td></tr>`).join('');
}
function renderNotifs(){
  document.getElementById('notifList').innerHTML = NOTIFS.map(n=>`<div class="notif-item"><div>${n.ic}</div><div><div>${L(n.text)}</div><div class="n-time">${n.time}</div></div></div>`).join('');
  document.getElementById('fullNotifList').innerHTML = NOTIFS.map(n=>`
    <div class="attn-card"><div class="attn-ic">${n.ic}</div><div class="attn-text">${L(n.text)} <span class="cell-sub">· ${n.time}</span></div>
    <button class="btn sm ghost attn-actbtn">${L({en:'Mark read',ar:'وضع كمقروء'})}</button></div>`).join('');
}
function renderTickets(){
  document.getElementById('ticketTbody').innerHTML = TICKETS.map(t=>`
    <tr><td class="cell-sub">${t.id}</td><td>${L(t.topic)}</td><td class="cell-sub">${t.date}</td>
    <td><span class="badge-status ${t.status==='resolved'?'ok':'info'}">${statusLabel(t.status)}</span></td></tr>`).join('');
}

document.getElementById('notifBtn').addEventListener('click', ()=> document.getElementById('notifPanel').classList.toggle('show'));
document.addEventListener('click', e=>{
  if(!e.target.closest('#notifPanel') && !e.target.closest('#notifBtn')) document.getElementById('notifPanel').classList.remove('show');
});
document.getElementById('viewPublicBtn').addEventListener('click', ()=>{
  toast(L({en:'Opening public profile preview...',ar:'جارٍ فتح معاينة الملف العام...'}));
});

/* ======================================================================
   GLOBAL SEARCH (simple demo index)
====================================================================== */
document.getElementById('globalSearch').addEventListener('keydown', e=>{
  if(e.key==='Enter'){ toast(L({en:'Searching platform...',ar:'جارٍ البحث في المنصة...'})); }
});

/* ======================================================================
   INIT
====================================================================== */
function renderAll(){
  renderKPIs(); renderQA(); renderActivity(); renderAttention();
  renderBranches(); renderCatalog(); renderAvail(); renderTeam();
  renderOrders(); renderCal(); renderCustKpis(); renderAnalytics(); renderSearchInsights();
  renderOffers(); renderPosts(); renderReviews(); renderFinance(); renderNotifs(); renderTickets();
}
renderAll();

function applyQuorbTheme(theme){
  if(theme!=='light' && theme!=='dark') return;
  document.documentElement.dataset.theme = theme;
  try{
    localStorage.setItem('quorb-theme', theme);
  }catch(error){
    console.error('Unable to save the selected theme.', error);
  }
  document.getElementById('themeToggle').textContent = theme==='dark'?'☀️':'🌙';
}
window.addEventListener('message', event=>{
  if(event.origin!==window.location.origin || event.data?.type!=='quorb-theme') return;
  applyQuorbTheme(event.data.theme);
});
document.getElementById('themeToggle').addEventListener('click', ()=>{
  const theme = document.documentElement.dataset.theme==='dark'?'light':'dark';
  applyQuorbTheme(theme);
  if(window.parent!==window){
    window.parent.postMessage({type:'quorb-theme-change',theme},window.location.origin);
  }
});
try{
  applyQuorbTheme(localStorage.getItem('quorb-theme')==='dark'?'dark':'light');
}catch(error){
  console.error('Unable to read the saved theme.', error);
  applyQuorbTheme('light');
}
