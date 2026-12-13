/* ======================================================================
   i18n
====================================================================== */
const T = {
  g_account:{ar:'الحساب'}, g_mycity:{ar:'مدينتي'}, g_engagement:{ar:'التفاعل'}, g_settings:{ar:'الإعدادات'}, g_support:{ar:'الدعم'},
  nv_overview:{ar:'نظرة عامة'}, nv_profile:{ar:'ملفي الشخصي'}, nv_activity:{ar:'نشاطي'}, nv_saved:{ar:'المحفوظات'}, nv_plans:{ar:'خططي'},
  nv_upcoming:{ar:'القادم'}, nv_rewards:{ar:'المكافآت'}, nv_reviews:{ar:'تقييماتي'}, nv_offers:{ar:'العروض'},
  nv_notifications:{ar:'الإشعارات'}, nv_preferences:{ar:'التفضيلات'}, nv_privacy:{ar:'الخصوصية والأمان'}, nv_help:{ar:'المساعدة والدعم'}, nv_settings_short:{ar:'الإعدادات'},
  member_status:{ar:'عضو CITY Insider'}, search_ph:{ar:'ابحث في سيتي — أماكن، فعاليات، عروض...'},
  notifications:{ar:'الإشعارات'}, mark_all_read:{ar:'وضع الكل كمقروء'}, sign_out:{ar:'تسجيل الخروج'},
  greet_sub:{ar:'إليك ما يحدث في مدينتك.'}, quick_actions:{ar:'إجراءات سريعة'},
  upcoming_section:{ar:'📅 القادم'}, view_all:{ar:'عرض الكل'}, picked_for_you:{ar:'✨ مختار لك'},
  profile_sub:{ar:'أدر معلوماتك الشخصية'}, member_since:{ar:'عضو منذ مارس ٢٠٢٤'}, change_photo:{ar:'تغيير الصورة'},
  f_fullname:{ar:'الاسم الكامل'}, f_email:{ar:'البريد الإلكتروني'}, f_phone:{ar:'الهاتف'}, save_changes:{ar:'حفظ التغييرات'},
  location_prefs:{ar:'الموقع'}, preferred_city:{ar:'المدينة المفضلة'}, downtown:{ar:'وسط المدينة'},
  favorite_areas:{ar:'المناطق المفضلة'}, areas_val:{ar:'وسط المدينة، ريفرسايد'}, account_status:{ar:'حالة الحساب'}, active_member:{ar:'عضو نشط'},
  activity_sub:{ar:'كل ما فعلته على سيتي'}, tab_all:{ar:'الكل'}, tab_orders:{ar:'الطلبات'}, tab_bookings:{ar:'الحجوزات'}, tab_events:{ar:'الفعاليات'}, tab_reviews:{ar:'التقييمات'},
  saved_sub:{ar:'الأماكن والتجارب التي حفظتها'}, create_collection:{ar:'+ إنشاء مجموعة'}, collections:{ar:'المجموعات'},
  cat_restaurants:{ar:'مطاعم'}, cat_shopping:{ar:'تسوق'}, cat_services:{ar:'خدمات'}, cat_events:{ar:'فعاليات'},
  plans_sub:{ar:'مبنية باستخدام "ابنِ يومك" من سيتي'}, new_plan:{ar:'+ خطة جديدة'}, active_plans:{ar:'الخطط النشطة'}, past_plans:{ar:'الخطط السابقة'},
  upcoming_sub:{ar:'الحجوزات والطلبات والفعاليات القادمة'}, today_sec:{ar:'اليوم'}, thisweek_sec:{ar:'هذا الأسبوع'}, later_sec:{ar:'لاحقًا'},
  points_lbl:{ar:'نقطة سيتي'}, until_gold:{ar:'٥٥٠ نقطة حتى المستوى الذهبي'},
  earn_points:{ar:'اكسب نقاطًا'}, redeem:{ar:'استبدال'},
  my_reviews:{ar:'تقييماتي'}, offers_for_you:{ar:'عروض لك'},
  prefs_sub:{ar:'ساعد سيتي على تقديم توصيات أفضل لك'}, interests:{ar:'الاهتمامات'}, discovery_prefs:{ar:'تفضيلات الاكتشاف'},
  budget:{ar:'الميزانية'}, mood:{ar:'المزاج'}, save_preferences:{ar:'حفظ التفضيلات'},
  account_security:{ar:'أمان الحساب'}, s_password:{ar:'كلمة المرور'}, change_arrow:{ar:'تغيير ←'}, s_2fa:{ar:'التحقق الثنائي'}, s_enabled:{ar:'مفعّل'},
  s_sessions:{ar:'الجلسات النشطة'}, manage_arrow:{ar:'إدارة ←'}, s_loginhistory:{ar:'سجل الدخول'}, view_arrow:{ar:'عرض ←'}, signout_all:{ar:'تسجيل الخروج من جميع الأجهزة الأخرى'},
  privacy_controls:{ar:'الخصوصية'}, p_visibility:{ar:'ظهور الملف الشخصي'}, p_public:{ar:'عام'}, p_personalization:{ar:'التخصيص'},
  p_marketing:{ar:'الرسائل التسويقية'}, p_off:{ar:'متوقف'}, p_location:{ar:'أذونات الموقع'}, p_whileusing:{ar:'أثناء الاستخدام'},
  data_section:{ar:'البيانات'}, download_data:{ar:'تنزيل بياناتي'}, request_data:{ar:'طلب بيانات الحساب'}, delete_account:{ar:'حذف الحساب'},
  how_can_help:{ar:'كيف يمكننا المساعدة؟'}, search_articles:{ar:'ابحث في مقالات الدعم...'},
  contact_support:{ar:'تواصل مع الدعم'}, report_problem:{ar:'الإبلاغ عن مشكلة'}, report_business:{ar:'الإبلاغ عن نشاط تجاري'}, report_content:{ar:'الإبلاغ عن محتوى'},
  prev_requests:{ar:'الطلبات السابقة'}, cancel:{ar:'إلغاء'}, confirm:{ar:'تأكيد'},
};
let currentLang='en';
function tr(k){ return (currentLang==='ar' && T[k] && T[k].ar) ? T[k].ar : null; }
function L(obj){ return currentLang==='ar' ? obj.ar : obj.en; }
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
  document.getElementById('greetH').textContent = lang==='ar' ? 'مساء الخير، ليلى.' : 'Good afternoon, Layla.';
  document.getElementById('profPct').textContent = lang==='ar' ? '٧٢٪ اكتمال الملف الشخصي' : '72% profile complete';
  renderAll();
}
document.getElementById('sideLang').addEventListener('click', ()=> setLang(currentLang==='en'?'ar':'en'));

