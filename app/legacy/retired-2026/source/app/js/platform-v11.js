(function(){
  'use strict';
  const services=Array.isArray(window.ONE_WORLD_SERVICES)?window.ONE_WORLD_SERVICES:[];
  const LANGS=[['ar','العربية'],['en','English'],['es','Español'],['fr','Français'],['pt','Português'],['de','Deutsch'],['it','Italiano'],['tr','Türkçe'],['zh','中文'],['ja','日本語'],['ko','한국어'],['hi','हिन्दी'],['ru','Русский']];
  const I18N={
    en:{eyebrow:'GLOBAL DIGITAL PLATFORM',heroTitle:'One World Matrix',heroSub:'A connected technology platform for everyday life, work, businesses and intelligent assistance.',exploreServices:'Explore services',searchAnything:'Search anything',secure:'Secure',connected:'Connected',global:'Global',ai:'AI-assisted',platformStatus:'Platform status',platformStatusText:'Live services connect through One World capabilities and provider families.',browseServices:'Browse services',businessTools:'Business tools',yourAccount:'Your account',universalSearch:'UNIVERSAL SEARCH',searchPlaceholder:'Search services, jobs, doctors, products, universities…',search:'Search',serviceNetwork:'SERVICE NETWORK',servicesTitle:'Explore One World by domain',servicesSub:'Move sideways through the platform. Each area contains its own service network.',allServices:'All services',liveNow:'LIVE NOW',liveTitle:'Live services and current capabilities',liveSub:'Only connected capabilities are labelled live. Discovery services remain clearly identified.',refresh:'Refresh',businessEyebrow:'BUSINESS',businessTitle:'A business layer built into One World',businessSub:'Accounts, plans, listings, leads and future payments belong inside the same platform.',openBusiness:'Open business',companyEyebrow:'ONE WORLD MATRIX',companyTitle:'A technology company building a connected digital environment.',companyText:'One World connects services, information, businesses, people and intelligent assistance under one account and one global interface.',discoverCard:'Discover',discoverText:'Find services, organizations and opportunities.',useCard:'Use',useText:'Move from discovery into real service workflows.',connectCard:'Connect',connectText:'Bring customers, merchants and institutions together.',growCard:'Grow',growText:'Accounts, subscriptions, business tools and future payments.',footerText:'Global digital platform for services, business and intelligent assistance.',platform:'Platform',services:'Services',business:'Business',company:'Company',account:'Account',language:'Language',status:'Status'},
    ar:{eyebrow:'منصة رقمية عالمية',heroTitle:'One World Matrix',heroSub:'منصة تقنية مترابطة للحياة اليومية والعمل والأعمال والمساعدة الذكية.',exploreServices:'استكشف الخدمات',searchAnything:'ابحث عن أي شيء',secure:'آمن',connected:'متصل',global:'عالمي',ai:'مدعوم بالذكاء الاصطناعي',platformStatus:'حالة المنصة',platformStatusText:'ترتبط الخدمات الحية عبر قدرات One World وعائلات المزودين.',browseServices:'تصفح الخدمات',businessTools:'أدوات الأعمال',yourAccount:'حسابك',universalSearch:'البحث الشامل',searchPlaceholder:'ابحث عن خدمات ووظائف وأطباء ومنتجات وجامعات…',search:'بحث',serviceNetwork:'شبكة الخدمات',servicesTitle:'استكشف One World حسب المجال',servicesSub:'تحرك أفقيًا داخل المنصة. لكل مجال شبكة خدماته الخاصة.',allServices:'كل الخدمات',liveNow:'مباشر الآن',liveTitle:'خدمات حية وقدرات متاحة الآن',liveSub:'الخدمات المتصلة فقط تظهر كمباشرة، وتبقى خدمات الاكتشاف واضحة.',refresh:'تحديث',businessEyebrow:'الأعمال',businessTitle:'طبقة أعمال داخل One World',businessSub:'الحسابات والخطط والقوائم والعملاء والمدفوعات المستقبلية داخل المنصة نفسها.',openBusiness:'فتح الأعمال',companyEyebrow:'ONE WORLD MATRIX',companyTitle:'شركة تقنية تبني بيئة رقمية مترابطة.',companyText:'تربط One World الخدمات والمعلومات والشركات والأشخاص والمساعدة الذكية عبر حساب وواجهة عالمية واحدة.',discoverCard:'اكتشف',discoverText:'اعثر على الخدمات والجهات والفرص.',useCard:'استخدم',useText:'انتقل من الاكتشاف إلى مسارات خدمة فعلية.',connectCard:'اتصل',connectText:'اربط العملاء والتجار والمؤسسات.',growCard:'انمُ',growText:'الحسابات والاشتراكات وأدوات الأعمال والمدفوعات المستقبلية.',footerText:'منصة رقمية عالمية للخدمات والأعمال والمساعدة الذكية.',platform:'المنصة',services:'الخدمات',business:'الأعمال',company:'الشركة',account:'الحساب',language:'اللغة',status:'الحالة'}
  };
  const CATALOG_KEYS={eyebrow:'eyebrowGlobal',heroSub:'heroSubtitle',exploreServices:'exploreOneWorld',searchAnything:'openSearch',secure:'secure',connected:'connected',global:'global',ai:'aiPowered',platformStatus:'platform',platformStatusText:'aiDescription',browseServices:'exploreAll',businessTools:'businessWorkspace',yourAccount:'onePlatformAccount',universalSearch:'universalSearch',searchPlaceholder:'searchPlaceholder',search:'search',serviceNetwork:'serviceDirectory',servicesTitle:'exploreSection',servicesSub:'browseCatalog',allServices:'showAll',liveNow:'liveSearch',liveTitle:'liveResults',liveSub:'serviceDescription',refresh:'next',businessEyebrow:'business',businessTitle:'businessWorkspace',businessSub:'businessDescription',openBusiness:'openSearch',companyEyebrow:'about',companyTitle:'heroTitle1',companyText:'aiDescription',discoverCard:'discover',discoverText:'exploreAll',useCard:'startNow',useText:'serviceDescription',connectCard:'connect',connectText:'aiDescription',growCard:'subscription',growText:'businessDescription',platform:'platform',services:'services',business:'business',company:'about',account:'account',language:'language',status:'connected',footerText:'heroSubtitle'};
  const DOMAINS=[
    ['work','Work & Economy','العمل والاقتصاد','💼'],['education','Education & Knowledge','التعليم والمعرفة','🎓'],['health','Health & Care','الصحة والرعاية','🏥'],['commerce','Food & Shopping','الطعام والتسوق','🛒'],['technology','Technology & Communications','الاتصالات والتقنية','💻'],['home','Home & Housing','المنزل والسكن','🏠'],['community','Community & Family','المجتمع والأسرة','👥'],['global','Global Services','الخدمات العالمية','🌍'],['travel','Travel & Mobility','السفر والتنقل','✈️'],['safety','Safety & Assistance','السلامة والمساعدة','🛡️'],['daily','Everyday Services','الخدمات اليومية','🧰'],['entertainment','Culture & Entertainment','الثقافة والترفيه','🎭'],['environment','Environment & Sustainability','البيئة والاستدامة','🌱']
  ];
  const domainMap=Object.fromEntries(DOMAINS.map(x=>[x[0],x]));
  const money=['USD','EUR','GBP','EGP','SAR','AED','JPY','CNY'];
  let capabilityRegistry={};
  let dynamicOptionRegistry={};
  let visualRegistry={};
  const $=s=>document.querySelector(s); const $$=s=>Array.from(document.querySelectorAll(s));
  const esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const lang=()=>window.OneWorldLanguage?.getLanguage?.()||localStorage.getItem('one_world_language')||'en';
  function T(k){const l=lang();const cat=window.OneWorldLocaleCatalogs?.[l]||{};const mapped=CATALOG_KEYS[k];return (mapped&&cat[mapped])||I18N[l]?.[k]||window.OneWorldLocaleCatalogs?.en?.[mapped]||I18N.en[k]||k;}
  function currentServiceField(s,field){const t=window.OneWorldServiceTranslations?.[s.id]?.[lang()];const en=window.OneWorldServiceTranslations?.[s.id]?.en;return t?.[field]||en?.[field]||s[field]||'';}
  function domainOf(s){return domainMap[s.domain]||domainMap.global;}
  function statusOf(s){const c=capabilityRegistry[s.id]||{};const m=String(c.mode||'DISCOVERY').toUpperCase();if(['LIVE','LIVE_SEARCH','LIVE_DISCOVERY','LIVE_DATA','LIVE_CONTENT','LIVE_PLATFORM'].includes(m))return ['LIVE','live'];if(['OFFICIAL_SOURCE','OFFICIAL'].includes(m))return ['OFFICIAL','official'];return ['DISCOVERY','discovery'];}
  async function jget(url,opts={}){const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),Math.max(2500,Math.min(12000,opts.timeout||7000)));try{const r=await fetch(url,{...opts,signal:controller.signal,cache:opts.cache||'no-store'});if(!r.ok){let t='HTTP '+r.status;try{const d=await r.json();t=d.message||d.error||t;}catch{}throw new Error(t)}return await r.json()}finally{clearTimeout(timeout)}}
  async function loadDynamicServiceOptions(id){
    const d=await jget('/api/services/runtime/'+encodeURIComponent(id)+'/experience?v=18.2',{cache:'no-store',timeout:8000});
    const groups=Array.isArray(d?.optionGroups) ? d.optionGroups : (Array.isArray(d?.optionUniverse?.groups) ? d.optionUniverse.groups : null);
    if(!d || !Array.isArray(groups)) throw new Error('INVALID_SERVICE_OPTION_UNIVERSE');
    const normalized={...d, optionGroups:groups, optionGroupCount:Number(d.optionGroupCount ?? d.optionUniverse?.groupCount ?? groups.length), optionChoiceCount:Number(d.optionChoiceCount ?? d.optionUniverse?.choiceCount ?? groups.reduce((n,g)=>n+(Array.isArray(g?.choices)?g.choices.length:0),0))};
    dynamicOptionRegistry[id]=normalized;
    return normalized;
  }
  async function loadVisualRegistry(){
    try{
      const d=await jget('/data/ONE_WORLD_SERVICE_VISUAL_REGISTRY_WAVE17.json?v=17',{cache:'no-store',timeout:5000});
      visualRegistry=d.services||{};
    }catch{}
  }
  function modal(inner){const r=$('#ow11ModalRoot');r.innerHTML=`<div class="ow11-modal"><div class="ow11-modal-backdrop"></div><div class="ow11-modal-card">${inner}</div></div>`;r.querySelector('.ow11-modal-backdrop').onclick=closeModal;r.querySelector('.ow11-modal-close')?.addEventListener('click',closeModal)}
  function closeModal(){$('#ow11ModalRoot').innerHTML=''}
  function scrollTo(id){document.getElementById(id)?.scrollIntoView({behavior:'smooth',block:'start'});}
  function renderStaticI18n(){document.documentElement.lang=lang();document.documentElement.dir=lang()==='ar'?'rtl':'ltr';$$('[data-i18n]').forEach(el=>el.textContent=T(el.dataset.i18n));$$('[data-i18n-placeholder]').forEach(el=>el.placeholder=T(el.dataset.i18nPlaceholder));}
  function domainLabel(d){return lang()==='ar'?d[2]:d[1];}
  function renderDomainRail(){const groups={};services.forEach(s=>{const d=domainMap[s.domain]||domainMap.global;(groups[d[0]]??=[]).push(s)});$('#domainRail').innerHTML=DOMAINS.map(d=>`<button class="ow11-domain" data-domain="${d[0]}"><strong>${esc(domainLabel(d))}</strong><small>${esc(d[1])}</small><span class="count">${(groups[d[0]]||[]).length} ${lang()==='ar'?'خدمة':'services'}</span></button>`).join('');$$('.ow11-domain').forEach(b=>b.onclick=()=>renderDomainRows(b.dataset.domain));}
  function serviceImage(s){
  const manifest = window.ONE_WORLD_SERVICE_IMAGES || {};
  const entry = manifest[s && s.id] || {};
  return entry.path || '';
}
  function card(s){const d=domainOf(s);const [st,cl]=statusOf(s);const title=currentServiceField(s,'name')||s.name;const desc=currentServiceField(s,'description')||s.description;const art=serviceImage(s);return `<article class="ow11-service-card" data-service-id="${esc(s.id)}"><div class="ow11-media ready" style="background-image:url('${art}')"><div class="fallback">${d[3]}</div></div><div class="ow11-card-body"><div class="ow11-meta"><span>${esc(domainLabel(d))}</span><span class="ow11-live-pill ${cl}">${st}</span></div><h4>${esc(title)}</h4><p>${esc(desc)}</p><div class="ow11-card-actions"><span class="ow11-meta">${st==='LIVE'?(lang()==='ar'?'متصل':'Connected'):(lang()==='ar'?'اكتشاف':'Discovery')}</span><button class="ow11-open" data-service-id="${esc(s.id)}">${lang()==='ar'?'فتح':'Open'}</button></div></div></article>`}
  async function hydrateImages(root=document){
  const rootNode = root && root.querySelectorAll ? root : document;
  const cards = () => Array.from(document.querySelectorAll('.ow11-service-card[data-service-id]'));
  const mediaOf = card => card.querySelector('.ow11-media');
  const registryUrl = '/data/ONE_WORLD_SERVICE_VISUAL_REGISTRY_WAVE17.json?v=17';
  const registryPromise = fetch(registryUrl, {cache:'no-store'})
    .then(r => { if(!r.ok) throw new Error('visual-registry-http-'+r.status); return r.json(); })
    .catch(() => ({services:{}}));

  const readCache = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const writeCache = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
  const removeCache = key => { try { localStorage.removeItem(key); } catch {} };

  const safeUrl = raw => {
    if(!raw) return null;
    try {
      const u = new URL(String(raw), location.origin);
      if(u.protocol !== 'http:' && u.protocol !== 'https:') return null;
      return u.href;
    } catch { return null; }
  };

  const extractImage = payload => {
    const candidates = [
      payload?.image,
      payload?.url,
      payload?.imageUrl,
      payload?.src,
      payload?.image?.url,
      payload?.image?.src,
      payload?.images?.[0]?.url,
      payload?.images?.[0]?.thumburl,
      payload?.results?.[0]?.image,
      payload?.results?.[0]?.url,
      payload?.results?.[0]?.thumbnail
    ];
    return candidates.map(safeUrl).find(Boolean) || null;
  };

  const preload = (url, timeoutMs=7000) => new Promise((resolve, reject) => {
    let done = false;
    const image = new Image();
    const timer = setTimeout(() => {
      if(done) return;
      done = true;
      image.src = '';
      reject(new Error('image-load-timeout'));
    }, timeoutMs);
    image.onload = () => {
      if(done) return;
      done = true;
      clearTimeout(timer);
      resolve(url);
    };
    image.onerror = () => {
      if(done) return;
      done = true;
      clearTimeout(timer);
      reject(new Error('image-load-failed'));
    };
    image.referrerPolicy = 'no-referrer';
    image.src = url;
  });

  const setBackground = (media, url) => {
    const cssUrl = String(url).replaceAll('\\','\\\\').replaceAll('"','\\"');
    media.style.backgroundImage = 'url("' + cssUrl + '")';
    media.classList.add('ready');
  };

  const loadCard = async (card, services) => {
    const media = mediaOf(card);
    if(!media) return;
    if(media.dataset.ow11ImageState === 'loading' || media.dataset.ow11ImageState === 'loaded') return;

    const id = String(card.dataset.serviceId || '').trim();
    if(!id) return;

    const service = services?.[id] || {};
    const heading = card.querySelector('h4')?.textContent?.trim() || '';
    const domain = card.querySelector('.ow11-meta span')?.textContent?.trim() || '';
    const query = String(service.imageQuery || [heading, domain].filter(Boolean).join(' ') || id).trim();
    if(!query) return;

    media.dataset.imageQuery = query;
    media.dataset.ow11ImageState = 'loading';
    const key = 'ow11_real_image_v3_' + id;

    const cached = safeUrl(readCache(key));
    if(cached){
      try{
        await preload(cached);
        setBackground(media, cached);
        media.dataset.ow11ImageState = 'loaded';
        return;
      }catch{
        removeCache(key);
      }
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);

    try{
      const endpoint = '/api/images?q=' + encodeURIComponent(query) + '&limit=1';
      const response = await fetch(endpoint, {
        method:'GET',
        cache:'no-store',
        credentials:'same-origin',
        signal:controller.signal,
        headers:{Accept:'application/json'}
      });
      if(!response.ok) throw new Error('image-api-http-'+response.status);
      const payload = await response.json();
      const imageUrl = extractImage(payload);
      if(!imageUrl) throw new Error('image-api-no-valid-image');
      await preload(imageUrl);
      setBackground(media, imageUrl);
      writeCache(key, imageUrl);
      media.dataset.ow11ImageState = 'loaded';
    }catch(error){
      media.dataset.ow11ImageState = 'failed';
      if(window.console?.warn) window.console.warn('[OneWorld V11 image]', id, error?.message || error);
    }finally{
      clearTimeout(timeout);
    }
  };

  const registry = await registryPromise;
  const services = registry?.services || {};

  if('IntersectionObserver' in window){
    const io = new IntersectionObserver(entries => {
      for(const entry of entries){
        if(!entry.isIntersecting) continue;
        io.unobserve(entry.target);
        const card = entry.target.closest('.ow11-service-card[data-service-id]');
        if(card) void loadCard(card, services);
      }
    }, {rootMargin:'700px 0px', threshold:0.01});

    const observe = scope => {
      const list = scope === document ? cards() : Array.from(scope.querySelectorAll('.ow11-service-card[data-service-id]'));
      for(const card of list){
        const media = mediaOf(card);
        if(!media || media.dataset.ow11ImageObserved === '1') continue;
        media.dataset.ow11ImageObserved = '1';
        io.observe(media);
      }
    };

    observe(rootNode);

    if(window.__ONE_WORLD_V11_IMAGE_MUTATION__) window.__ONE_WORLD_V11_IMAGE_MUTATION__.disconnect();
    if(window.__ONE_WORLD_V11_IMAGE_INTERSECTION__) window.__ONE_WORLD_V11_IMAGE_INTERSECTION__.disconnect();

    const mo = new MutationObserver(() => observe(document));
    mo.observe(document.body, {childList:true, subtree:true});
    window.__ONE_WORLD_V11_IMAGE_MUTATION__ = mo;
    window.__ONE_WORLD_V11_IMAGE_INTERSECTION__ = io;
  }else{
    const targets = cards().map(mediaOf).filter(Boolean).slice(0, 12);
    await Promise.allSettled(targets.map(media => {
      const card = media.closest('.ow11-service-card[data-service-id]');
      return card ? loadCard(card, services) : Promise.resolve();
    }));
  }
}
/* ONE_WORLD_V11_IMAGE_BOOTSTRAP_V21 */
setTimeout(() => { try { hydrateImages(document); } catch (error) { console.warn('[OneWorld V11 image bootstrap]', error?.message || error); } }, 0);

  function attachOpeners(root=document){$$('[data-service-id]',root).forEach(b=>b.onclick=()=>openService(b.dataset.serviceId));}
  function renderDomainRows(filter){const groups={};const selected=filter?services.filter(s=>s.domain===filter):services;selected.forEach(s=>{const d=domainOf(s);(groups[d[0]]??=[]).push(s)});const keys=filter?[filter]:DOMAINS.map(d=>d[0]).filter(k=>groups[k]?.length);$('#serviceRails').innerHTML=keys.map(k=>{const d=domainMap[k];const items=groups[k]||[];const railId='ow11-rail-'+k;return `<div class="ow11-service-row-wrap"><div class="ow11-row-head"><h3>${esc(domainLabel(d))}</h3><div class="ow11-row-controls"><button class="ow11-rail-btn" type="button" data-rail-prev="${railId}" aria-label="Previous">‹</button><button class="ow11-rail-btn" type="button" data-rail-next="${railId}" aria-label="Next">›</button><button data-domain-row="${k}">${lang()==='ar'?'عرض الكل':'View all'}</button></div></div><div id="${railId}" class="ow11-service-row" tabindex="0">${items.map(card).join('')}</div></div>`}).join('');$$('[data-domain-row]').forEach(b=>b.onclick=()=>renderDomainRows(b.dataset.domain));$$('[data-rail-prev]').forEach(b=>b.onclick=()=>{const r=$('#'+b.dataset.railPrev);r?.scrollBy({left:-Math.max(260,r.clientWidth*.78),behavior:'smooth'})});$$('[data-rail-next]').forEach(b=>b.onclick=()=>{const r=$('#'+b.dataset.railNext);r?.scrollBy({left:Math.max(260,r.clientWidth*.78),behavior:'smooth'})});attachOpeners();}
  async function renderLive(){const picks=['travel-hotels','work-jobs','education-scholarships','health-doctors','global-currency-exchange'].map(id=>services.find(s=>s.id===id)).filter(Boolean);$('#liveRail').innerHTML=picks.map(card).join('');attachOpeners($('#liveRail'));}
  async function renderBusiness(){try{const d=await jget('/api/business/plans');const plans=Array.isArray(d.data)?d.data:[];$('#businessRail').innerHTML=plans.map(p=>`<article class="ow11-business-card"><strong>${esc(p.name||'Business')}</strong><div class="ow11-business-price">${p.price==null?'Custom':'$'+esc(p.price)}</div><p>${esc(p.description||'Business tools for merchants and organizations.')}</p><button data-plan-id="${esc(p.id||p.name||'plan')}">${lang()==='ar'?'ابدأ':'Start'}</button></article>`).join('');$$('[data-plan-id]').forEach(b=>b.onclick=()=>openBusiness())}catch{$('#businessRail').innerHTML='<div class="ow11-business-card">Business tools unavailable right now.</div>'}}
  function openBusiness(){modal(`<button class="ow11-modal-close" type="button">×</button><div class="ow11-eyebrow">ONE WORLD BUSINESS</div><h2>${lang()==='ar'?'مساحة أعمالك':'Your Business Workspace'}</h2><p>${lang()==='ar'?'أنشئ ملف نشاطك، انشر خدماتك وأدر القوائم والعملاء المحتملين.':'Create a business profile, publish services and manage listings and leads.'}</p><div class="ow11-form-grid"><input placeholder="Business name"><input placeholder="Country"><input placeholder="City"><input placeholder="Website"><textarea placeholder="Business description"></textarea></div><button class="ow11-primary" id="businessStart">${lang()==='ar'?'إنشاء ملف أعمال':'Create business profile'}</button>`);$('#businessStart').onclick=()=>modal(`<button class="ow11-modal-close" type="button">×</button><h2>${lang()==='ar'?'جاهز':'Ready'}</h2><p>${lang()==='ar'?'سيتم ربط الاشتراك والمدفوعات بمزود دفع حقيقي قبل تفعيل المعاملات الإنتاجية.':'Subscriptions and payments will activate through a real billing provider before production transactions.'}</p>`)}
  async function authRequest(url,opts={}){const token=localStorage.getItem('one_world_token')||'';const headers={...(opts.headers||{})};if(token)headers.Authorization='Bearer '+token;return jget(url,{...opts,headers})}
  async function openAccount(){const token=localStorage.getItem('one_world_token')||'';if(token){try{const d=await authRequest('/api/me');const u=d.user||{};modal(`<button class="ow11-modal-close" type="button">×</button><div class="ow11-eyebrow">ONE WORLD ACCOUNT</div><h2>${esc(u.name||'Your One World Account')}</h2><p>${esc(u.email||'')}</p><div class="ow11-form-grid"><div class="ow11-result"><strong>${lang()==='ar'?'الحساب نشط':'Account active'}</strong><span>${esc(u.country||'Global')}</span></div></div><button class="ow11-secondary" id="accountLogout">${lang()==='ar'?'تسجيل الخروج':'Sign out'}</button>`);$('#accountLogout').onclick=async()=>{try{await authRequest('/api/auth/logout',{method:'POST'});}catch{}localStorage.removeItem('one_world_token');closeModal();openAccount();};return}catch{localStorage.removeItem('one_world_token')}}modal(`<button class="ow11-modal-close" type="button">×</button><div class="ow11-eyebrow">ONE WORLD ACCOUNT</div><h2>${lang()==='ar'?'حساب One World':'Your One World Account'}</h2><p>${lang()==='ar'?'حساب واحد للخدمات المحفوظة والتاريخ والأعمال والدفع مستقبلاً.':'One account for saved services, history, business tools and future payments.'}</p><div class="ow11-form-grid"><input id="authEmail" type="email" autocomplete="email" placeholder="Email"><input id="authPassword" type="password" autocomplete="current-password" minlength="10" placeholder="Password (10+ chars, upper/lower/number)"><input id="authName" autocomplete="name" placeholder="Full name"><input id="authCountry" autocomplete="country-name" placeholder="Country"></div><div style="display:flex;gap:8px;margin-top:12px"><button class="ow11-primary" id="authLogin">Sign in</button><button class="ow11-secondary" id="authRegister">Create account</button></div><div id="authOut"></div>`);$('#authLogin').onclick=()=>submitAuth('login');$('#authRegister').onclick=()=>submitAuth('register')}
  async function submitAuth(mode){const out=$('#authOut');out.innerHTML='<div class="ow11-result">Connecting…</div>';try{const body={email:$('#authEmail').value,password:$('#authPassword').value};if(mode==='register'){body.name=$('#authName').value;body.country=$('#authCountry').value}const d=await jget(mode==='register'?'/api/auth/register':'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const accessToken=d.accessToken||d.token;if(accessToken)localStorage.setItem('one_world_token',accessToken);out.innerHTML='<div class="ow11-result"><strong>Account ready</strong><span>'+esc(d.user?.email||'Signed in')+'</span></div>';setTimeout(()=>openAccount(),300)}catch(e){out.innerHTML=`<div class="ow11-result">${esc(e.message)}</div>`}}
  function openLanguage(){const current=lang();modal(`<button class="ow11-modal-close" type="button">×</button><div class="ow11-eyebrow">LANGUAGE</div><h2>${lang()==='ar'?'لغة الواجهة':'Interface language'}</h2><div class="ow11-search-results" style="display:grid;grid-template-columns:repeat(2,1fr)">${LANGS.map(([c,n])=>`<button class="ow11-search-result" data-lang="${c}" ${c===current?'style="border-color:var(--accent)"':''}>${n}</button>`).join('')}</div>`);$$('[data-lang]').forEach(b=>b.onclick=()=>{localStorage.setItem('one_world_language',b.dataset.lang);document.documentElement.lang=b.dataset.lang;document.documentElement.dir=b.dataset.lang==='ar'?'rtl':'ltr';window.OneWorldLanguage?.setLanguage?.(b.dataset.lang);closeModal();renderAll()})}
  function openCurrency(){modal(`<button class="ow11-modal-close" type="button">×</button><div class="ow11-eyebrow">FINANCE</div><h2>${lang()==='ar'?'العملة والصرف':'Currency & exchange'}</h2><p>${lang()==='ar'?'اختر عملة العرض واطلب أسعارًا مباشرة عند توفر المزود المالي.':'Choose a display currency and request live rates when the finance provider is reachable.'}</p><div class="ow11-search-results" style="display:grid;grid-template-columns:repeat(2,1fr)">${money.map(c=>`<button class="ow11-search-result" data-cur="${c}">${c}</button>`).join('')}</div><div id="fxBox"></div>`);$$('[data-cur]').forEach(b=>b.onclick=async()=>{localStorage.setItem('one_world_currency',b.dataset.cur);$$('.currency-code').forEach(x=>x.textContent=b.dataset.cur);try{const d=await jget('/api/service-action?service=global-currency-exchange&base='+encodeURIComponent(b.dataset.cur)+'&quotes='+money.join(','));const rows=Array.isArray(d.results)?d.results:[];$('#fxBox').innerHTML=rows.length?'<div class="ow11-result-list">'+rows.map(x=>`<div class="ow11-result"><strong>${esc(x.quote||'')}</strong><span>${esc(x.rate??'')}</span></div>`).join('')+'</div>':'<div class="ow11-result">No live rates returned.</div>'}catch(e){$('#fxBox').innerHTML=`<div class="ow11-result">${esc(e.message)}</div>`}})}
  async function search(){const q=$('#globalSearch').value.trim().toLowerCase();const box=$('#searchResults');if(!q){box.hidden=true;return}const ws=q.split(/\s+/).filter(Boolean);const ranked=services.map(s=>{const hay=[s.name,s.description,s.category,s.domain,s.imageQuery].join(' ').toLowerCase();return {s,score:ws.reduce((n,w)=>n+(hay.includes(w)?1:0),0)}}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,10);box.hidden=false;if(ranked.length){box.innerHTML=ranked.map(x=>`<button class="ow11-search-result" data-service-id="${esc(x.s.id)}"><small>${esc(domainLabel(domainOf(x.s)))}</small><h4>${esc(currentServiceField(x.s,'name')||x.s.name)}</h4><p>${esc(currentServiceField(x.s,'description')||x.s.description)}</p></button>`).join('');attachOpeners(box);return}box.innerHTML='<div class="ow11-result">One World AI is understanding your request…</div>';try{const d=await jget('/api/ai/assist?q='+encodeURIComponent(q)+'&lang='+encodeURIComponent(lang())+'&limit=6',{timeout:5000});const suggestions=Array.isArray(d.suggestedServices)?d.suggestedServices:[];const nearby=Array.isArray(d.nearby?.results)?d.nearby.results:[];let html='<div class="ow11-result"><strong>One World AI</strong><span>'+esc(d.intent?.id||'Service discovery')+'</span></div>';if(suggestions.length)html+='<div class="ow11-search-results">'+suggestions.map(x=>`<button class="ow11-search-result" data-service-id="${esc(x.serviceId)}"><small>${esc(x.domain||'')}</small><h4>${esc(x.name||x.serviceId)}</h4><p>${esc(x.description||'')}</p></button>`).join('')+'</div>';if(nearby.length)html+='<div class="ow11-result-list">'+nearby.map(x=>`<article class="ow11-result"><strong>${esc(x.name||'Place')}</strong><span>${esc(x.address||x.city||'')}</span></article>`).join('')+'</div>';if(!suggestions.length&&!nearby.length)html+='<div class="ow11-result">No matching service was identified. Try a clearer request or choose a service directly.</div>';box.innerHTML=html;attachOpeners(box)}catch(e){box.innerHTML='<div class="ow11-result"><strong>One World AI</strong><span>'+esc(e.message)+'</span></div>'}}
  const COUNTRY_OPTIONS=(window.OneWorldServiceOptionCatalogV2?.countries||[]).map(c=>[c[0],c[2],c[1]]);
  const COMMON_GROUPS={
    work:[['workMode','نمط العمل','Work mode',['دوام كامل','دوام جزئي','عن بُعد','هجين','عمل حر','عقد مؤقت']],['careerLevel','المستوى المهني','Career level',['مبتدئ','متوسط','خبير','إدارة','تدريب']],['sector','المجال','Sector',['تقنية','تمويل','صحة','تعليم','هندسة','تسويق ومبيعات']]],
    education:[['level','المستوى','Level',['مدرسي','دبلوم','بكالوريوس','ماجستير','دكتوراه','مهني']],['format','الصيغة','Format',['حضوري','عن بُعد','هجين','قصير','برنامج كامل']],['topic','المجال','Topic',['علوم','تقنية','إدارة وأعمال','صحة','لغات','فنون وثقافة']]],
    health:[['serviceType','نوع الخدمة','Service',['استشارة','فحص','تشخيص','متابعة','طوارئ','وقاية']],['specialty','التخصص','Specialty',['عام','قلب','أطفال','نساء وولادة','جلدية','عيون']],['preference','التفضيل','Preference',['أقرب نتيجة','مواعيد متاحة','متخصص','مستشفى','عيادة','خدمة منزلية']]],
    commerce:[['shoppingMode','نوع التسوق','Shopping',['منتجات','متاجر محلية','عروض','مقارنة أسعار','بقالة','توصيل']],['budget','النطاق','Budget',['اقتصادي','متوسط','مميز','أفضل قيمة']],['delivery','التوصيل','Delivery',['استلام من المتجر','توصيل عادي','توصيل سريع','لا يهم']]],
    technology:[['techArea','المجال التقني','Technology',['إنترنت','اتصالات','أجهزة','برمجيات','ذكاء اصطناعي','أمن سيبراني']],['serviceMode','نوع الاستخدام','Use',['شراء','مقارنة','تعلم','إصلاح','دعم','اكتشاف']],['priority','الأولوية','Priority',['السعر','الأداء','السرعة','الأمان','التوافق']]],
    home:[['housing','نوع السكن','Housing',['إيجار','شراء','بيع','صيانة','أثاث','نقل']],['propertyType','نوع العقار','Property',['شقة','منزل','مكتب','محل','أرض','سكن طلاب']],['preference','التفضيل','Preference',['السعر','الموقع','المساحة','القرب من الخدمات','الأثاث']]],
    community:[['communityType','نوع الخدمة','Service',['الأسرة','الأطفال','كبار السن','منظمات محلية','تطوع','فعاليات']],['audience','الفئة','Audience',['فرد','أسرة','طفل','شاب','كبير سن','منظمة']],['priority','الأولوية','Priority',['قريب','موثوق','رسمي','مجاني','متاح الآن']]],
    global:[['globalTask','الهدف','Goal',['دول ومعلومات','ترجمة','عملة وصرف','حكومة','وثائق','فرص عالمية']],['sourceType','المصدر','Source',['رسمي','بيانات','أبحاث','دليل','خدمة']],['display','العرض','View',['أقرب','الأكثر صلة','الأحدث','الأكثر استخدامًا']]],
    travel:[['travelType','نوع الرحلة','Travel',['رحلة جوية','فندق','رحلة برية','تنقل محلي','تأشيرة','خطة سفر']],['tripStyle','نمط السفر','Style',['فردي','عائلي','أعمال','اقتصادي','مميز','مغامرة']],['preference','التفضيل','Preference',['السعر','السرعة','الموقع','الراحة','المرونة']]],
    safety:[['safetyType','نوع المساعدة','Safety',['طوارئ','شرطة','إسعاف','إطفاء','تنبيه','احتيال وحماية']],['urgency','الأولوية','Urgency',['عاجل','الآن','للمعلومات','للتخطيط']],['support','الدعم','Support',['رسمي','محلي','قنصلي','رقمي']]],
    daily:[['dailyType','الخدمة','Service',['موعد','تقويم','تذكير','أماكن قريبة','عروض محلية','خدمات منزلية']],['timing','الوقت','Timing',['الآن','اليوم','هذا الأسبوع','مرن']],['preference','التفضيل','Preference',['الأقرب','الأسرع','الأرخص','الأعلى تقييمًا']]],
    entertainment:[['entertainmentType','النوع','Type',['فعاليات','أفلام','موسيقى','رياضة','ثقافة','ألعاب']],['audience','الفئة','Audience',['عائلة','أطفال','شباب','بالغون','جميع الأعمار']],['preference','التفضيل','Preference',['قريب','اليوم','الأكثر شعبية','مجاني']]],
    environment:[['environmentType','الموضوع','Topic',['طقس','جودة الهواء','بيئة','استدامة','طاقة','طبيعة']],['view','العرض','View',['الآن','توقعات','تنبيهات','بيانات','إرشادات']],['priority','الأولوية','Priority',['قريب','دقيق','رسمي','محدث']]]
  };
  const SPECIAL_OPTION_RULES=[
    {re:/(job|jobs|career|freelanc|work)/i, groups:[['role','نوع الفرصة','Opportunity',['تقنية','تمويل','صحة','تعليم','هندسة','تسويق']],['employment','نوع التوظيف','Employment',['دوام كامل','دوام جزئي','عن بُعد','مستقل','عقد','تدريب']],['seniority','الخبرة','Seniority',['مبتدئ','متوسط','كبير','إدارة']]]},
    {re:/(hotel|accommodation|travel)/i, groups:[['stay','نوع الإقامة','Stay',['فندق','منتجع','شقة فندقية','نزل','إقامة أعمال','إقامة عائلية']],['rating','التقييم','Rating',['3 نجوم+','4 نجوم+','5 نجوم','الأعلى تقييمًا']],['amenities','المزايا','Amenities',['واي فاي','إفطار','مسبح','موقف سيارات','مكيف','مكتب أعمال']]]},
    {re:/(weather|climate|air-quality)/i, groups:[['forecast','الطقس','Forecast',['الحالة الآن','توقعات 24 ساعة','توقعات 7 أيام','توقعات 14 يومًا','تنبيهات','جودة الهواء']],['detail','التفاصيل','Detail',['درجة الحرارة','الأمطار','الرياح','الرطوبة','الرؤية','مؤشر الهواء']]]},
    {re:/(currency|exchange|finance|bank|money|wallet|payment|invoice|refund|billing)/i, groups:[['financeView','الخدمة المالية','Finance',['سعر الصرف','تحويل عملة','أسعار تاريخية','أسعار البنوك','مؤشرات الاقتصاد','المدفوعات']],['period','الفترة','Period',['اليوم','الأسبوع','الشهر','السنة','الأحدث']]]},
    {re:/(scholarship|education-scholarships)/i, groups:[['degree','الدرجة','Degree',['بكالوريوس','ماجستير','دكتوراه','زمالة','تبادل']],['funding','التمويل','Funding',['ممولة بالكامل','ممولة جزئيًا','رسوم دراسية','راتب شهري','سفر وسكن']],['field','المجال','Field',['علوم','تقنية','طب وصحة','أعمال','هندسة','إنسانيات']]]},
    {re:/(book|books|resources)/i, groups:[['bookTopic','مجال الكتاب','Topic',['أعمال','علوم','تقنية','تعليم','تاريخ','روايات']],['format','الصيغة','Format',['كتاب','كتاب إلكتروني','بحث','مرجع','مقال']],['languageChoice','اللغة','Language',['العربية','الإنجليزية','الفرنسية','الألمانية','الإسبانية','لغات أخرى']]]},
    {re:/(research|study|journal|publication|knowledge)/i, groups:[['researchType','نوع البحث','Research',['أبحاث','دراسات','مجلات','مؤتمرات','بيانات','مراجع']],['access','الوصول','Access',['مفتوح','كامل النص','ملخص','رسمي']],['sort','الترتيب','Sort',['الأحدث','الأكثر استشهادًا','الأكثر صلة','أبجدي']]]},
    {re:/(doctor|clinic|hospital|pharm|dental|medicine|health|care)/i, groups:COMMON_GROUPS.health},
    {re:/(government|visa|immigration|passport|document|embassy|consulate)/i, groups:[['govService','الإجراء','Procedure',['جواز سفر','تأشيرة','إقامة','وثائق مدنية','ضرائب','رخص وتصاريح']],['applicant','الفئة','Applicant',['فرد','عائلة','طالب','موظف','شركة']],['source','المصدر','Source',['بوابة حكومية','سفارة','قنصلية','دليل رسمي']]]},
    {re:/(emergency|crisis|disaster|fraud|scam|security|safety)/i, groups:COMMON_GROUPS.safety},
    {re:/(translate|translation|language)/i, groups:[['languageService','الخدمة','Service',['ترجمة نص','ترجمة مستند','ترجمة فورية','تفسير','تعلم لغة','مقارنة لغات']],['targetLanguage','اللغة','Language',['العربية','الإنجليزية','الفرنسية','الألمانية','الإسبانية','الصينية']]]}
  ];
  const SERVICE_EXECUTION_SCHEMAS={
    'global-weather':{kind:'weather',fields:['location','days'],defaults:{days:'7'}},
    'global-currency-exchange':{kind:'currency',fields:['base','quotes'],defaults:{base:'USD',quotes:'EUR,GBP,EGP,SAR,AED'}},
    'education-books-resources':{kind:'books',fields:['query','languageCode'],defaults:{languageCode:'en'}},
    'work-finance':{kind:'finance',fields:['country','indicator','date'],defaults:{country:'all',indicator:'NY.GDP.MKTP.CD'}},
    'education-education-scholarships':{kind:'scholarships',fields:['query','university','status'],defaults:{status:'open'}},
    'travel-hotels':{kind:'hotels',fields:['location','checkIn','checkOut','adults','country','currency'],defaults:{adults:'1',currency:'USD'}},
    'work-jobs':{kind:'jobs',fields:['query','location'],defaults:{}},
    'health-doctors':{kind:'places',fields:['location','radius','country'],defaults:{radius:'5000'}},
    'health-medicines-pharmacies':{kind:'places',fields:['location','radius','country'],defaults:{radius:'5000'}},
    'health-dental':{kind:'places',fields:['location','radius','country'],defaults:{radius:'5000'}},
    'safety-government':{kind:'official',fields:['country'],defaults:{}},
    'safety-visas-documents':{kind:'official',fields:['country'],defaults:{}},
    'travel-visas-immigration':{kind:'official',fields:['country'],defaults:{}},
    'education-research':{kind:'research',fields:['query'],defaults:{}},
    'education-knowledge-learning':{kind:'education',fields:['query','country'],defaults:{}},
    'education-courses-skills':{kind:'web',fields:['query','location'],defaults:{}},
    'education-technology':{kind:'web',fields:['query','location'],defaults:{}},
    'education-languages-translation':{kind:'web',fields:['query','location'],defaults:{}},
    'safety-emergency-assistance':{kind:'emergency',fields:['query'],defaults:{}},
    'safety-crisis-disaster-assistance':{kind:'emergency',fields:['query'],defaults:{}}
  };
  function pickOptionGroups(s){
    const attempted=Object.prototype.hasOwnProperty.call(dynamicOptionRegistry,s.id);
    const dynamic=dynamicOptionRegistry[s.id];
    if(dynamic&&Array.isArray(dynamic.optionGroups)) return dynamic.optionGroups;
    if(attempted && dynamic===null) return [];
    const catalog=window.OneWorldServiceOptionCatalogV2?.profiles?.[s.id];
    if(Array.isArray(catalog)&&catalog.length) return catalog;
    const specific=SPECIAL_OPTION_RULES.find(r=>r.re.test(String(s.id||'')));
    if(specific) return specific.groups.map(g=>({key:g[0],label:{ar:g[1],en:g[2]},multiple:false,choices:g[3].map(x=>({value:x,en:x,ar:x}))}));
    const d=domainOf(s); return (COMMON_GROUPS[d[0]]||COMMON_GROUPS.global).map(g=>({key:g[0],label:{ar:g[1],en:g[2]},multiple:false,choices:g[3].map(x=>({value:x,en:x,ar:x}))}));
  }
  function optionLabel(item){return Array.isArray(item)?(lang()==='ar'?item[1]:item[2]):item}
    function buildOptionGroups(s){
    const base=pickOptionGroups(s);
    const projected=window.OneWorldExperienceQuality?.projectGroups?.(s.id,base);
    const groups=Array.isArray(projected)&&projected.length?projected:base;
    const l=lang();
    return groups.map(g=>{
      const key=g.key||'choice';
      const ar=window.OneWorldExperienceQuality?.labelForGroup?.(g,'ar')||g.label?.ar||g.key;
      const en=window.OneWorldExperienceQuality?.labelForGroup?.(g,'en')||g.label?.en||g.key;
      const multiple=Boolean(g.multiple);
      const choices=g.choices||[];
      return `<section class="ow11-option-group" data-group-key="${esc(key)}"><div class="ow11-option-group-title">${esc(l==='ar'?ar:en)}${multiple?' <small>('+esc(l==='ar'?'متعدد':'multiple')+')</small>':''}</div><div class="ow11-option-grid">${choices.map((c,i)=>{const value=c.value||c.en||c.ar||'';const label=window.OneWorldExperienceQuality?.labelForValue?.(c,l)||value;return `<button type="button" class="ow11-option-chip ${!multiple&&i===0?'selected':''}" data-option-group="${esc(key)}" data-option-value="${esc(value)}" data-option-multiple="${multiple?'true':'false'}">${esc(label)}</button>`}).join('')}</div></section>`;
    }).join('');
  }

  function buildLocationControls(){
    const opts=COUNTRY_OPTIONS.map(c=>`<option value="${c[0]}">${esc(lang()==='ar'?c[1]:c[2])}</option>`).join('');
    return `<div class="ow11-location-box"><div class="ow11-option-group-title">${lang()==='ar'?'الموقع — اختياري':'Location — optional'}</div><div class="ow11-form-grid"><label class="ow11-form-field"><span>${lang()==='ar'?'الدولة':'Country'}</span><select id="svc-country"><option value="">${lang()==='ar'?'كل الدول':'All countries'}</option>${opts}</select></label><label class="ow11-form-field"><span>${lang()==='ar'?'المدينة':'City'}</span><input id="svc-city" type="text" placeholder="${lang()==='ar'?'اختياري':'Optional'}" /></label></div></div>`;
  }
  function buildSpecialControls(s){
    if(s.id==='global-currency-exchange'){
      return `<section class="ow11-option-group" data-special="currency"><div class="ow11-option-group-title">${lang()==='ar'?'العملة الأساسية':'Base currency'}</div><div class="ow11-option-grid">${money.map((c,i)=>`<button type="button" class="ow11-option-chip ${i===0?'selected':''}" data-currency-base="${c}">${c}</button>`).join('')}</div><div class="ow11-option-group-title">${lang()==='ar'?'العملات المقابلة':'Quote currencies'}</div><div class="ow11-option-grid">${money.map((c,i)=>`<button type="button" class="ow11-option-chip ${i>0?'selected':''}" data-currency-quote="${c}">${c}</button>`).join('')}</div></section>`;
    }
    if(s.id==='travel-hotels'){
      return `<section class="ow11-option-group"><div class="ow11-option-group-title">${lang()==='ar'?'تواريخ وإشغال':'Dates & occupancy'}</div><div class="ow11-form-grid"><label class="ow11-form-field"><span>${lang()==='ar'?'الدخول':'Check-in'}</span><input id="svc-checkIn" type="date" /></label><label class="ow11-form-field"><span>${lang()==='ar'?'الخروج':'Check-out'}</span><input id="svc-checkOut" type="date" /></label><label class="ow11-form-field"><span>${lang()==='ar'?'عدد البالغين':'Adults'}</span><select id="svc-adults"><option>1</option><option>2</option><option>3</option><option>4</option><option>5+</option></select></label></div></section>`;
    }
    return '';
  }
  function structuredLabel(key){
    const labels={
      origin:['المغادرة','Origin'],destination:['الوجهة','Destination'],tripType:['نوع الرحلة','Trip type'],departureDate:['تاريخ المغادرة','Departure date'],returnDate:['تاريخ العودة','Return date'],passengers:['المسافرون','Passengers'],cabinClass:['درجة السفر','Cabin class'],stops:['التوقفات','Stops'],currency:['العملة','Currency'],country:['الدولة','Country'],checkIn:['تسجيل الدخول','Check-in'],checkOut:['تسجيل الخروج','Check-out'],rooms:['الغرف','Rooms'],adults:['البالغون','Adults'],children:['الأطفال','Children'],query:['البحث','Search query'],location:['الموقع','Location'],language:['اللغة','Language'],appointmentDate:['موعد الخدمة','Appointment date'],insurance:['التأمين','Insurance']
    }; return labels[key]||[key,key];
  }
  function buildStructuredControls(exp){
    const fields=Array.isArray(exp?.contract?.structuredInputs)?exp.contract.structuredInputs:[];
    if(!fields.length) return '';
    return `<section class="ow11-experience-structured"><div class="ow11-option-group-title">${lang()==='ar'?'المدخلات المنظمة':'Structured inputs'}</div><div class="ow11-form-grid">${fields.map(f=>{const key=typeof f==='string'?f:f?.key;if(!key)return '';const [ar,en]=structuredLabel(key);const type=/date/i.test(key)?'date':/passenger|rooms|adults|children/i.test(key)?'number':'text';const id='svc-structured-'+key.replace(/[^a-zA-Z0-9_-]/g,'-');return `<label class="ow11-form-field"><span>${esc(lang()==='ar'?ar:en)}</span><input id="${esc(id)}" data-structured-field="${esc(key)}" type="${type}" ${type==='number'?'min="0"':''} /></label>`}).join('')}</div></section>`;
  }
  function buildExperienceMeta(exp){
    if(!exp)return '';
    const c=exp.contract||{}; const r=exp.runtime||{}; const p=exp.provider||{}; const t=exp.trust||{};
    const arr=(v)=>Array.isArray(v)?v.filter(Boolean):[];
    const pill=(label,value)=>value?`<span class="ow11-experience-pill"><b>${esc(label)}</b> ${esc(value)}</span>`:'';
    return `<section class="ow11-experience-meta"><div class="ow11-option-group-title">${lang()==='ar'?'حالة تجربة الخدمة':'Service experience state'}</div><div class="ow11-experience-pills">${pill(lang()==='ar'?'التنفيذ':'Execution',r.executionState)}${pill(lang()==='ar'?'المزود':'Provider',p.provider||p.family||'—')}${pill(lang()==='ar'?'القدرة':'Capability',p.capabilityMode||'—')}${pill(lang()==='ar'?'الإجراء':'Action',p.action||'—')}</div><div class="ow11-experience-meta-grid"><div><strong>${lang()==='ar'?'الإجراءات':'Actions'}</strong><span>${esc(arr(c.actions).join(' · ')||'—')}</span></div><div><strong>${lang()==='ar'?'المتطلبات الشرطية':'Conditional inputs'}</strong><span>${esc(arr(c.conditionalInputs).join(' · ')||'—')}</span></div><div><strong>${lang()==='ar'?'التأهيل':'Qualification'}</strong><span>${esc(JSON.stringify(c.qualificationRules||[])==='[]'?'—':JSON.stringify(c.qualificationRules))}</span></div><div><strong>${lang()==='ar'?'الموقع':'Location'}</strong><span>${esc(arr(c.locationRequirements).join(' · ')||'—')}</span></div><div><strong>${lang()==='ar'?'المعاملات':'Transaction'}</strong><span>${esc(c.transactionPolicy?.transactionalActions||'CONDITIONAL')}</span></div><div><strong>${lang()==='ar'?'الثقة والمصدر':'Trust / source'}</strong><span>${esc(`source:${Boolean(t.sourceRequired)} · freshness:${Boolean(t.freshnessRequired)}`)}</span></div></div></section>`;
  }
    function buildServiceForm(s){
    const exp=dynamicOptionRegistry[s.id];
    const structured=window.OneWorldExperienceQuality?.renderStructuredInputs?.(s,exp,lang())||'';
    return `<div class="ow11-guided-note">${lang()==='ar'?'هذه تجربة الخدمة الخاصة بهذا المجال. الخيارات والمدخلات مرتبطة بعقد الخدمة وليست بخيارات عامة من مجال آخر.':'This is the service-specific experience. Options and inputs are governed by the service contract, not generic options from another domain.'}</div>${structured}${buildSpecialControls(s)}${buildOptionGroups(s)}${buildLocationControls(s)}`;
  }

  function selectedOptions(){
    const selected={};
    $$('.ow11-option-chip.selected').forEach(b=>{
      const key=b.dataset.optionGroup||'choice';
      if(!selected[key]) selected[key]=[];
      selected[key].push(b.dataset.optionValue||b.textContent.trim());
    });
    return selected;
  }
  function queryFromForm(s){
    const selected=selectedOptions();
    const values={};
    const parts=Object.values(selected).flat();
    if(parts.length) values.query=parts.join(' · ');
    const city=$('#svc-city')?.value?.trim()||'';
    const country=$('#svc-country')?.value||'';
    if(city) values.location=city;
    if(country) values.country=country;

    if(s.id==='global-weather'){
      const forecast=(selected.forecast||[])[0]||'';
      const days=/14/.test(forecast)?14:/7/.test(forecast)?7:/24/.test(forecast)?1:0;
      values.location=city;
      if(country) values.country=country;
      if(days) values.days=String(days);
    }
    if(s.id==='travel-hotels'){
      values.location=city; values.country=country;
      values.checkIn=$('#svc-checkIn')?.value||'';
      values.checkOut=$('#svc-checkOut')?.value||'';
      values.adults=$('#svc-adults')?.value||'1';
      values.currency=localStorage.getItem('one_world_currency')||'USD';
    }
    if(s.id==='global-currency-exchange'){
      values.base=$('.ow11-option-chip.selected[data-currency-base]')?.dataset.currencyBase||localStorage.getItem('one_world_currency')||'USD';
      values.quotes=$$('.ow11-option-chip.selected[data-currency-quote]').map(b=>b.dataset.currencyQuote).join(',')||money.join(',');
      delete values.location; delete values.country;
    }
    if(['health-doctors','health-medicines-pharmacies','health-dental'].includes(s.id)){
      values.radius='5000';
    }
    if(['safety-government','safety-visas-documents','travel-visas-immigration'].includes(s.id) && !values.country){
      values.country=country;
    }
    $$('[data-structured-field]').forEach(el=>{const v=el.value?.trim?.()||'';if(v)values[el.dataset.structuredField]=v;});
    return values;
  }
  function serviceEndpoint(id,v){
    const p=new URLSearchParams({service:id,lang:lang(),limit:'8',offset:'0'});
    for(const [k,val] of Object.entries(v)){if(!val)continue;if(k==='extra')continue;if(k==='location')p.set('location',val);else if(k==='country')p.set('country',val);else if(k==='query')p.set('q',val);else p.set(k,val)}
    return '/api/service-action?'+p.toString();
  }
  function resultImage(item){return item?.image||item?.imageUrl||item?.thumbnail||item?.photo||item?.photos?.[0]?.url||''}
  function renderServiceResults(container,items){
    if(!items.length){container.innerHTML='<div class="ow11-result">'+(lang()==='ar'?'تم تشغيل الخدمة، لكن لا توجد نتائج مباشرة الآن. جرّب تغيير الخيارات أو الموقع.':'The service ran, but there are no live results right now. Try different options or a different location.')+'</div>';return}
    const rows=items.map((x,i)=>{const title=x.name||x.title||x.name_en||x.provider||x.school||x.university||'Result';const meta=x.address||x.city||x.location||x.country||x.category||x.description||x.status||'';const src=x.website||x.url||x.source||x.datasource?.url||'';const img=resultImage(x);const save=`<button class="ow11-secondary ow11-save-result" data-result-index="${i}">${lang()==='ar'?'حفظ':'Save'}</button>`;const open=src?`<a class="ow11-primary" href="${esc(src)}" target="_blank" rel="noopener">${lang()==='ar'?'فتح المصدر':'Open source'}</a>`:'';return `<article class="ow11-result ow11-runtime-result"><div class="ow11-result-media">${img?`<img src="${esc(img)}" alt="" loading="lazy">`:`<div class="fallback">${i+1}</div>`}</div><div class="ow11-result-body"><strong>${esc(title)}</strong><span>${esc(meta)}</span><div class="ow11-result-actions">${save}${open}</div></div></article>`}).join('');container.innerHTML='<div class="ow11-result-list">'+rows+'</div>';$$('.ow11-save-result',container).forEach(b=>b.onclick=()=>{const idx=Number(b.dataset.resultIndex);const value=items[idx];const saved=JSON.parse(localStorage.getItem('one_world_saved_results')||'[]');saved.unshift({savedAt:new Date().toISOString(),result:value});localStorage.setItem('one_world_saved_results',JSON.stringify(saved.slice(0,100)));b.textContent=lang()==='ar'?'تم الحفظ':'Saved'})}
  async function executeService(s){
    const out=$('#svcResults');
    const values=queryFromForm(s);
    out.innerHTML='<div class="ow11-result">'+(lang()==='ar'?'جارٍ تشغيل الخدمة بالاختيارات التي حددتها…':'Running the service with your selected options…')+'</div>';
    try{const d=await jget(serviceEndpoint(s.id,values),{timeout:12000});const items=Array.isArray(d.results)?d.results:(Array.isArray(d.data)?d.data:(Array.isArray(d.items)?d.items:[]));const state=d.capability||statusOf(s)[0];const provider=d.provider||'';const header=`<div class="ow11-result"><strong>${esc(state)}</strong>${provider?`<span>${esc(provider)}</span>`:''}</div>`;out.innerHTML=header;const list=document.createElement('div');out.appendChild(list);renderServiceResults(list,items);const more=Boolean(d.hasMore||d.nextOffset!=null||d.nextCursor);if(more){const btn=document.createElement('button');btn.className='ow11-secondary';btn.textContent=lang()==='ar'?'المزيد':'Load more';btn.onclick=async()=>{btn.disabled=true;btn.textContent=lang()==='ar'?'جارٍ التحميل…':'Loading…';try{const nextParams=new URLSearchParams(serviceEndpoint(s.id,values).split('?')[1]);if(d.nextOffset!=null)nextParams.set('offset',String(d.nextOffset));if(d.nextCursor)nextParams.set('cursor',String(d.nextCursor));const nd=await jget('/api/service-action?'+nextParams.toString(),{timeout:12000});const moreItems=Array.isArray(nd.results)?nd.results:(Array.isArray(nd.data)?nd.data:[]);const temp=document.createElement('div');renderServiceResults(temp,moreItems);list.insertAdjacentHTML('beforeend',temp.innerHTML);btn.remove()}catch(e){btn.disabled=false;btn.textContent=lang()==='ar'?'المزيد':'Load more';out.insertAdjacentHTML('beforeend',`<div class="ow11-result">${esc(e.message)}</div>`)}};out.appendChild(btn)}}catch(e){out.innerHTML=`<div class="ow11-result">${esc(e.message)}</div>`}}
  function wireServiceChoices(){
    $$('.ow11-option-chip').forEach(b=>b.addEventListener('click',()=>{
      if(b.dataset.currencyBase){$$('[data-currency-base]').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');return}
      if(b.dataset.currencyQuote){b.classList.toggle('selected');return}
      const key=b.dataset.optionGroup;
      const multiple=b.dataset.optionMultiple==='true';
      if(multiple){ b.classList.toggle('selected'); return; }
      $$('.ow11-option-chip').filter(x=>x.dataset.optionGroup===key).forEach(x=>x.classList.remove('selected'));
      b.classList.add('selected');
    }));
  }
  async function openService(id){
    const s=services.find(x=>x.id===id);if(!s)return;
    try{await loadDynamicServiceOptions(id)}catch(e){dynamicOptionRegistry[id]=null;}
    const d=domainOf(s),[st,cl]=statusOf(s);
    modal(`<button class="ow11-modal-close" type="button">×</button><div class="ow11-eyebrow" data-service-id="${esc(s.id)}">${esc(domainLabel(d))}</div><h2>${esc(currentServiceField(s,'name')||s.name)}</h2><p>${esc(currentServiceField(s,'description')||s.description)}</p><div class="ow11-status ${cl}">${st}</div><div class="ow11-guided-title">${lang()==='ar'?'اختر ما يناسبك':'Choose what you want'}</div><div class="ow11-form-grid ow11-service-options">${buildServiceForm(s)}</div><div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="ow11-primary" id="svcRun">${st==='LIVE'||st==='LIVE_DATA'||st==='LIVE_PLATFORM'?(lang()==='ar'?'تشغيل الخدمة':'Run service'):(lang()==='ar'?'عرض الخدمة':'Explore service')}</button></div><div id="svcResults"></div>`);
    wireServiceChoices();
    $('#svcRun').onclick=async()=>{const h=JSON.parse(localStorage.getItem('one_world_service_history')||'[]');h.unshift({id:s.id,at:new Date().toISOString(),inputs:queryFromForm(s)});localStorage.setItem('one_world_service_history',JSON.stringify(h.slice(0,100)));await executeService(s)};
  }
  async function refreshLive(){try{const d=await jget('/api/platform/live',{cache:'no-store'});$('#statusBadge').textContent=lang()==='ar'?'متصل':'Connected';$('#statusBadge').style.color='var(--good)';$('#footerStatus').textContent=(d.services??services.length)+' services · '+(d.languages??13)+' languages';}catch{$('#statusBadge').textContent=lang()==='ar'?'محدود':'Limited';$('#footerStatus').textContent=lang()==='ar'?'الاتصال محدود':'Connection limited'} }
  function openInfo(title,body){modal(`<button class="ow11-modal-close" type="button">×</button><div class="ow11-eyebrow">ONE WORLD MATRIX</div><h2>${esc(title)}</h2><p>${esc(body)}</p>`)}
  function wire(){ $$('.ow11-nav button,[data-target]').forEach(b=>b.onclick=()=>{scrollTo(b.dataset.target);$('#mobileDrawer').hidden=true});$('#menuBtn').onclick=()=>$('#mobileDrawer').hidden=!$('#mobileDrawer').hidden;$('#accountBtn').onclick=openAccount;$('#businessBtn').onclick=openBusiness;$('#languageBtn').onclick=openLanguage;$('#currencyBtn').onclick=openCurrency;$('#drawerAccount').onclick=openAccount;$('#drawerLanguage').onclick=openLanguage;$('#drawerCurrency').onclick=openCurrency;$('#panelAccount').onclick=openAccount;$('#footerAccount').onclick=openAccount;$('#footerLanguage').onclick=openLanguage;$('#footerContact').onclick=()=>openInfo(lang()==='ar'?'تواصل معنا':'Contact us',lang()==='ar'?'تواصل مع One World Matrix للدعم والاستفسارات.':'Contact One World Matrix for support and enquiries.');$('#footerSecurity').onclick=()=>openInfo(lang()==='ar'?'مركز الأمان':'Security Center',lang()==='ar'?'إرشادات الأمان وحماية الحسابات والبلاغات الرقمية.':'Security guidance, account protection and digital reporting.');$('#footerComplaints').onclick=()=>openInfo(lang()==='ar'?'الشكاوى والبلاغات':'Complaints & Reports',lang()==='ar'?'أرسل شكوى أو بلاغًا لمراجعته داخل المنصة.':'Submit a complaint or report for review inside One World.');$('#footerPrivacy').onclick=()=>openInfo(lang()==='ar'?'الخصوصية والحماية':'Privacy & Protection',lang()==='ar'?'معلومات التحكم في الخصوصية وحماية البيانات.':'Privacy controls and data protection information.');$('#businessOpen').onclick=openBusiness;$('#heroExplore').onclick=()=>scrollTo('servicesSection');$('#heroSearch').onclick=()=>{scrollTo('searchSection');setTimeout(()=>$('#globalSearch').focus(),350)};$('#searchBtn').onclick=search;$('#globalSearch').addEventListener('keydown',e=>{if(e.key==='Enter')search()});$('#refreshLive').onclick=()=>{renderLive();refreshLive()};$('#allServicesBtn').onclick=()=>renderDomainRows(null)}
  function renderAll(){renderStaticI18n();renderDomainRail();renderDomainRows(null);renderLive();renderBusiness();$$('.currency-code').forEach(x=>x.textContent=localStorage.getItem('one_world_currency')||'USD');$$('.lang-code').forEach(x=>x.textContent=lang().toUpperCase())}
  async function boot(){wire();renderAll();loadVisualRegistry().catch(()=>{});setTimeout(()=>{jget('/data/launch-capabilities.json?v=1',{cache:'no-store',timeout:4000}).then(d=>{capabilityRegistry=d;renderStaticI18n();renderDomainRail();renderDomainRows(null);renderLive();refreshLive().catch(()=>{})}).catch(()=>{});},0);window.addEventListener('oneworld:language-changed',()=>{renderAll();refreshLive().catch(()=>{})});window.addEventListener('online',()=>{renderAll();refreshLive().catch(()=>{})});window.addEventListener('offline',()=>{const b=$('#statusBadge');if(b)b.textContent=lang()==='ar'?'غير متصل':'Offline';});}
  document.addEventListener('DOMContentLoaded',boot);
})();
