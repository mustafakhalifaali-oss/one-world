

/* Consolidated from the existing V6 -> V7 -> V8 runtime layers. */
(function(){'use strict';
const $=id=>document.getElementById(id), body=document.body;
const STORE={lang:'owm_v6_language',theme:'owm_v6_theme',prefs:'owm_v6_preferences',favorites:'owm_v6_favorites',recent:'owm_v6_recent',drafts:'owm_v6_request_drafts',provider:'owm_v6_provider_draft',support:'owm_v6_support_draft'};
const DOMAIN=[
{id:'travel',ar:'السفر والتنقل',en:'Travel & mobility',icon:'✈️',color:'#35dfc7',hintAr:'الرحلات والإقامة والحركة',hintEn:'Trips, stays and mobility'},
{id:'living',ar:'السكن والحياة',en:'Living & housing',icon:'⌂',color:'#e0a55b',hintAr:'المنازل والعقارات وخدمات المعيشة',hintEn:'Homes, property and living'},
{id:'work',ar:'العمل والاقتصاد',en:'Work & economy',icon:'▣',color:'#53bdff',hintAr:'الوظائف والأعمال والمهارات',hintEn:'Jobs, business and skills'},
{id:'education',ar:'التعليم والمعرفة',en:'Education & learning',icon:'▤',color:'#c4a0ff',hintAr:'التعلّم والتدريب والمعرفة',hintEn:'Learning, training and knowledge'},
{id:'health',ar:'الصحة والرعاية',en:'Health & care',icon:'✚',color:'#ff90ad',hintAr:'الرعاية الصحية والوقاية',hintEn:'Healthcare and prevention'},
{id:'safety',ar:'السلامة والمساعدة',en:'Safety & assistance',icon:'◇',color:'#f4ca68',hintAr:'الحماية والطوارئ والمساندة',hintEn:'Protection, emergency and assistance'},
{id:'food',ar:'الغذاء والتسوق',en:'Food & shopping',icon:'◈',color:'#87dc88',hintAr:'الطعام والمنتجات والشراء',hintEn:'Food, goods and shopping'},
{id:'daily',ar:'الخدمات اليومية',en:'Everyday services',icon:'⌁',color:'#53bdff',hintAr:'خدمات منزلية وشخصية متكررة',hintEn:'Home and personal services'},
{id:'technology',ar:'التقنية والاتصالات',en:'Technology & connectivity',icon:'⌘',color:'#9fb4ff',hintAr:'الأدوات الرقمية والبنية التقنية',hintEn:'Digital tools and technical infrastructure'},
{id:'community',ar:'المجتمع والأسرة',en:'Community & family',icon:'◎',color:'#ff90ad',hintAr:'الأسرة والمجتمع والاندماج',hintEn:'Family, community and inclusion'},
{id:'entertainment',ar:'الترفيه والثقافة',en:'Entertainment & culture',icon:'✦',color:'#f5b46c',hintAr:'الأنشطة والثقافة والمحتوى',hintEn:'Activities, culture and content'},
{id:'environment',ar:'البيئة والعالم',en:'Environment & planet',icon:'♧',color:'#80cf86',hintAr:'البيئة والاستدامة والمناخ',hintEn:'Environment, sustainability and climate'},
{id:'global',ar:'الخدمات العالمية',en:'Global services',icon:'🌐',color:'#48ddcb',hintAr:'أدوات ومعلومات عابرة للحدود',hintEn:'Cross-border tools and information'}];
const L={
 ar:{home:'الرئيسية',services:'الخدمات',ai:'One World AI',workspace:'مساحتي',money:'المال والمدفوعات',account:'الحساب والأمان',provider:'الأعمال والمزودون',support:'المساعدة والثقة',search:'ابحث عن خدمة أو مجال…',catalog:'كتالوج',live:'متصل فعليًا',service:'خدمة',servicesPlural:'خدمات',groups:'مجموعات خيارات',choices:'اختيارات',favorite:'حفظ في المفضلة',unfavorite:'إزالة من المفضلة',open:'فتح الخدمة',empty:'لا توجد عناصر لعرضها بعد.',emptyFav:'لم تحفظ خدمات بعد. افتح أي خدمة واضغط رمز القلب لإضافتها.',emptyDraft:'لا توجد مسودات محفوظة بعد. افتح خدمة واختر الخيارات ثم احفظ مسودة.',emptyRecent:'ستظهر الخدمات التي تفتحها هنا.',choose:'اختر الخيارات التي تحتاجها من المجموعات التالية.',multiple:'اختيارات متعددة',single:'اختر خيارًا واحدًا',selected:'اختيارات محددة',saveDraft:'حفظ مسودة الطلب',copyLink:'نسخ رابط الخدمة',configure:'ابدأ إعداد الخدمة',saved:'تم الحفظ على هذا الجهاز.',copied:'تم النسخ.',copyFailed:'تعذر النسخ؛ انسخ الرابط من شريط العنوان.',noOptions:'لا توجد خيارات مطابقة.',allDomains:'كل المجالات',sortCatalog:'ترتيب الكتالوج',sortName:'الاسم',sortOptions:'الأكثر خيارات',clearFilters:'مسح الفلاتر',noResults:'لا توجد نتائج مطابقة. جرب كلمات أخرى أو اختر كل المجالات.',groupCount:'مجموعة',optionCount:'اختيار',catalogStatus:'كتالوج',operationalNote:'الخدمة والخيارات مدرجة في الكتالوج، لكن الحجز أو الدفع أو التنفيذ الفعلي يتطلب تكاملًا تشغيليًا متاحًا في بلدك.',draftSaved:'حُفظت مسودة الطلب في مساحتك على هذا الجهاز.',favoriteSaved:'تم تحديث المفضلة.',remove:'حذف',export:'تصدير',lastOpened:'آخر فتح',localOnly:'محلي على هذا الجهاز',noData:'لا توجد بيانات بعد.',savedOn:'حُفظ في',draft:'مسودة',draftDeleted:'تم حذف المسودة.',confirmClear:'هل تريد حذف بيانات مساحة العمل المحلية؟ لا يمكن التراجع عن هذا الإجراء.',workspaceCleared:'تم مسح بيانات مساحة العمل المحلية.',exportDone:'تم تجهيز ملف التصدير.',requestTitle:'طلب الخدمة',optionSummary:'ملخص الخيارات',createdAt:'وقت الإعداد',loading:'جارٍ التحميل…',loadFail:'تعذر تحميل الكتالوج. تأكد من توفر ملفات بيانات V6.',favRemoved:'أُزيلت من المفضلة.',finderNoQuery:'اكتب احتياجك أولًا حتى أبحث داخل الكتالوج.',finderMatches:'خدمات مقترحة من الكتالوج',localSearch:'مطابقة محلية',aboutCatalog:'نتائج مبنية على نصوص الكتالوج المحلية، وليست استجابة من نموذج ذكاء اصطناعي خارجي.',noHelp:'لا توجد مقالات مطابقة.',required:'أكمل الحقول المطلوبة.',draftLocal:'تم حفظ المسودة محليًا فقط؛ لم تُرسل إلى الخادم.',rateNeeded:'أدخل سعرًا أكبر من صفر لحساب التحويل.',calculated:'القيمة المحسوبة',notConnected:'غير متصل أو لم يتم تأكيده',connected:'يستجيب',guest:'لا توجد جلسة مسجلة دخول',checking:'جارٍ الفحص…',sessionKnown:'استجابة الجلسة',backend:'واجهة الخادم',health:'فحص صحة الخادم',platform:'حالة المنصة',plans:'خطط الأعمال',statusFail:'تعذر التحقق من هذا المسار',preferencesSaved:'حُفظت التفضيلات على هذا الجهاز.',confirmDelete:'هل تريد حذف التفضيلات والمفضلة والمسودات المحلية من هذا الجهاز؟',dataCleared:'تم حذف البيانات المحلية المحددة.',language:'لغة الواجهة',theme:'المظهر',country:'الدولة المفضلة',dark:'داكن',light:'فاتح',system:'حسب الجهاز',exportLocal:'تصدير البيانات المحلية',providerSaved:'حُفظ ملف المزود كمسودة محلية.',supportSaved:'حُفظ طلب الدعم كمسودة محلية.',faq1:'هل كل خدمات الكتالوج تعمل فعليًا؟',faq1a:'لا. الكتالوج يصف نطاق الخدمة وخياراتها. الإتاحة الفعلية تحتاج مزودًا مناسبًا، وتغطية دولة، وواجهات تشغيل واختبارات.',faq2:'هل يمكنني تسجيل الدخول الآن؟',faq2a:'تتحقق الواجهة من /api/me؛ إذا أعاد الخادم 401 فهذا يعني أن الطلب الحالي غير مسجّل الدخول. لا نعرض نموذج تسجيل غير متصل.',faq3:'هل يتم قبول المدفوعات؟',faq3a:'لا تعرض هذه الواجهة دفعًا فعليًا إلا عندما يتم إعداد مزود الدفع وربط جلسة الدفع والتحقق من Webhooks في الخادم.',faq4:'هل تزامن المفضلة والمسودات عبر الأجهزة؟',faq4a:'في هذه النسخة تحفظ محليًا على جهازك فقط. التزامن السحابي يتطلب حسابًا وتخزينًا خادميًا وصلاحيات وصول.',faq5:'كيف أطلب حذف بياناتي؟',faq5a:'يمكنك حذف البيانات المحلية من إعدادات الحساب. حذف البيانات الخادمية يتطلب تدفق حذف حساب متصلًا وقابلًا للتحقق.',helpTechnical:'الدعم التقني',noCloud:'غير متزامن سحابيًا',save:'حفظ',close:'إغلاق'},
 en:{home:'Home',services:'Services',ai:'One World AI',workspace:'Workspace',money:'Money & payments',account:'Account & security',provider:'Business & providers',support:'Help & trust',search:'Search services and domains…',catalog:'Catalog',live:'Live',service:'service',servicesPlural:'services',groups:'option groups',choices:'choices',favorite:'Save to favorites',unfavorite:'Remove from favorites',open:'Open service',empty:'Nothing to show yet.',emptyFav:'No favorites yet. Open a service and tap the heart to save it.',emptyDraft:'No saved drafts yet. Open a service, select options and save a draft.',emptyRecent:'Services you open will appear here.',choose:'Choose what you need from the groups below.',multiple:'Multiple selections',single:'Choose one option',selected:'selected',saveDraft:'Save request draft',copyLink:'Copy service link',configure:'Configure service',saved:'Saved on this device.',copied:'Copied.',copyFailed:'Could not copy; copy the URL from the address bar.',noOptions:'No matching options.',allDomains:'All domains',sortCatalog:'Catalog order',sortName:'Name',sortOptions:'Most options',clearFilters:'Clear filters',noResults:'No matching results. Try other words or select all domains.',groupCount:'groups',optionCount:'choices',catalogStatus:'Catalog',operationalNote:'This service and its options are listed in the catalog, but real booking, payment or fulfillment requires an operational integration available in your country.',draftSaved:'Request draft saved to your workspace on this device.',favoriteSaved:'Favorites updated.',remove:'Remove',export:'Export',lastOpened:'Last opened',localOnly:'Local to this device',noData:'No data yet.',savedOn:'Saved',draft:'Draft',draftDeleted:'Draft deleted.',confirmClear:'Clear local workspace data? This action cannot be undone.',workspaceCleared:'Local workspace cleared.',exportDone:'Export file prepared.',requestTitle:'Service request',optionSummary:'Option summary',createdAt:'Created at',loading:'Loading…',loadFail:'Could not load the catalog. Check that V6 data files are available.',favRemoved:'Removed from favorites.',finderNoQuery:'Describe your need first to search the catalog.',finderMatches:'Suggested catalog services',localSearch:'Local matching',aboutCatalog:'Results come from local catalog text, not an external AI model response.',noHelp:'No matching articles.',required:'Complete the required fields.',draftLocal:'Draft saved locally only; it was not sent to the server.',rateNeeded:'Enter a rate greater than zero to calculate.',calculated:'Calculated amount',notConnected:'Not connected or not verified',connected:'Responding',guest:'No signed-in session',checking:'Checking…',sessionKnown:'Session response',backend:'Backend endpoint',health:'Backend health',platform:'Platform status',plans:'Business plans',statusFail:'Could not verify this endpoint',preferencesSaved:'Preferences saved on this device.',confirmDelete:'Delete local preferences, favorites and drafts from this device?',dataCleared:'Selected local data cleared.',language:'Interface language',theme:'Appearance',country:'Preferred country',dark:'Dark',light:'Light',system:'System',exportLocal:'Export local data',providerSaved:'Provider profile saved as a local draft.',supportSaved:'Support request saved as a local draft.',faq1:'Are all catalog services operational?',faq1a:'No. The catalog describes service scope and options. Real availability requires a suitable provider, country coverage, operational APIs and testing.',faq2:'Can I sign in right now?',faq2a:'The interface checks /api/me; a 401 response means the current request is not signed in. We do not show an unconnected sign-in form.',faq3:'Can I accept payments?',faq3a:'This interface should not expose live payment flows until a payment provider, checkout session and verified webhooks are configured on the backend.',faq4:'Are favorites and drafts synced across devices?',faq4a:'In this version they are stored only on this device. Cloud sync requires accounts, backend storage and access controls.',faq5:'How can I request data deletion?',faq5a:'You can clear local data in account settings. Server-side deletion requires a connected and verifiable account deletion workflow.',helpTechnical:'Technical support',noCloud:'Not cloud-synced',save:'Save',close:'Close'}
};
let lang='ar',theme='dark',all=[],loaded=false,serviceOptions=null;
function getStore(key,fallback){try{const raw=localStorage.getItem(key);return raw===null?fallback:JSON.parse(raw)}catch{return fallback}}
function setStore(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch(e){toast(lang==='ar'?'تعذر الحفظ على هذا الجهاز.':'Could not save to this device.');return false}}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function t(k){return (L[lang]&&L[lang][k])||L.ar[k]||k}
function txt(ar,en){return lang==='en'?(en||ar):(ar||en)}
function optionLabel(c){const fields=[c?.ar,c?.en,c?.value].filter(v=>v!==undefined&&v!==null&&String(v)!=='').map(String),hasArabic=v=>/[\u0600-\u06FF]/.test(v);if(lang==='ar')return fields.find(hasArabic)||fields[0]||'';const english=fields.find(v=>!hasArabic(v));if(english)return english;const dictionary=window.OWMOptionEnglishV6||{};return fields.map(v=>dictionary[v]).find(Boolean)||fields[0]||'';}
function toast(msg){const el=$('toast');if(!el)return;el.textContent=msg;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2700)}
function setLang(value,save=true){lang=value==='en'?'en':'ar';document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';if(save){try{localStorage.setItem(STORE.lang,lang)}catch{}}const select=$('languageSelect');if(select)select.value=lang;applyStaticTranslations();window.dispatchEvent(new CustomEvent('owm:locale',{detail:{lang}}))}
function applyStaticTranslations(){document.querySelectorAll('[data-ar][data-en]').forEach(el=>{const value=txt(el.getAttribute('data-ar'),el.getAttribute('data-en'));if(!el.matches('input,textarea,select,option'))el.textContent=value;});document.querySelectorAll('option[data-ar][data-en]').forEach(el=>el.textContent=txt(el.dataset.ar,el.dataset.en));document.querySelectorAll('[data-ph-ar][data-ph-en]').forEach(el=>el.placeholder=txt(el.dataset.phAr,el.dataset.phEn));const page=body.dataset.page;const titles={home:['One World Matrix — الرئيسية','One World Matrix — Home'],services:['One World Matrix — كل الخدمات','One World Matrix — Services'],service:['One World Matrix — تفاصيل الخدمة','One World Matrix — Service details'],ai:['One World Matrix — One World AI','One World Matrix — Service finder'],workspace:['One World Matrix — مساحتي','One World Matrix — Workspace'],money:['One World Matrix — المال والمدفوعات','One World Matrix — Money & payments'],account:['One World Matrix — الحساب والأمان','One World Matrix — Account & security'],provider:['One World Matrix — الأعمال والمزودون','One World Matrix — Business & providers'],support:['One World Matrix — المساعدة والثقة','One World Matrix — Help & trust']};if(titles[page])document.title=txt(...titles[page]);const themeBtn=$('themeToggle');if(themeBtn)themeBtn.title=lang==='ar'?'تبديل المظهر':'Toggle appearance';const menu=$('menuBtn');if(menu)menu.setAttribute('aria-label',lang==='ar'?'فتح القائمة':'Open navigation');}
function setTheme(value,save=true){let next=value;if(value==='system'){next=window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}next=next==='light'?'light':'dark';theme=next;document.documentElement.dataset.theme=next;if(save){try{localStorage.setItem(STORE.theme,value)}catch{}}const p=$('prefTheme');if(p)p.value=value;const b=$('themeToggle');if(b)b.textContent=next==='dark'?'☼':'◐';}
function getFavs(){return getStore(STORE.favorites,[])}function isFav(id){return getFavs().includes(id)}
function toggleFavorite(id){let f=getFavs();if(f.includes(id))f=f.filter(x=>x!==id);else f.push(id);setStore(STORE.favorites,f);toast(f.includes(id)?t('favoriteSaved'):t('favRemoved'));renderPage();return f.includes(id)}
function recordRecent(id){let a=getStore(STORE.recent,[]).filter(x=>x.id!==id);a.unshift({id,at:new Date().toISOString()});setStore(STORE.recent,a.slice(0,24))}
function getDrafts(){return getStore(STORE.drafts,[])}
function saveDownload(name,data){try{const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);toast(t('exportDone'));return true}catch(e){toast('Export failed');return false}}
async function api(path,timeout=5000){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);try{const r=await fetch(path,{cache:'no-store',credentials:'same-origin',signal:controller.signal,headers:{'Accept':'application/json'}});let data=null;try{data=await r.json()}catch{}return {ok:r.ok,status:r.status,data}}catch(e){return {ok:false,status:0,data:null,error:e.name==='AbortError'?'timeout':'network'}}finally{clearTimeout(timer)}}
function domainBy(id){return DOMAIN.find(d=>d.id===id)||{id:'global',ar:'الخدمات العالمية',en:'Global services',icon:'🌐',color:'#48ddcb',hintAr:'أدوات عالمية',hintEn:'Global tools'}}
const SEARCH_TERMS={travel:'سفر رحلات تذاكر طيران فنادق إقامة نقل سفرية trip flight travel mobility hotel accommodation',living:'سكن منزل عقار شقة إيجار صيانة منزلية housing home apartment rent property',work:'عمل وظائف وظيفة توظيف مهنة سيرة ذاتية أعمال شركة business job jobs career employment hiring',education:'تعليم دراسة جامعة مدرسة دورة تدريب تعلم شهادة منحة education study school course training learning',health:'صحة طبيب أطباء مستشفى عيادة دواء رعاية صحية health doctor doctors hospital clinic medicine care',safety:'أمان أمن حماية طوارئ شرطة إسعاف سلامة قانون safety security protection emergency police legal',food:'غذاء طعام مطعم مطاعم بقالة تسوق طلب توصيل grocery food restaurant shopping delivery',daily:'خدمات يومية تنظيف إصلاح سباك كهربائي صيانة خدمة منزلية repair cleaning home service',technology:'تقنية تكنولوجيا برمجة تطبيقات إنترنت هاتف كمبيوتر ذكاء اصطناعي technology software app internet computer AI',community:'أسرة عائلة مجتمع أطفال مسنين مجتمع محلي family community children senior',entertainment:'ترفيه ثقافة موسيقى أفلام ألعاب فعاليات entertainment culture music movies games events',environment:'بيئة مناخ استدامة طاقة مياه نفايات environment climate sustainability energy water waste',global:'عالمي دولي دولة لغة ترجمة عملة وثائق حكومية سفارة global international country language translation currency government'};
const SERVICE_ALIASES=[[/job|career|employment|recruit|resume|cv/i,'وظائف عمل وظيفة توظيف سيرة ذاتية مهنة فرص عمل career jobs hiring'],[/hotel|accommodation|lodging|hostel|resort/i,'فندق فنادق إقامة سكن نزل hotel hotels accommodation stay'],[/doctor|clinic|hospital|health|medical|pharmacy|medicine/i,'طبيب أطباء دكتور عيادة مستشفى صحة صيدلية دواء doctor health clinic'],[/flight|airline|travel|tour|trip|visa|passport/i,'سفر رحلات طيران تذاكر تأشيرة جواز سفر travel flights trip'],[/restaurant|food|grocery|meal|catering/i,'مطعم مطاعم طعام غذاء بقالة وجبات توصيل food restaurant'],[/car|vehicle|transport|taxi|mobility|driver/i,'سيارة سيارات نقل مواصلات تاكسي سائق vehicle car transport'],[/home|housing|real-estate|property|rent|apartment/i,'منزل سكن عقارات عقار إيجار شقة housing property rent'],[/course|education|school|university|learning|scholarship/i,'تعليم دراسة مدرسة جامعة دورة تدريب منحة education learning'],[/bank|payment|currency|exchange|finance|money|wallet/i,'بنك مال مدفوعات عملة صرف تحويل مالي finance money currency'],[/software|technology|app|internet|cloud|cyber|digital/i,'تقنية تكنولوجيا برمجة تطبيق إنترنت حاسوب أمن رقمي technology software'],[/law|legal|lawyer|attorney/i,'قانون محامي مساعدة قانونية قضايا legal lawyer'],[/support|complaint|help|customer/i,'دعم مساعدة شكوى بلاغ خدمة عملاء support help complaint']];
function serviceSearchText(s){const base=[s.id,s.name,s.description,s.category,s.domain,s.domainName?.ar,s.domainName?.en,domainBy(s.domain).ar,domainBy(s.domain).en,SEARCH_TERMS[s.domain]||''].filter(Boolean).join(' ');const alias=SERVICE_ALIASES.filter(([re])=>re.test(String(s.id)+' '+String(s.name)+' '+String(s.category))).map(x=>x[1]).join(' ');return (base+' '+alias).toLocaleLowerCase()}
function countOpts(id){const p=window.OneWorldServiceOptionCatalog2026?.profiles?.[id];if(Array.isArray(p))return {groups:p.length,choices:p.reduce((n,g)=>n+(g.choices?.length||0),0)};const s=all.find(x=>x.id===id);return {groups:Number(s?.optionGroups)||0,choices:Number(s?.choiceCount)||0}}
function domainLabel(s){return s.domainName?.[lang]||domainBy(s.domain)[lang]||s.domain}
function statIsLive(s){return s.capabilityState==='LIVE'&&s.operational===true&&s.providerReady===true}