/* ======================================================================
   NAV
====================================================================== */
function goView(v){
  document.querySelectorAll('.nav-item[data-view]').forEach(n=>n.classList.toggle('active', n.dataset.view===v));
  document.querySelectorAll('.bottom-nav a[data-view]').forEach(n=>n.classList.toggle('active', n.dataset.view===v));
  document.querySelectorAll('.view').forEach(s=>s.classList.remove('active'));
  document.getElementById('view-'+v)?.classList.add('active');
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarScrim').classList.remove('show');
  document.getElementById('avatarMenu').classList.remove('show');
  window.scrollTo({top:0, behavior:'smooth'});
}
document.querySelectorAll('.nav-item[data-view], .bottom-nav a[data-view]').forEach(item=>{
  item.addEventListener('click', ()=> goView(item.dataset.view));
});
document.getElementById('hamburgerBtn').addEventListener('click', ()=>{
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebarScrim').classList.add('show');
});
document.getElementById('sidebarScrim').addEventListener('click', ()=>{
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarScrim').classList.remove('show');
});

/* ======================================================================
   TOAST / CONFIRM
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
  toast(L({en:'This action is not connected in the legacy account demo.',ar:'هذا الإجراء غير متصل بنسخة الحساب التجريبية القديمة.'}), 'danger');
}
const confirmOverlay = document.getElementById('confirmOverlay');
let pendingConfirm = null;
function askConfirm(title, sub, onConfirm){
  document.getElementById('confirmTitle').textContent = title;
  document.getElementById('confirmSub').textContent = sub;
  pendingConfirm = onConfirm;
  confirmOverlay.classList.add('show');
}
document.getElementById('confirmCancel').addEventListener('click', ()=> confirmOverlay.classList.remove('show'));
document.getElementById('confirmOk').addEventListener('click', ()=>{ confirmOverlay.classList.remove('show'); if(pendingConfirm) pendingConfirm(); });

document.getElementById('notifBtn').addEventListener('click', e=>{ e.stopPropagation(); document.getElementById('notifPanel').classList.toggle('show'); document.getElementById('avatarMenu').classList.remove('show'); });
document.getElementById('avatarBtn').addEventListener('click', e=>{ e.stopPropagation(); document.getElementById('avatarMenu').classList.toggle('show'); document.getElementById('notifPanel').classList.remove('show'); });
document.addEventListener('click', ()=>{ document.getElementById('notifPanel').classList.remove('show'); document.getElementById('avatarMenu').classList.remove('show'); });

/* ======================================================================
   DATA
====================================================================== */
const STATS = [
  {v:'2', l:{en:'Upcoming Bookings',ar:'حجوزات قادمة'}, target:'upcoming'},
  {v:'1', l:{en:'Active Order',ar:'طلب نشط'}, target:'upcoming'},
  {v:'12', l:{en:'Saved Places',ar:'أماكن محفوظة'}, target:'saved'},
  {v:'240', l:{en:'CITY Points',ar:'نقاط سيتي'}, target:'rewards'},
];
const QA = [
  {ic:'🧭', l:{en:'Explore CITY',ar:'استكشف سيتي'}}, {ic:'📍', l:{en:'Find a Place',ar:'ابحث عن مكان'}},
  {ic:'🗓️', l:{en:'Build Your Day',ar:'ابنِ يومك'}}, {ic:'❤️', l:{en:'View Saved',ar:'عرض المحفوظات'}}, {ic:'🏷️', l:{en:'View Offers',ar:'عرض العروض'}},
];
const UPCOMING = [
  {type:{en:'RESTAURANT BOOKING',ar:'حجز مطعم'}, name:'Burger House', meta:{en:'Today · 7:30 PM · Downtown',ar:'اليوم · ٧:٣٠ م · وسط المدينة'}, status:'ok', statusL:{en:'Confirmed',ar:'مؤكد'}, ic:'🍔'},
  {type:{en:'EVENT',ar:'فعالية'}, name:'City Music Festival', meta:{en:'Sat, Sep 12 · 7:00 PM · Riverside Park',ar:'السبت ١٢ سبتمبر · ٧:٠٠ م · حديقة ريفرسايد'}, status:'info', statusL:{en:'Ticket ready',ar:'التذكرة جاهزة'}, ic:'🎉'},
  {type:{en:'ORDER',ar:'طلب'}, name:'Urban Coffee', meta:{en:'Est. 15 min',ar:'الوقت المتوقع ١٥ دقيقة'}, status:'warn', statusL:{en:'Preparing',ar:'قيد التحضير'}, ic:'☕'},
];
const DISCOVERY = [
  {name:'Slow Drip Co.', tag:{en:'Because you saved 3 cafés',ar:'لأنك حفظت ٣ مقاهٍ'}, cat:{en:'Café · $$',ar:'مقهى · $$'}, ic:'☕'},
  {name:'Riverside Night Market', tag:{en:'Trending this weekend',ar:'رائج هذا الأسبوع'}, cat:{en:'Event · Free',ar:'فعالية · مجاني'}, ic:'🎪'},
  {name:'Elite Barber Co.', tag:{en:'Popular near you',ar:'شائع بالقرب منك'}, cat:{en:'Beauty · $$',ar:'تجميل · $$'}, ic:'💈'},
  {name:'Studio 12 Pottery', tag:{en:'New in your area',ar:'جديد في منطقتك'}, cat:{en:'Activity · $$$',ar:'نشاط · $$$'}, ic:'🎨'},
];

const ACTIVITY = {
  all:[
    {ic:'🍽️', t:{en:'Booked a table at Burger House',ar:'حجز طاولة في برجر هاوس'}, d:'Today, 2:12 PM', status:'ok', statusL:{en:'Confirmed',ar:'مؤكد'}},
    {ic:'🎟️', t:{en:'Purchased ticket — City Music Festival',ar:'شراء تذكرة — مهرجان الموسيقى'}, d:'Yesterday', status:'ok', statusL:{en:'Confirmed',ar:'مؤكد'}},
    {ic:'☕', t:{en:'Placed an order at Urban Coffee',ar:'طلب من أوربان كوفي'}, d:'Today, 1:40 PM', status:'warn', statusL:{en:'Preparing',ar:'قيد التحضير'}},
    {ic:'❤️', t:{en:'Saved Slow Drip Co.',ar:'حفظ Slow Drip Co.'}, d:'2 days ago', status:'info', statusL:{en:'Saved',ar:'محفوظ'}},
    {ic:'⭐', t:{en:'Left a review for Elite Barber Co.',ar:'ترك تقييمًا لـ Elite Barber Co.'}, d:'3 days ago', status:'ok', statusL:{en:'Published',ar:'منشور'}},
  ],
};
ACTIVITY.orders = ACTIVITY.all.filter(a=>a.t.en.includes('order'));
ACTIVITY.bookings = ACTIVITY.all.filter(a=>a.t.en.includes('Booked'));
ACTIVITY.events = ACTIVITY.all.filter(a=>a.t.en.includes('ticket'));
ACTIVITY.reviews = ACTIVITY.all.filter(a=>a.t.en.includes('review'));