function syncSelectedOptionPhoto(){
  if(!currentService) return;
  const img = document.querySelector('.service-hero-media img, .service-detail-media img, .service-thumb img, #serviceRoot img');
  if(img){
    const nextSrc = resolveServicePhoto(currentService, currentSelections);
    if(img.getAttribute('src') !== nextSrc) img.setAttribute('src', nextSrc);
  }
}



function owmPickByPool(seedStr, pool){
  if(!pool || !pool.length) return 'default.jpg';
  let h = 0;
  for(let i=0;i<seedStr.length;i++) h = (h * 31 + seedStr.charCodeAt(i)) >>> 0;
  return pool[h % pool.length];
}


function owmSafePhotoId(id){
  return String(id || 'default').replace(/[^a-zA-Z0-9_-]+/g, '-');
}
function resolveServicePhoto(service, selections){
  const selText = selections && typeof selections === 'object'
    ? Object.values(selections).flat().join(' ').toLowerCase()
    : '';
  const dom = String(service?.domain || service?.category || '').toLowerCase();

  // إذا اختار المستخدم خياراً يطابق فئة بصرية محددة بوضوح داخل صفحة الخدمة
  if(selText){
    if(/flight|airline|طيران|رحلات/.test(selText)) return 'img/services/flights.jpg?v=20261125-620';
    if(/hotel|resort|stay|فندق|فنادق|إقامة/.test(selText)) return 'img/services/hotels.jpg?v=20261125-620';
    if(/wind|رياح/.test(selText)) return 'img/services/wind.jpg?v=20261125-620';
    if(/solar|شمس/.test(selText)) return 'img/services/environment.jpg?v=20261125-620';
    if(/pharmac|medicin|صيدل|أدوية/.test(selText)) return 'img/services/pharmacy.jpg?v=20261125-620';
    if(/dental|أسنان/.test(selText)) return 'img/services/dental.jpg?v=20261125-620';
    if(/fashion|أزياء|ملابس/.test(selText)) return 'img/services/fashion.jpg?v=20261125-620';
    if(/electron|إلكترونيات|أجهزة/.test(selText)) return 'img/services/electronics.jpg?v=20261125-620';
    if(/wallet|currenc|exchange|محفظ|عملات|تحويل/.test(selText)) return 'img/services/wallet.jpg?v=20261125-620';
  }

  if(service && service.id){
    return 'img/services/' + owmSafePhotoId(service.id) + '.jpg?v=20261125-620';
  }
  return 'img/services/' + (dom ? owmSafePhotoId(dom) : 'default') + '.jpg?v=20261125-620';
}