const COLLECTIONS = [
  {name:{en:'Weekend Ideas',ar:'أفكار لعطلة نهاية الأسبوع'}, count:12},
  {name:{en:'Date Night',ar:'ليلة رومانسية'}, count:7},
  {name:{en:'Things to Try',ar:'أشياء لأجربها'}, count:18},
];
const SAVED = [
  {name:'Burger House', cat:{en:'Restaurant · $$',ar:'مطعم · $$'}, tagType:'restaurants', ic:'🍔'},
  {name:'Urban Store', cat:{en:'Shopping · $$',ar:'تسوق · $$'}, tagType:'shopping', ic:'🛍️'},
  {name:'Elite Barber Co.', cat:{en:'Services · $$',ar:'خدمات · $$'}, tagType:'services', ic:'💈'},
  {name:'City Music Festival', cat:{en:'Event · Free',ar:'فعالية · مجاني'}, tagType:'events', ic:'🎉'},
  {name:'Slow Drip Co.', cat:{en:'Café · $$',ar:'مقهى · $$'}, tagType:'restaurants', ic:'☕'},
];

const ACTIVE_PLAN = {
  title:{en:'Saturday in CITY',ar:'سبت في المدينة'},
  steps:[
    ['10:00 AM', {en:'Breakfast',ar:'إفطار'}], ['12:00 PM', {en:'Shopping',ar:'تسوق'}],
    ['3:00 PM', {en:'Café',ar:'مقهى'}], ['7:00 PM', {en:'Dinner',ar:'عشاء'}], ['9:00 PM', {en:'Event',ar:'فعالية'}],
  ]
};
const PAST_PLANS = [
  {name:{en:'Sunday Chill Day',ar:'يوم أحد هادئ'}, date:'Aug 24'},
  {name:{en:'Date Night Downtown',ar:'ليلة رومانسية في وسط المدينة'}, date:'Aug 17'},
];

const UP_TODAY = [{n:'Burger House', m:{en:'7:30 PM · Table for 2',ar:'٧:٣٠ م · طاولة لشخصين'}, act:{en:'Directions',ar:'الاتجاهات'}}];
const UP_WEEK = [{n:'City Music Festival', m:{en:'Sat · 7:00 PM',ar:'السبت · ٧:٠٠ م'}, act:{en:'View Ticket',ar:'عرض التذكرة'}}];
const UP_LATER = [{n:'Annual Passport Renewal', m:{en:'Government Services · Sep 20',ar:'الخدمات الحكومية · ٢٠ سبتمبر'}, act:{en:'Modify',ar:'تعديل'}}];

const TIERS = [
  {ic:'🧭', name:{en:'Explorer',ar:'مستكشف'}, current:false},
  {ic:'💫', name:{en:'Insider',ar:'مطّلع'}, current:true},
  {ic:'🏙️', name:{en:'Local',ar:'محلي'}, current:false},
  {ic:'👑', name:{en:'CITY VIP',ar:'CITY VIP'}, current:false},
];
const EARN = [
  {en:'Complete a booking',ar:'أكمل حجزًا', pts:'+20'}, {en:'Attend an event',ar:'احضر فعالية', pts:'+50'},
  {en:'Leave a useful review',ar:'اترك تقييمًا مفيدًا', pts:'+15'}, {en:'Discover new businesses',ar:'اكتشف أعمالًا جديدة', pts:'+10'},
];
const REDEEM = [
  {t:{en:'10% Off Any Order',ar:'خصم ١٠٪ على أي طلب'}, pts:'500 pts'},
  {t:{en:'Free Coffee',ar:'قهوة مجانية'}, pts:'300 pts'},
  {t:{en:'Priority Booking',ar:'حجز ذو أولوية'}, pts:'800 pts'},
  {t:{en:'CITY Merch',ar:'منتجات سيتي'}, pts:'1200 pts'},
];

const REVIEWS = [
  {biz:'Elite Barber Co.', r:5, t:{en:'Great cut, super friendly staff.',ar:'قصة رائعة وطاقم لطيف جدًا.'}, d:'3 days ago', resp:{en:'Thank you Layla! See you again soon 🙌',ar:'شكرًا ليلى! نراك قريبًا 🙌'}},
  {biz:'Burger House', r:4, t:{en:'Good food, a bit of a wait during rush hour.',ar:'طعام جيد، انتظار بسيط في وقت الذروة.'}, d:'1 week ago', resp:null},
];

const OFFERS = [
  {t:{en:'20% OFF Iced Drinks',ar:'خصم ٢٠٪ على المشروبات الباردة'}, biz:'Urban Coffee', exp:{en:'Expires in 3 days',ar:'تنتهي خلال ٣ أيام'}, ic:'☕'},
  {t:{en:'Free Beard Trim',ar:'تهذيب لحية مجاني'}, biz:'Elite Barber Co.', exp:{en:'Expires in 6 days',ar:'تنتهي خلال ٦ أيام'}, ic:'💈'},
  {t:{en:'BOGO Burgers',ar:'برجر ٢×١'}, biz:'Burger House', exp:{en:'Expires in 1 day',ar:'تنتهي خلال يوم واحد'}, ic:'🍔'},
];

const NOTIFS = [
  {ic:'✅', t:{en:'Your booking at Burger House is confirmed.',ar:'تم تأكيد حجزك في برجر هاوس.'}, time:'10 min ago', cat:'bookings'},
  {ic:'☕', t:{en:'Your order is ready for pickup.',ar:'طلبك جاهز للاستلام.'}, time:'25 min ago', cat:'orders'},
  {ic:'🎉', t:{en:'New event near you: Riverside Night Market.',ar:'فعالية جديدة بالقرب منك: سوق ريفرسايد الليلي.'}, time:'2 hrs ago', cat:'events'},
  {ic:'🏷️', t:{en:'Your saved place Urban Coffee has a new offer.',ar:'أوربان كوفي المحفوظ لديك لديه عرض جديد.'}, time:'Yesterday', cat:'offers'},
  {ic:'🔐', t:{en:'New login detected from a new device.',ar:'تم رصد تسجيل دخول جديد من جهاز جديد.'}, time:'2 days ago', cat:'security'},
];

const INTERESTS = ['Food','Cafés','Fitness','Beauty','Shopping','Entertainment','Events','Travel','Family','Sports','Nightlife','Services','Government'];
const INTERESTS_AR = {'Food':'مطاعم','Cafés':'مقاهٍ','Fitness':'لياقة','Beauty':'تجميل','Shopping':'تسوق','Entertainment':'ترفيه','Events':'فعاليات','Travel':'سفر','Family':'عائلة','Sports':'رياضة','Nightlife':'حياة ليلية','Services':'خدمات','Government':'حكومي'};
const SELECTED_INTERESTS = ['Food','Cafés','Entertainment'];
const BUDGETS = [{en:'Budget-friendly',ar:'اقتصادي'},{en:'Moderate',ar:'متوسط'},{en:'Premium',ar:'مميز'},{en:'Luxury',ar:'فاخر'}];
const MOODS = [{en:'Chill',ar:'هادئ'},{en:'Exciting',ar:'مثير'},{en:'Romantic',ar:'رومانسي'},{en:'Family',ar:'عائلي'},{en:'Social',ar:'اجتماعي'},{en:'Quiet',ar:'هادئ جدًا'},{en:'Adventure',ar:'مغامرة'}];

const HELP_CATS = [{en:'Account',ar:'الحساب'},{en:'Orders',ar:'الطلبات'},{en:'Bookings',ar:'الحجوزات'},{en:'Payments',ar:'المدفوعات'},{en:'Rewards',ar:'المكافآت'},{en:'Privacy',ar:'الخصوصية'},{en:'Safety',ar:'السلامة'}];
const TICKETS = [{id:'#S-812', t:{en:'Refund not received',ar:'لم يصل المبلغ المسترد'}, status:'ok', statusL:{en:'Resolved',ar:'تم الحل'}}];