function serviceCard(s,context=''){const d=domainBy(s.domain),co=countOpts(s.id),f=isFav(s.id);const src=resolveServicePhoto(s, currentSelections);return `<article class="service-card"><button class="favorite-btn ${f?'is-favorite':''}" type="button" data-fav="${esc(s.id)}" aria-label="${f?esc(t('unfavorite')):esc(t('favorite'))}" title="${f?esc(t('unfavorite')):esc(t('favorite'))}">${f?'♥':'♡'}</button><a class="service-card-link" href="service.html?id=${encodeURIComponent(s.id)}" data-open-service="${esc(s.id)}"><div class="service-thumb"><img src="${esc(src)}" alt="${esc(s.name||s.id)}" loading="lazy" decoding="async" data-fallback-icon="${esc(s.icon||d.icon)}"></div><div class="service-body"><div class="service-meta"><span class="service-domain-tag">${esc(d[lang]||d.ar)}</span><span class="service-status">${esc(statIsLive(s)?t('live'):t('catalogStatus'))}</span></div><h3>${esc(s.name||s.id)}</h3><p>${esc(s.description||d[lang])}</p><div class="service-quick-stats"><span>▤ ${co.groups} ${esc(t('groups'))}</span><span>◈ ${co.choices} ${esc(t('choices'))}</span></div></div></a></article>`}
function renderDomains(target){const el=$(target);if(!el)return;el.innerHTML=DOMAIN.map(d=>{const n=all.filter(s=>s.domain===d.id).length;return `<a class="domain-card" href="services.html?domain=${encodeURIComponent(d.id)}" style="--domain-color:${d.color};--domain-bg:${d.color}19;--domain-glow:${d.color}22"><span class="domain-icon">${d.icon}</span><div><h3>${esc(d[lang])}</h3><p>${esc(lang==='ar'?d.hintAr:d.hintEn)}</p><small class="domain-count">${n} ${esc(t('servicesPlural'))} ↗</small></div></a>`}).join('')}
function renderHome(){if(!all.length)return;renderDomains('homeDomains');const featured=$('homeFeatured');if(featured){const featuredIds=['work-jobs','travel-flights','travel-hotels','food-food-restaurants','health-doctors','education-education-scholarships','living-real-estate','technology-technology'];const featuredById=featuredIds.map(id=>all.find(s=>s.id===id)).filter(Boolean);const picks=featuredById.concat(all.filter(s=>!featuredIds.includes(s.id)&&!String(s.id).startsWith('exp-'))).slice(0,8);featured.innerHTML=picks.map(s=>serviceCard(s,'home')).join('')};const n=$('heroServiceCount');if(n)n.textContent=all.length;bindFavorites()}
let catalogDomain='all',catalogSearch='',catalogSort='catalog';
function optionCountsFromIndex(s){return Number(s.choiceCount??countOpts(s.id).choices)}
function renderCatalog(){const host=$('serviceCatalog');if(!host)return;const query=catalogSearch.trim().toLocaleLowerCase(),terms=query.split(/\s+/).filter(x=>x.length>1);let list=all.filter(s=>(catalogDomain==='all'||s.domain===catalogDomain)&&(!query||terms.some(term=>serviceSearchText(s).includes(term))));if(catalogSort==='name')list.sort((a,b)=>String(a.name).localeCompare(String(b.name),lang));if(catalogSort==='options')list.sort((a,b)=>optionCountsFromIndex(b)-optionCountsFromIndex(a));const count=$('catalogCount');if(count)count.textContent=list.length;const meta=$('catalogMeta');if(meta)meta.textContent=lang==='ar'?`${list.length} خدمة مطابقة من أصل ${all.length}`:`${list.length} matching services of ${all.length}`;if(!list.length){host.innerHTML=`<div class="empty-state"><span>⌕</span><b>${esc(t('noResults'))}</b></div>`;return}const map={};list.forEach(s=>(map[s.domain]??=[]).push(s));const domains=DOMAIN.filter(d=>map[d.id]);host.innerHTML=domains.map(d=>`<section class="catalog-domain"><header class="catalog-domain-head"><h2>${d.icon} ${esc(d[lang])}</h2><span>${map[d.id].length} ${esc(t('servicesPlural'))}</span></header><div class="catalog-grid">${map[d.id].map(s=>serviceCard(s,'catalog')).join('')}</div></section>`).join('');bindFavorites();}
function renderDomainChips(){const el=$('domainChips');if(!el)return;el.innerHTML=`<button class="domain-chip ${catalogDomain==='all'?'active':''}" data-domain="all">🌏 ${esc(t('allDomains'))}</button>`+DOMAIN.map(d=>`<button class="domain-chip ${catalogDomain===d.id?'active':''}" data-domain="${d.id}">${d.icon} ${esc(d[lang])}</button>`).join('');el.querySelectorAll('[data-domain]').forEach(b=>b.addEventListener('click',()=>{catalogDomain=b.dataset.domain;renderDomainChips();renderCatalog()}))}
function bindImageFallbacks(){document.querySelectorAll('img').forEach(img=>{if(img.dataset.realBound)return;img.dataset.realBound='1';const fix=()=>{if(!img.isConnected)return;if(img.dataset.triedLocal)return;img.dataset.triedLocal='1';img.src='img/services/default.jpg';img.style.objectFit='cover';img.style.width='100%';img.style.height='100%';};img.addEventListener('error',fix);if(img.complete&&img.naturalWidth===0)fix()})}
function bindFavorites(){document.querySelectorAll('[data-fav]').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();toggleFavorite(b.dataset.fav)});bindImageFallbacks()}
let currentService=null,currentSelections={};
async function ensureOptions(){if(window.OneWorldServiceOptionCatalog2026){window.OWMV7ApplyOptionOverrides?.();return true}return new Promise(resolve=>{const s=document.createElement('script');s.src='js/service-options-2026.js?v=20261123.3';s.onload=()=>{const ok=!!window.OneWorldServiceOptionCatalog2026;if(ok){try{window.OWMV7ApplyOptionOverrides?.()}catch(e){console.error('OWM V7 option overlay failed',e)}}resolve(ok)};s.onerror=()=>resolve(false);document.head.appendChild(s)})}
function renderService(){const root=$('serviceRoot');if(!root||!currentService)return;const s=currentService,d=domainBy(s.domain),profile=window.OneWorldServiceOptionCatalog2026?.profiles?.[s.id]||[],selectedCount=Object.values(currentSelections).reduce((n,a)=>n+(Array.isArray(a)?a.length:a?1:0),0);const status=statIsLive(s)?t('live'):t('catalogStatus');const visual=resolveServicePhoto(s, currentSelections);root.innerHTML=`<section class="service-detail-hero"><div class="detail-visual"><img src="${esc(visual)}" alt="${esc(s.name)}" data-fallback-icon="${esc(s.icon||d.icon)}"></div><div class="detail-copy"><div class="crumbs"><a href="index.html">${esc(t('home'))}</a> / <a href="services.html?domain=${encodeURIComponent(s.domain)}">${esc(d[lang])}</a> / ${esc(s.name)}</div><div class="service-badges"><span class="service-status">${esc(status)}</span><span class="status-pill">${esc(d[lang])}</span></div><h1>${esc(s.name||s.id)}</h1><p>${esc(s.description||d[lang])}</p><div class="detail-stats"><div><b>${profile.length}</b>${esc(t('groups'))}</div><div><b>${profile.reduce((n,g)=>n+(g.choices?.length||0),0)}</b>${esc(t('choices'))}</div><div><b>${s.global?'Global scope':'—'}</b>${esc(lang==='ar'?'النطاق':'Scope')}</div></div><div class="detail-actions"><a class="btn btn-primary" id="configureService" href="#serviceOptions">◈ ${esc(t('configure'))} ↓</a><button class="btn btn-secondary" id="copyServiceLink">↗ ${esc(t('copyLink'))}</button><button class="btn btn-secondary" id="serviceFavorite">${isFav(s.id)?'♥':'♡'} ${esc(isFav(s.id)?t('unfavorite'):t('favorite'))}</button></div><div class="operational-note">◇ ${esc(t('operationalNote'))}</div></div></section>
<section class="options-section" id="serviceOptions"><div class="options-heading"><div><div class="eyebrow">SERVICE CONFIGURATION</div><h2>${esc(lang==='ar'?'خيارات الخدمة':'Service options')}</h2><p>${esc(t('choose'))}</p></div><div class="option-tools"><input class="option-search" id="optionSearch" type="search" placeholder="${esc(lang==='ar'?'ابحث في الخيارات…':'Search options…')}"><span class="status-pill">${profile.length} ${esc(t('groups'))}</span></div></div><div class="selected-panel"><b>${esc(t('selected'))}: <span id="selectedCount">${selectedCount}</span></b><span id="selectedSummary">${esc(lang==='ar'?'اختر الخيارات لتجهيز المسودة.':'Select options to prepare a draft.')}</span></div><div id="optionGroups" class="option-groups"></div><div class="service-action-bar"><span id="selectionHelp">${esc(lang==='ar'?'اختياراتك لا تُرسل إلى مزود أو نظام حجز.':'Selections are not sent to a provider or booking system.')}</span><button class="btn btn-primary" id="saveServiceDraftBottom">▣ ${esc(t('saveDraft'))}</button></div></section>`;renderOptionGroups('');bindImageFallbacks();$('optionSearch').addEventListener('input',e=>renderOptionGroups(e.target.value));$('saveServiceDraftBottom').onclick=saveCurrentDraft;$('copyServiceLink').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);toast(t('copied'))}catch{toast(t('copyFailed'))}};$('serviceFavorite').onclick=()=>toggleFavorite(s.id);updateSelectionSummary();}
function renderOptionGroups(query){const target=$('optionGroups');if(!target||!currentService)return;const profile=window.OneWorldServiceOptionCatalog2026?.profiles?.[currentService.id]||[],q=(query||'').trim().toLocaleLowerCase();let html='';profile.forEach((g,gi)=>{const choices=(g.choices||[]).filter(c=>!q||[c.value,c.ar,c.en,optionLabel(c),g.label?.ar,g.label?.en,g.key].filter(Boolean).join(' ').toLocaleLowerCase().includes(q));if(!choices.length)return;const selected=Array.isArray(currentSelections[g.key])?currentSelections[g.key]:currentSelections[g.key]?[currentSelections[g.key]]:[];html+=`<article class="option-group"><header class="option-group-head"><div><h3>${esc(g.label?.[lang]||g.label?.ar||g.key||t('groups'))}</h3><small>${esc(g.multiple?t('multiple'):t('single'))} · ${choices.length}</small></div><span class="group-type">${String(gi+1).padStart(2,'0')} / ${profile.length}</span></header><div class="choices">${choices.map((c,ci)=>{const raw=String(c.value??c.en??c.ar??''),label=optionLabel(c);return `<button class="choice-chip ${selected.includes(raw)?'selected':''}" type="button" data-gkey="${esc(g.key)}" data-multiple="${g.multiple?'1':'0'}" data-value="${esc(raw)}" aria-pressed="${selected.includes(raw)?'true':'false'}">${esc(label)}</button>`}).join('')}</div></article>`});target.innerHTML=html||`<div class="empty-state">${esc(t('noOptions'))}</div>`;target.querySelectorAll('.choice-chip').forEach(b=>b.onclick=()=>{const key=b.dataset.gkey,val=b.dataset.value,multi=b.dataset.multiple==='1';let arr=Array.isArray(currentSelections[key])?[...currentSelections[key]]:currentSelections[key]?[currentSelections[key]]:[];if(arr.includes(val))arr=arr.filter(x=>x!==val);else if(multi)arr.push(val);else arr=[val];if(arr.length)currentSelections[key]=arr;else delete currentSelections[key];renderOptionGroups($('optionSearch')?.value||'');updateSelectionSummary();syncSelectedOptionPhoto();})}
function updateSelectionSummary(){const n=Object.values(currentSelections).reduce((x,a)=>x+(Array.isArray(a)?a.length:a?1:0),0);const count=$('selectedCount');if(count)count.textContent=n;const summary=$('selectedSummary');if(summary){const items=[];const profile=window.OneWorldServiceOptionCatalog2026?.profiles?.[currentService?.id]||[];profile.forEach(g=>{const vals=currentSelections[g.key];if(vals){const labels=[].concat(vals).map(v=>{const choice=(g.choices||[]).find(c=>String(c.value??c.en??c.ar??'')===String(v));return choice?optionLabel(choice):String(v)});items.push(`${g.label?.[lang]||g.key}: ${labels.join(lang==='ar'?'، ':', ')}`)}});summary.textContent=items.length?items.join(' · ').slice(0,520):(lang==='ar'?'لم تختر خيارات بعد.':'No options selected yet.')}}
function saveCurrentDraft(){if(!currentService)return;const drafts=getDrafts(),one={id:'draft-'+Date.now(),serviceId:currentService.id,serviceName:currentService.name,domain:currentService.domain,choices:currentSelections,createdAt:new Date().toISOString(),url:`service.html?id=${encodeURIComponent(currentService.id)}`};drafts.unshift(one);setStore(STORE.drafts,drafts.slice(0,100));toast(t('draftSaved'))}
function renderFavoritesTo(targetId,ids){const el=$(targetId);if(!el)return;const list=ids.map(id=>all.find(s=>s.id===id)).filter(Boolean);el.innerHTML=list.length?list.slice(0,30).map(s=>serviceCard(s)).join(''):`<div class="empty-state"><span>${targetId==='favoriteServices'?'♡':'◷'}</span><b>${esc(targetId==='favoriteServices'?t('emptyFav'):t('emptyRecent'))}</b><p>${esc(targetId==='favoriteServices'?t('emptyFav'):t('emptyRecent'))}</p><a class="btn btn-secondary" href="services.html">${esc(lang==='ar'?'استكشاف الخدمات':'Explore services')}</a></div>`;}
function renderWorkspace(){const favs=getFavs(),drafts=getDrafts(),recent=getStore(STORE.recent,[]);$('favoriteCount').textContent=favs.length;$('draftCount').textContent=drafts.length;$('recentCount').textContent=recent.length;renderFavoritesTo('favoriteServices',favs);renderFavoritesTo('recentServices',recent.map(x=>x.id));const el=$('savedDrafts');if(!drafts.length){el.innerHTML=`<div class="empty-state"><span>▤</span><b>${esc(t('emptyDraft'))}</b><p>${esc(lang==='ar'?'المسودات لا تُرسل إلى الخادم؛ يمكنك مراجعتها أو حذفها لاحقًا.':'Drafts are not sent to the backend; you can review or remove them later.')}</p></div>`}else{el.innerHTML=drafts.map(d=>{const profile=window.OneWorldServiceOptionCatalog2026?.profiles?.[d.serviceId]||[];const choices=Object.entries(d.choices||{}).flatMap(([k,v])=>{const group=profile.find(g=>g.key===k);return [].concat(v).map(x=>{const ch=(group?.choices||[]).find(c=>String(c.value??c.en??c.ar??'')===String(x));const groupLabel=group?.label?.[lang]||k;return `${groupLabel}: ${ch?optionLabel(ch):x}`})});return `<article class="draft-card"><span class="draft-icon">▤</span><div class="draft-main"><h3>${esc(d.serviceName||d.serviceId||t('draft'))}</h3><p>${esc(choices.length?choices.join(' · '):(lang==='ar'?'لم تُحدد خيارات':'No options selected'))}</p><p>${esc(t('savedOn'))}: ${esc(new Date(d.createdAt||Date.now()).toLocaleString(lang==='ar'?'ar':'en'))}</p></div><div class="draft-actions"><a class="btn btn-secondary btn-small" href="${esc(d.url||`service.html?id=${encodeURIComponent(d.serviceId)}`)}">${esc(t('open'))}</a><button class="btn btn-secondary btn-small" data-export-draft="${esc(d.id)}">${esc(t('export'))}</button><button class="btn btn-danger btn-small" data-delete-draft="${esc(d.id)}">${esc(t('remove'))}</button></div></article>`}).join('')};el.querySelectorAll('[data-delete-draft]').forEach(b=>b.onclick=()=>{setStore(STORE.drafts,getDrafts().filter(x=>x.id!==b.dataset.deleteDraft));renderWorkspace();toast(t('draftDeleted'))});el.querySelectorAll('[data-export-draft]').forEach(b=>{b.onclick=()=>{const d=getDrafts().find(x=>x.id===b.dataset.exportDraft);if(d)saveDownload(`owm-request-${d.serviceId}.json`,d)}});$('exportWorkspace').onclick=()=>saveDownload('one-world-matrix-workspace.json',{exportedAt:new Date().toISOString(),favorites:favs,drafts,recent,source:'local-device'});$('clearWorkspace').onclick=()=>{if(confirm(t('confirmClear'))){[STORE.favorites,STORE.recent,STORE.drafts].forEach(k=>localStorage.removeItem(k));renderWorkspace();toast(t('workspaceCleared'))}};bindFavorites()}
function renderAI(){const form=$('aiFinder');if(!form||!all.length)return;const sel=$('aiDomain'),previous=sel.value||'all';sel.innerHTML=`<option value="all">${esc(t('allDomains'))}</option>`+DOMAIN.map(d=>`<option value="${d.id}">${esc(d[lang])}</option>`).join('');sel.value=previous;const run=()=>{const q=$('aiNeed').value.trim().toLocaleLowerCase(),domain=sel.value;if(!q){toast(t('finderNoQuery'));return}const terms=q.split(/\s+/).filter(x=>x.length>1);let matches=all.filter(s=>(domain==='all'||s.domain===domain));const score=s=>{const hay=serviceSearchText(s);return terms.reduce((n,term)=>n+(hay.includes(term)?1:0),0)};matches=matches.map(s=>({s,score:score(s)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||Number(b.s.choiceCount||0)-Number(a.s.choiceCount||0)).slice(0,12).map(x=>x.s);const out=$('aiResults');out.innerHTML=`<div class="result-heading"><div><span class="eyebrow">${esc(t('localSearch'))}</span><h3>${esc(t('finderMatches'))}</h3><p>${esc(t('aboutCatalog'))}</p></div><span class="status-pill">${matches.length}</span></div>`+(matches.length?`<div class="service-grid">${matches.map(s=>serviceCard(s)).join('')}</div>`:`<div class="empty-state"><span>⌕</span><b>${esc(t('noResults'))}</b><a class="btn btn-secondary" href="services.html">${esc(lang==='ar'?'افتح دليل الخدمات':'Open service directory')}</a></div>`);bindFavorites()};form.onsubmit=e=>{e.preventDefault();run()};const p=new URLSearchParams(location.search);if(p.get('q')){$('aiNeed').value=p.get('q');run()}}
const FAQ=[['faq1','faq1a'],['faq2','faq2a'],['faq3','faq3a'],['faq4','faq4a'],['faq5','faq5a']];function renderHelp(){const el=$('helpArticles');if(!el)return;const q=($('helpSearch')?.value||'').trim().toLocaleLowerCase();const data=FAQ.map(([qk,ak])=>({q: t(qk),a:t(ak)})).filter(x=>!q||(x.q+' '+x.a).toLocaleLowerCase().includes(q));el.innerHTML=data.length?data.map((x,i)=>`<article class="help-item"><button class="help-question" type="button"><span>${esc(x.q)}</span><span>+</span></button><div class="help-answer">${esc(x.a)}</div></article>`).join(''):`<div class="empty-state">${esc(t('noHelp'))}</div>`;el.querySelectorAll('.help-question').forEach(b=>b.onclick=()=>{const parent=b.closest('.help-item');parent.classList.toggle('open');b.lastElementChild.textContent=parent.classList.contains('open')?'−':'+'})}
function renderProvider(){const form=$('providerForm');if(!form)return;const domain=$('providerDomain');domain.innerHTML=DOMAIN.map(d=>`<option value="${d.id}">${esc(d[lang])}</option>`).join('');const draft=getStore(STORE.provider,{});if(draft.name){$('providerName').value=draft.name;$('providerType').value=draft.type||'individual';$('providerCountry').value=draft.country||'';$('providerDomain').value=draft.domain||'global';$('providerDescription').value=draft.description||'';$('providerWebsite').value=draft.website||'';$('providerEmail').value=draft.email||''}const collect=()=>({name:$('providerName').value.trim(),type:$('providerType').value,country:$('providerCountry').value.trim(),domain:$('providerDomain').value,description:$('providerDescription').value.trim(),website:$('providerWebsite').value.trim(),email:$('providerEmail').value.trim(),updatedAt:new Date().toISOString(),state:'LOCAL_DRAFT_NOT_SUBMITTED'});form.onsubmit=e=>{e.preventDefault();setStore(STORE.provider,collect());$('providerFeedback').textContent=t('providerSaved');toast(t('providerSaved'))};$('exportProvider').onclick=()=>saveDownload('one-world-provider-profile-draft.json',collect())}
function renderSupport(){renderHelp();const q=$('helpSearch');if(q)q.oninput=renderHelp;const existing=getStore(STORE.support,{});if(existing.title){$('supportTopic').value=existing.topic||'technical';$('supportTitle').value=existing.title||'';$('supportDetails').value=existing.details||'';$('supportContact').value=existing.contact||''}const collect=()=>({topic:$('supportTopic').value,title:$('supportTitle').value.trim(),details:$('supportDetails').value.trim(),contact:$('supportContact').value.trim(),createdAt:new Date().toISOString(),state:'LOCAL_DRAFT_NOT_SUBMITTED'});$('supportForm').onsubmit=e=>{e.preventDefault();setStore(STORE.support,collect());$('supportFeedback').textContent=t('supportSaved')+' '+t('draftLocal');toast(t('supportSaved'))};$('exportSupport').onclick=()=>saveDownload('one-world-support-request-draft.json',collect())}
function renderMoney(){const form=$('currencyForm');if(form){form.onsubmit=e=>{e.preventDefault();const amount=Number($('currencyAmount').value),rate=Number($('currencyRate').value),from=$('currencyFrom').value,to=$('currencyTo').value,out=$('currencyResult');if(!(amount>=0)||!(rate>0)){toast(t('rateNeeded'));return}out.innerHTML=`<span>${esc(t('calculated'))}</span><b>${(amount*rate).toLocaleString(lang==='ar'?'ar':'en',{maximumFractionDigits:6})} ${esc(to)}</b><small>${esc(amount.toLocaleString(lang==='ar'?'ar':'en'))} ${esc(from)} × ${esc(rate)} · ${esc(lang==='ar'?'سعر يدوي':'Manual rate')}</small>`};$('currencyFrom').onchange=()=>{if($('currencyFrom').value===$('currencyTo').value)$('currencyRate').value='1'};$('currencyTo').onchange=()=>{if($('currencyFrom').value===$('currencyTo').value)$('currencyRate').value='1'};}
 const out=$('moneyRuntimeStatus');if(out){out.innerHTML=`<div class="status-row"><span class="status-dot pending"></span><div><b>${esc(t('health'))}</b><small>${esc(t('checking'))}</small></div></div>`;api('/api/health').then(r=>{out.innerHTML=`<div class="status-row"><span class="status-dot ${r.ok?'ok':'fail'}"></span><div><b>${esc(t('health'))}</b><small>${esc(r.ok?`${t('connected')} · HTTP ${r.status}`:`${t('statusFail')} ${r.status||''}`)}</small></div></div><div class="status-row"><span class="status-dot pending"></span><div><b>${esc(lang==='ar'?'معالجة المدفوعات':'Payment processing')}</b><small>${esc(lang==='ar'?'غير متحقق من التفعيل عبر هذه الواجهة':'Activation is not verified through this interface')}</small></div></div>`})}}
async function renderAccount(){if(!$('accountStatuses'))return;const langSel=$('prefLanguage'),themeSel=$('prefTheme'),countrySel=$('prefCountry'),motion=$('prefMotion'),prefs=getStore(STORE.prefs,{});langSel.value=lang;themeSel.value=(localStorage.getItem(STORE.theme)||'dark');if(prefs.country)countrySel.value=prefs.country;motion.checked=!!prefs.reduceMotion;const countries=window.OneWorldServiceOptionCatalog2026?.countries||[];if(countrySel.options.length<=1)countries.forEach(c=>{const o=document.createElement('option');o.value=c[0];o.textContent=`${c[2]||c[1]} (${c[0]})`;countrySel.appendChild(o)});const result=await Promise.all([api('/api/health'),api('/api/platform-live'),api('/api/business-plans'),api('/api/me')]);const [health,platform,plans,me]=result;const statusRows=[{name:t('health'),r:health},{name:t('platform'),r:platform},{name:t('plans'),r:plans},{name:t('sessionKnown'),r:me,session:true}];$('accountStatuses').innerHTML=statusRows.map(x=>{let ok=x.r.ok,text=x.r.status===401&&x.session?t('guest'):x.r.status===403&&x.session?(lang==='ar'?'الوصول مرفوض':'Access denied'):ok?`${t('connected')} · HTTP ${x.r.status}`:x.r.status===404?t('statusFail'):x.r.status?`HTTP ${x.r.status}`:t('notConnected');return `<div class="status-row"><span class="status-dot ${ok?'ok':(x.session&&x.r.status===401?'pending':'fail')}"></span><div><b>${esc(x.name)}</b><small>${esc(text)}</small></div></div>`}).join('');const badge=$('accountSessionBadge');if(badge){badge.textContent=me.status===401?t('guest'):me.ok?(lang==='ar'?'جلسة موجودة':'Signed-in session detected'):t('notConnected');badge.className='status-pill '+(me.status===401?'':'warning-pill')}
 const form=$('preferencesForm');form.onsubmit=e=>{e.preventDefault();const val={country:countrySel.value,reduceMotion:motion.checked,updatedAt:new Date().toISOString()};setStore(STORE.prefs,val);setLang(langSel.value);setTheme(themeSel.value);document.documentElement.classList.toggle('reduce-motion',motion.checked);toast(t('preferencesSaved'));$('preferencesFeedback').textContent=t('preferencesSaved')};$('refreshSecurity').onclick=()=>renderAccount();$('exportLocalData').onclick=()=>saveDownload('one-world-matrix-local-data.json',{exportedAt:new Date().toISOString(),preferences:getStore(STORE.prefs,{}),language:lang,theme: (localStorage.getItem(STORE.theme)||'dark'),favorites:getFavs(),recent:getStore(STORE.recent,[]),requestDrafts:getDrafts(),providerDraft:getStore(STORE.provider,{}),supportDraft:getStore(STORE.support,{})});$('clearLocalData').onclick=()=>{if(confirm(t('confirmDelete'))){[STORE.prefs,STORE.lang,STORE.theme,STORE.favorites,STORE.recent,STORE.drafts,STORE.provider,STORE.support].forEach(k=>localStorage.removeItem(k));toast(t('dataCleared'));location.reload()}}}
function renderPage(){switch(body.dataset.page){case'home':renderHome();break;case'services':renderDomainChips();renderCatalog();break;case'service':if(currentService)renderService();break;case'ai':renderAI();break;case'workspace':renderWorkspace();break;case'money':renderMoney();break;case'account':renderAccount();break;case'provider':renderProvider();break;case'support':renderSupport();break;}}
async function loadServices(){try{const r=await fetch('data/service-catalog-2026.json',{cache:'no-store'});if(!r.ok)throw new Error(`HTTP ${r.status}`);const d=await r.json();all=Array.isArray(d.services)?d.services:[];if(all.length<600)throw new Error('Catalog count below expected threshold');loaded=true;return true}catch(e){console.error('OWM catalog load failed',e);const m=$('pageMain');if(m)m.insertAdjacentHTML('afterbegin',`<div class="error-panel"><h2>${esc(t('loadFail'))}</h2><p>${esc(String(e.message||e))}</p></div>`);return false}}
function initGlobalSearch(){const input=$('globalSearch'),drop=$('searchDrop');if(!input||!drop)return;input.addEventListener('input',()=>{const q=input.value.trim().toLocaleLowerCase();if(!q){drop.hidden=true;return}const terms=q.split(/\s+/).filter(x=>x.length>1);const hits=all.map(s=>({s,score:terms.reduce((n,term)=>n+(serviceSearchText(s).includes(term)?1:0),0)})).filter(x=>x.score).sort((a,b)=>b.score-a.score).slice(0,7).map(x=>x.s);drop.innerHTML=hits.length?hits.map(s=>`<a class="search-result" href="service.html?id=${encodeURIComponent(s.id)}" data-open-service="${esc(s.id)}"><span class="mini-icon">${esc(s.icon||domainBy(s.domain).icon)}</span><span><b>${esc(s.name)}</b><small>${esc(domainBy(s.domain)[lang])}</small></span></a>`).join(''):`<div class="empty-state"><b>${esc(t('noResults'))}</b><a href="ai.html?q=${encodeURIComponent(input.value)}">${esc(lang==='ar'?'جرّب موجّه الخدمات':'Try service finder')} ↗</a></div>`;drop.hidden=false});document.addEventListener('click',e=>{if(!e.target.closest('.global-search-wrap'))drop.hidden=true});input.addEventListener('keydown',e=>{if(e.key==='Enter'&&input.value.trim()){e.preventDefault();location.href='ai.html?q='+encodeURIComponent(input.value.trim())}})}
function initCommon(){try{const prefLang=localStorage.getItem(STORE.lang);if(prefLang==='en'||prefLang==='ar')lang=prefLang;const stored=localStorage.getItem(STORE.theme);if(stored)theme=stored}catch{}setLang(lang,false);setTheme(theme,false);const ls=$('languageSelect');if(ls)ls.onchange=()=>setLang(ls.value);const tb=$('themeToggle');if(tb)tb.onclick=()=>setTheme(theme==='dark'?'light':'dark');const mb=$('menuBtn');if(mb)mb.onclick=()=>{$('sidebar')?.classList.toggle('open')};document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('sidebar')?.classList.remove('open');if($('searchDrop'))$('searchDrop').hidden=true}});initGlobalSearch()}
async function boot(){initCommon();if(!(await loadServices()))return;if(body.dataset.page==='service'){await ensureOptions();const id=new URLSearchParams(location.search).get('id');currentService=all.find(s=>s.id===id)||null;if(!currentService){$('serviceRoot').innerHTML=`<div class="error-panel"><h2>${esc(lang==='ar'?'الخدمة غير موجودة':'Service not found')}</h2><a href="services.html">${esc(t('services'))} ↗</a></div>`;return}recordRecent(currentService.id);currentSelections={};}if(body.dataset.page==='account'||body.dataset.page==='workspace')await ensureOptions();renderPage();if(body.dataset.page==='services'){const input=$('catalogSearch'),sort=$('sortServices');if(input)input.oninput=()=>{catalogSearch=input.value;renderCatalog()};if(sort)sort.onchange=()=>{catalogSort=sort.value;renderCatalog()};const clear=$('clearFilters');if(clear)clear.onclick=()=>{catalogDomain='all';catalogSearch='';catalogSort='catalog';$('catalogSearch').value='';$('sortServices').value='catalog';renderDomainChips();renderCatalog()};const p=new URLSearchParams(location.search);if(p.get('domain'))catalogDomain=p.get('domain');if(catalogDomain!=='all'){renderDomainChips();renderCatalog()}}}
window.OWM={get lang(){return lang},get services(){return all},t,esc,toast,domainBy,getFavs,toggleFavorite,saveDownload,applyLocale:()=>{setLang(lang)},getStore,setStore,renderPage};window.addEventListener('owm:locale',()=>{if(loaded){if(body.dataset.page==='account')renderAccount();else renderPage()}});if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();