/* ======================================================================
   RENDER
====================================================================== */
function saveIcon(cat){ return {restaurants:'🍔', shopping:'🛍️', services:'💈', events:'🎉'}[cat] || '📍'; }

function renderStats(){
  document.getElementById('statGrid').innerHTML = STATS.map(s=>`
    <div class="stat-card" onclick="goView('${s.target}')"><div class="stat-num">${s.v}</div><div class="stat-label">${L(s.l)}</div></div>`).join('');
}
function renderQA(){
  document.getElementById('qaGrid').innerHTML = QA.map(q=>`<button class="qa-btn" onclick="toast('${L({en:'Opening...',ar:'جارٍ الفتح...'})}')"><span class="ic">${q.ic}</span>${L(q.l)}</button>`).join('');
}
function renderUpcomingHome(){
  document.getElementById('upScroll').innerHTML = UPCOMING.map(u=>`
    <div class="up-card"><div class="up-top"><span class="up-type">${L(u.type)}</span><span class="badge-status ${u.status}">${L(u.statusL)}</span></div>
    <div class="up-name">${u.ic} ${u.name}</div><div class="up-meta">${L(u.meta)}</div>
    <button class="btn sm ghost full" onclick="goView('upcoming')">${L({en:'View',ar:'عرض'})}</button></div>`).join('');
}
function renderDiscovery(){
  document.getElementById('discGrid').innerHTML = DISCOVERY.map((d,i)=>`
    <div class="place-card"><div class="place-tag">${L(d.tag)}</div>
    <div class="place-img">${d.ic}<button class="save-btn" onclick="event.stopPropagation(); this.classList.toggle('saved'); this.textContent=this.classList.contains('saved')?'♥':'♡';">♡</button></div>
    <div class="place-body"><div class="place-name">${d.name}</div><div class="place-meta">${L(d.cat)}</div></div></div>`).join('');
}
let actTab='all';
function renderActivity(){
  const items = ACTIVITY[actTab] || [];
  document.getElementById('activityList').innerHTML = items.length ? items.map(a=>`
    <div class="act-row"><div class="act-ic">${a.ic}</div><div class="act-body"><div class="act-title">${L(a.t)}</div><div class="act-meta">${a.d}</div></div>
    <span class="badge-status ${a.status}">${L(a.statusL)}</span></div>`).join('') :
    emptyState('📭', L({en:'Nothing here yet',ar:'لا يوجد شيء هنا بعد'}), '', null);
}
document.getElementById('actTabs').addEventListener('click', e=>{
  if(!e.target.classList.contains('tab')) return;
  document.querySelectorAll('#actTabs .tab').forEach(t=>t.classList.remove('on')); e.target.classList.add('on');
  actTab = e.target.dataset.t; renderActivity();
});
function renderCollections(){
  document.getElementById('collGrid').innerHTML = COLLECTIONS.map(c=>`
    <div class="coll-card"><div class="coll-name">${L(c.name)}</div><div class="coll-count">${c.count} ${L({en:'places',ar:'مكانًا'})}</div></div>`).join('');
}
let savedTab='all';
function renderSaved(){
  const items = savedTab==='all' ? SAVED : SAVED.filter(s=>s.tagType===savedTab);
  document.getElementById('savedGrid').innerHTML = items.length ? items.map(s=>`
    <div class="place-card"><div class="place-img">${s.ic}<button class="save-btn saved" onclick="this.parentElement.parentElement.remove()">♥</button></div>
    <div class="place-body"><div class="place-name">${s.name}</div><div class="place-meta">${L(s.cat)}</div></div></div>`).join('') :
    emptyState('❤️', L({en:'Your CITY is waiting.',ar:'مدينتك بانتظارك.'}), L({en:'Save places you want to visit and find them here later.',ar:'احفظ الأماكن التي تريد زيارتها وستجدها هنا لاحقًا.'}), L({en:'Explore CITY',ar:'استكشف سيتي'}));
}
document.getElementById('savedTabs').addEventListener('click', e=>{
  if(!e.target.classList.contains('tab')) return;
  document.querySelectorAll('#savedTabs .tab').forEach(t=>t.classList.remove('on')); e.target.classList.add('on');
  savedTab = e.target.dataset.t; renderSaved();
});
function emptyState(ic, h, p, btnText){
  return `<div class="empty-state"><div class="empty-ic">${ic}</div><div class="empty-h">${h}</div>${p?`<div class="empty-p">${p}</div>`:''}${btnText?`<button class="btn pri" onclick="goView('overview')">${btnText}</button>`:''}</div>`;
}
function renderPlans(){
  document.getElementById('activePlan').innerHTML = `
    <div class="plan-card"><div class="plan-head"><div class="plan-title">${L(ACTIVE_PLAN.title)}</div>
    <div class="plan-actions"><button class="btn sm ghost">${L({en:'Edit Plan',ar:'تعديل الخطة'})}</button><button class="btn sm ghost">${L({en:'Add Activity',ar:'إضافة نشاط'})}</button><button class="btn sm ghost">${L({en:'Share',ar:'مشاركة'})}</button><button class="btn sm ghost">${L({en:'Duplicate',ar:'نسخ'})}</button></div></div>
    ${ACTIVE_PLAN.steps.map(s=>`<div class="plan-step"><div class="plan-time">${s[0]}</div><div class="plan-dot"></div><div class="plan-line"></div><div class="plan-label">${L(s[1])}</div></div>`).join('')}
    </div>`;
  document.getElementById('pastPlans').innerHTML = PAST_PLANS.map(p=>`
    <div class="act-row"><div class="act-ic">📋</div><div class="act-body"><div class="act-title">${L(p.name)}</div><div class="act-meta">${p.date}</div></div>
    <button class="btn sm ghost">${L({en:'Recreate',ar:'إعادة إنشاء'})}</button></div>`).join('');
}
function renderUpcomingPage(){
  const mk = (arr)=> arr.length ? arr.map(u=>`
    <div class="act-row"><div class="act-ic">📍</div><div class="act-body"><div class="act-title">${u.n}</div><div class="act-meta">${L(u.m)}</div></div>
    <button class="btn sm ghost">${L(u.act)}</button></div>`).join('') : emptyState('🗓️', L({en:'Nothing planned yet.',ar:'لا يوجد شيء مخطط له بعد.'}), L({en:'Find somewhere to go or build your perfect day.',ar:'ابحث عن مكان تذهب إليه أو ابنِ يومك المثالي.'}), L({en:'Discover',ar:'اكتشف'}));
  document.getElementById('upToday').innerHTML = mk(UP_TODAY);
  document.getElementById('upWeek').innerHTML = mk(UP_WEEK);
  document.getElementById('upLater').innerHTML = mk(UP_LATER);
}
function renderRewards(){
  document.getElementById('tierGrid').innerHTML = TIERS.map(t=>`<div class="tier-card ${t.current?'current':''}"><div class="tier-ic">${t.ic}</div><div class="tier-name">${L(t.name)}</div></div>`).join('');
  document.getElementById('earnList').innerHTML = EARN.map(e=>`<div class="earn-row"><span>${L(e)}</span><b style="color:var(--green)">${e.pts}</b></div>`).join('');
  document.getElementById('redeemGrid').innerHTML = REDEEM.map(r=>`<div class="redeem-card"><div style="font-weight:700; font-size:13px; margin-bottom:4px;">${L(r.t)}</div><div class="redeem-pts">${r.pts}</div></div>`).join('');
}
function renderReviews(){
  document.getElementById('reviewList').innerHTML = REVIEWS.length ? REVIEWS.map(r=>`
    <div class="review-card"><div class="review-top"><div class="review-biz">${r.biz}</div><div>${'⭐'.repeat(r.r)}</div></div>
    <div style="font-size:13px; color:var(--ink-soft); margin-bottom:8px;">${L(r.t)}</div><div class="cell-sub" style="font-family:var(--ff-m); font-size:11px; color:var(--ink-dim);">${r.d}</div>
    ${r.resp?`<div class="review-resp">💬 ${L(r.resp)}</div>`:''}
    <div style="display:flex; gap:8px; margin-top:12px;"><button class="btn sm ghost">${L({en:'Edit Review',ar:'تعديل التقييم'})}</button><button class="btn sm ghost">${L({en:'Report Issue',ar:'الإبلاغ عن مشكلة'})}</button></div>
    </div>`).join('') : emptyState('⭐', L({en:'Your experience can help others.',ar:'تجربتك يمكن أن تساعد الآخرين.'}), '', L({en:'Explore places',ar:'استكشف الأماكن'}));
}
function renderOffers(){
  document.getElementById('offerGrid').innerHTML = OFFERS.map(o=>`
    <div class="offer-card"><div class="offer-exp">${L(o.exp)}</div>
    <div style="font-size:26px; margin-bottom:8px;">${o.ic}</div>
    <div style="font-weight:700; font-size:14px; margin-bottom:2px;">${L(o.t)}</div>
    <div class="cell-sub" style="margin-bottom:14px;">${o.biz}</div>
    <div style="display:flex; gap:8px;"><button class="btn sm pri" onclick="unavailableAction()">${L({en:'Redeem',ar:'استبدال'})}</button><button class="btn sm ghost" onclick="unavailableAction()">${L({en:'Save',ar:'حفظ'})}</button></div>
    </div>`).join('');
}
let notifFilter='all';
function renderNotifTop(){
  document.getElementById('notifListTop').innerHTML = NOTIFS.slice(0,5).map(n=>`<div class="notif-item"><div>${n.ic}</div><div><div>${L(n.t)}</div><div class="n-time">${n.time}</div></div></div>`).join('');
}
function renderNotifFull(){
  const cats = ['all','orders','bookings','events','offers','security'];
  const catLabels = {all:{en:'All',ar:'الكل'}, orders:{en:'Orders',ar:'الطلبات'}, bookings:{en:'Bookings',ar:'الحجوزات'}, events:{en:'Events',ar:'الفعاليات'}, offers:{en:'Offers',ar:'العروض'}, security:{en:'Security',ar:'الأمان'}};
  document.getElementById('notifFilterChips').innerHTML = cats.map(c=>`<button class="chip ${c===notifFilter?'on':''}" data-c="${c}">${L(catLabels[c])}</button>`).join('');
  const items = notifFilter==='all' ? NOTIFS : NOTIFS.filter(n=>n.cat===notifFilter);
  document.getElementById('notifFullList').innerHTML = items.map(n=>`
    <div class="act-row"><div class="act-ic">${n.ic}</div><div class="act-body"><div class="act-title">${L(n.t)}</div><div class="act-meta">${n.time}</div></div>
    <button class="btn sm ghost">${L({en:'Mark read',ar:'وضع كمقروء'})}</button></div>`).join('');
}
document.getElementById('notifFilterChips').addEventListener('click', e=>{
  if(!e.target.classList.contains('chip')) return;
  notifFilter = e.target.dataset.c; renderNotifFull();
});
function renderPrefs(){
  document.getElementById('interestChips').innerHTML = INTERESTS.map(i=>`<button class="chip ${SELECTED_INTERESTS.includes(i)?'on':''}" onclick="this.classList.toggle('on')">${currentLang==='ar'?INTERESTS_AR[i]:i}</button>`).join('');
  document.getElementById('budgetChips').innerHTML = BUDGETS.map((b,i)=>`<button class="chip ${i===1?'on':''}" onclick="this.parentElement.querySelectorAll('.chip').forEach(c=>c.classList.remove('on')); this.classList.add('on');">${L(b)}</button>`).join('');
  document.getElementById('moodChips').innerHTML = MOODS.map((m,i)=>`<button class="chip ${i===0?'on':''}" onclick="this.classList.toggle('on')">${L(m)}</button>`).join('');
}
function renderHelp(){
  document.getElementById('helpCats').innerHTML = HELP_CATS.map(c=>`<button class="chip">${L(c)}</button>`).join('');
  document.getElementById('ticketList').innerHTML = TICKETS.map(t=>`
    <div class="earn-row"><span>${t.id} — ${L(t.t)}</span><span class="badge-status ${t.status}">${L(t.statusL)}</span></div>`).join('');
}

/* ======================================================================
   INIT
====================================================================== */
function renderAll(){
  renderStats(); renderQA(); renderUpcomingHome(); renderDiscovery(); renderActivity();
  renderCollections(); renderSaved(); renderPlans(); renderUpcomingPage(); renderRewards();
  renderReviews(); renderOffers(); renderNotifTop(); renderNotifFull(); renderPrefs(); renderHelp();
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