/* One World Matrix V7 — navigation and small interaction corrections. */
(function(){
  'use strict';
  const body=document.body;
  const sidebar=document.getElementById('sidebar');
  const menu=document.getElementById('menuBtn');
  if(!document.querySelector('.skip-link')){
    const skip=document.createElement('a');
    skip.href='#pageMain'; skip.className='skip-link'; skip.textContent=(document.documentElement.lang==='ar'?'تخطَّ إلى المحتوى':'Skip to content');
    body.prepend(skip);
  }
  function closeDrawer(){sidebar?.classList.remove('open');body.classList.remove('owm-drawer-open');menu?.setAttribute('aria-expanded','false');}
  function syncDrawer(){const open=!!sidebar?.classList.contains('open');body.classList.toggle('owm-drawer-open',open);menu?.setAttribute('aria-expanded',String(open));if(open)sidebar?.querySelector('a')?.focus({preventScroll:true});}
  if(menu&&sidebar){
    menu.setAttribute('aria-controls','sidebar');menu.setAttribute('aria-expanded','false');
    menu.addEventListener('click',()=>requestAnimationFrame(syncDrawer));
    document.addEventListener('click',e=>{
      if(!body.classList.contains('owm-drawer-open'))return;
      if(e.target===body || (!e.target.closest('#sidebar')&&!e.target.closest('#menuBtn')))closeDrawer();
    });
    sidebar.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeDrawer));
    document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDrawer()});
  }
  // Ensure the mobile bottom navigation marks the current center consistently.
  const page=body.dataset.page;
  const pageToFile={home:'index.html',services:'services.html',service:'services.html',ai:'ai.html',workspace:'workspace.html',money:'money.html',account:'account.html',provider:'provider.html',support:'support.html'};
  const current=pageToFile[page];
  document.querySelectorAll('.mobile-bottom-nav a').forEach(a=>{
    const active=a.getAttribute('href')===current;
    a.classList.toggle('active',active);
    if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
  // Keep anchors and focus from disappearing behind the fixed mobile nav.
  document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',()=>{
    const target=document.querySelector(a.getAttribute('href'));
    if(target)target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
  }));
  // Make generated artwork robust when the image request was cached as a failure.
  function watchImages(root){root.querySelectorAll?.('img[data-fallback-icon]').forEach(img=>{
    if(img.dataset.owmV7Watched)return;img.dataset.owmV7Watched='1';
    const fallback=()=>{if(!img.isConnected)return;const el=document.createElement('div');el.className='service-real-photo-fallback';el.setAttribute('role','img');el.setAttribute('aria-label',img.alt||'Service visual');el.textContent=img.dataset.fallbackIcon||'🌐';img.replaceWith(el)};
    img.addEventListener('error',fallback,{once:true});if(img.complete&&img.naturalWidth===0)fallback();
  })}
  watchImages(document);
  const observer=new MutationObserver(mutations=>mutations.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1){if(n.matches?.('img[data-fallback-icon]'))watchImages(n.parentNode||document);else watchImages(n)}})));
  observer.observe(document.body,{childList:true,subtree:true});
})();


/* One World Matrix V8 — interface interactions. Local catalog matching only; no false live/AI claims. */
(function(){
  'use strict';
  const body=document.body;
  body.classList.add('owm-v8-ready');
  const form=document.getElementById('v8NeedForm');
  const field=document.getElementById('v8NeedInput');
  if(form&&field){
    form.addEventListener('submit',function(e){
      e.preventDefault();
      const q=field.value.trim();
      if(!q){field.focus();return;}
      const target='ai.html?q='+encodeURIComponent(q);
      window.location.href=target;
    });
  }
  // Keep the product mark consistent on pages that share the V7 shell.
  document.querySelectorAll('.brand-globe').forEach(el=>{
    if(el.textContent.trim()==='🌍🛜') el.setAttribute('aria-label','One World Matrix global network mark');
  });
  // An explicit, accessible close action for the mobile drawer, while preserving V7 menu handlers.
  const sidebar=document.getElementById('sidebar');
  if(sidebar&&!sidebar.querySelector('.v8-drawer-close')){
    const close=document.createElement('button');
    close.type='button';close.className='v8-drawer-close';close.setAttribute('aria-label','Close navigation');
    close.textContent='×';close.addEventListener('click',()=>{
      sidebar.classList.remove('open');body.classList.remove('owm-drawer-open');
      document.getElementById('menuBtn')?.setAttribute('aria-expanded','false');
    });
    const brand=sidebar.querySelector('.brand');if(brand)brand.appendChild(close);
  }
  // Keep current mobile bar selection aligned with the actual page.
  const page=body.dataset.page;
  const map={home:'index.html',services:'services.html',service:'services.html',ai:'ai.html',workspace:'workspace.html',money:'money.html',account:'account.html',provider:'provider.html',support:'support.html'};
  document.querySelectorAll('.mobile-bottom-nav a').forEach(a=>{
    const active=a.getAttribute('href')===map[page];
    a.classList.toggle('active',active);
    if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
  // Horizontal movement is disabled for people who requested reduced motion.
  if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    const stage=document.querySelector('.v8-network-stage');
    if(stage&&window.matchMedia('(pointer:fine)').matches){
      stage.addEventListener('pointermove',e=>{
        const r=stage.getBoundingClientRect();
        const x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
        const planet=stage.querySelector('.v8-planet');
        if(planet)planet.style.translate=(x*8)+'px '+(y*7)+'px';
      });
      stage.addEventListener('pointerleave',()=>{const p=stage.querySelector('.v8-planet');if(p)p.style.translate='0 0'});
    }
  }
})();




/* OWM_GLOBAL_EVENTS_HUB_2027_2030: event planner + existing authenticated cart bridge */
(()=>{'use strict';
 const $=id=>document.getElementById(id), modal=$('owmEventModal'); if(!modal||modal.dataset.bound)return;modal.dataset.bound='1';
 const lang=()=>document.documentElement.lang==='en'?'en':'ar';
 const tr=(ar,en)=>lang()==='ar'?ar:en;
 const currency=()=>window.OWMExperience2026?.selectedCurrency?.()||'USD';
 const rates={USD:1,EUR:.92,GBP:.79,EGP:49,SAR:3.75,AED:3.67,SDG:600, MAD:10};
 const amounts={flight:420,hotel:360,esim:25,insurance:45};
 let step=1,fxCache={};
 const checked=()=>[...modal.querySelectorAll('.owm-event-services input:checked')].map(x=>x.value);
 const eventName=()=>{const o=$('owmEventSelect').selectedOptions[0];return lang()==='ar'?o.dataset.ar:o.dataset.en};
 const estimateUSD=()=>checked().reduce((sum,k)=>sum+amounts[k],0);
 const format=(n,c)=>{try{return new Intl.NumberFormat(lang()==='ar'?'ar':'en',{style:'currency',currency:c,maximumFractionDigits:0}).format(n)}catch{return Math.round(n)+' '+c}};
 async function refreshEstimate(){
  const cur=currency(),usd=estimateUSD();let rate=rates[cur]||1;
  if(cur!=='USD'&&window.OWMExperience2026?.api){try{const d=await window.OWMExperience2026.api('/api/experience/fx?from=USD&to='+encodeURIComponent(cur));if(Number(d.rate)>0)rate=Number(d.rate)}catch{}}
  $('owmEventEstimate').textContent=format(usd*rate,cur);
  modal.querySelectorAll('[data-base]').forEach(el=>el.textContent=format(Number(el.dataset.base)*rate,cur));
 }
 function showStep(n){
  step=Math.max(1,Math.min(3,n));modal.querySelectorAll('[data-event-step]').forEach(el=>el.hidden=Number(el.dataset.eventStep)!==step);
  modal.querySelectorAll('[data-step-indicator]').forEach(el=>el.classList.toggle('active',Number(el.dataset.stepIndicator)===step));
  $('owmEventPrev').hidden=step===1;$('owmEventNext').hidden=step===3;$('owmEventAdd').hidden=step!==3;
  if(step===2)refreshEstimate();if(step===3)renderReview();
 }
 function renderReview(){
  const cities=$('owmEventCities').value.trim()||tr('لم تُحدد المدن','No cities selected');
  const start=$('owmEventStart').value||tr('غير محدد','Not set'),end=$('owmEventEnd').value||tr('غير محدد','Not set');
  const names={flight:tr('الطيران','Flights'),hotel:tr('الإقامة','Accommodation'),esim:'eSIM',insurance:tr('تأمين السفر الصحي','Travel medical insurance')};
  $('owmEventReview').innerHTML='<b>'+eventName()+'</b><div>📍 '+cities+'</div><div>📅 '+start+' → '+end+'</div><div>'+checked().map(k=>'• '+names[k]).join('<br>')+'</div><strong>'+tr('الميزانية التقديرية: ','Estimated budget: ')+$('owmEventEstimate').textContent+'</strong>';
 }
 function open(){modal.hidden=false;document.body.classList.add('owm-event-open');showStep(1);$('owmEventSelect').focus()}
 function close(){modal.hidden=true;document.body.classList.remove('owm-event-open')}
 $('owmEventPlanBtn')?.addEventListener('click',open);
 $('owmEventCalendarBtn')?.addEventListener('click',()=>{open();showStep(1);$('owmEventSelect').focus()});
 modal.querySelectorAll('[data-event-close]').forEach(b=>b.addEventListener('click',close));
 $('owmEventPrev').addEventListener('click',()=>showStep(step-1));
 $('owmEventNext').addEventListener('click',()=>{if(step===1&&!$('owmEventCities').value.trim()){$('owmEventCities').focus();return}showStep(step+1)});
 $('owmEventSelect').addEventListener('change',()=>{const v=$('owmEventSelect').value,defaults={world2030:['الدار البيضاء، مدريد، لشبونة','Casablanca, Madrid, Lisbon'],expo2030:['الرياض','Riyadh'],la2028:['لوس أنجلوس','Los Angeles'],euro2028:['لندن، دبلن','London, Dublin'],asian2027:['الرياض، جدة','Riyadh, Jeddah']};$('owmEventCities').value=defaults[v][lang()==='ar'?0:1]});
 modal.querySelectorAll('.owm-event-services input').forEach(x=>x.addEventListener('change',refreshEstimate));
 window.addEventListener('owm:global-preferences',refreshEstimate);window.addEventListener('owm:locale',()=>{refreshEstimate();if(step===3)renderReview()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.hidden)close()});
 $('owmEventAdd').addEventListener('click',async()=>{
  const api=window.OWMExperience2026?.addToCart;if(typeof api!=='function'){alert(tr('خدمة السلة غير متاحة حالياً.','The cart service is not available right now.'));return}
  const selected=checked(),cities=$('owmEventCities').value.trim(),details={event:eventName(),eventCode:$('owmEventSelect').value,cities,arrivalDate:$('owmEventStart').value||null,departureDate:$('owmEventEnd').value||null,bundle:'global-event-trip',currency:currency(),planningEstimateUSD:estimateUSD(),planningOnly:true};
  const actual=[['flight','travel-flights'],['hotel','travel-hotels'],['insurance','l6-global-travel-insurance']].filter(([key])=>selected.includes(key));
  if(!actual.length){alert(tr('اختر خدمة واحدة على الأقل لإضافتها إلى السلة.','Select at least one service to add to cart.'));return}
  $('owmEventAdd').disabled=true;
  try{for(const [key,id] of actual)await api(id,null,{...details,bundleComponent:key});if(selected.includes('esim'))alert(tr('تمت إضافة الخدمات المتاحة. شريحة eSIM محفوظة ضمن تفاصيل تخطيطك، وستُضاف للسلة عند ربط مزود eSIM.','Available services were added. eSIM remains in your itinerary and can be added when an eSIM provider is connected.'));close();}finally{$('owmEventAdd').disabled=false}
 });
 document.querySelectorAll('[data-ar][data-en]').forEach(el=>{if(el.closest('#owmEventModal')||el.closest('#owmGlobalEventsHub')){const observer=new MutationObserver(()=>{});}});
 window.addEventListener('owm:locale',()=>{const l=lang();document.querySelectorAll('#owmGlobalEventsHub [data-ar][data-en],#owmEventModal [data-ar][data-en]').forEach(el=>{el.textContent=l==='ar'?el.dataset.ar:el.dataset.en});document.querySelectorAll('#owmEventSelect option[data-ar][data-en]').forEach(el=>el.textContent=l==='ar'?el.dataset.ar:el.dataset.en);const cities=$('owmEventCities');if(cities&&!cities.matches(':focus')){const v=$('owmEventSelect').value,defaults={world2030:['الدار البيضاء، مدريد، لشبونة','Casablanca, Madrid, Lisbon'],expo2030:['الرياض','Riyadh'],la2028:['لوس أنجلوس','Los Angeles'],euro2028:['لندن، دبلن','London, Dublin'],asian2027:['الرياض، جدة','Riyadh, Jeddah']};cities.value=defaults[v][l==='ar'?0:1]}refreshEstimate();if(step===3)renderReview()});
 document.body.addEventListener('click',e=>{if(e.target.closest('#owmEventPlanBtn'))open()});
})();



/* OWM Arabic UI dictionary */
(function () {
  if (window.OWM_TRANSLATE_TEXT) return;
  const dictionary = {
    "Flights":"الرحلات الجوية", "Travel":"السفر والتنقل",
    "Hotels":"الفنادق", "Jobs":"الوظائف",
    "Food & Restaurants":"الغذاء والمطاعم",
    "Education & Scholarships":"التعليم والمنح الدراسية",
    "Doctors":"الأطباء والرعاية الصحية",
    "Technology":"التقنية والاتصالات",
    "Real Estate":"العقارات", "Available":"متاح الآن",
    "Catalog":"متاح الآن", "Catalogue":"متاح الآن",
    "Search":"بحث", "Search services":"ابحث عن الخدمات",
    "Clear filters":"مسح الفلاتر", "All categories":"كل المجالات",
    "Original sorting":"الترتيب الأصلي"
  };
  window.OWM_TRANSLATE_TEXT = function (value) {
    if (typeof value !== "string") return value;
    return dictionary[value.trim()] || value;
  };
  function translate(root) {
    if (document.documentElement.lang !== "ar") return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const old = node.nodeValue.trim();
      if (dictionary[old]) node.nodeValue = node.nodeValue.replace(old, dictionary[old]);
    }
    root.querySelectorAll('[aria-label],[title]').forEach(el => {
      for (const attr of ['aria-label','title']) {
        if (dictionary[el.getAttribute(attr)]) el.setAttribute(attr, dictionary[el.getAttribute(attr)]);
      }
    });
  }
  const run = () => translate(document.body);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
  new MutationObserver(() => translate(document.body)).observe(document.documentElement, {
    childList: true, subtree: true
  });
})();
