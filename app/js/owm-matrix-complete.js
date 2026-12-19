(function(){
 "use strict";
 if(window.__OWM_MATRIX_COMPLETE__) return;
 window.__OWM_MATRIX_COMPLETE__=true;

 const routes=[
  ["الرئيسية","index.html","⌂"],
  ["استكشاف المجالات","discover.html","◈"],
  ["كتالوج الخدمات","services.html","▦"],
  ["البحث العالمي","search.html","⌕"],
  ["One World AI","ai.html","✦"],
  ["السوق","marketplace.html","◇"],
  ["الطلبات والحجوزات","orders.html","▤"],
  ["المحفظة","money.html","◉"],
  ["الحساب والأمان","account.html","◎"],
  ["الملف الشخصي","member.html","♙"],
  ["بوابة المزودين","provider.html","◆"],
  ["مساحة العمل والشركات","workspace.html","▣"],
  ["الدعم والنزاعات","support.html","?"]
 ];

 const domains=[
  ["✈️","السفر والطيران","رحلات، تذاكر، تنقل وإقامة","services.html"],
  ["♥","الصحة والطب","خدمات صحية ومقدمو رعاية","services.html"],
  ["⌂","العقارات والإنشاءات","عقارات وصيانة ومقاولات","services.html"],
  ["▣","التقنية والذكاء","برمجيات وحلول رقمية وتقنية","services.html"],
  ["▤","التجارة والتسوق","منتجات ومتاجر وخدمات بيع","services.html"],
  ["▥","المال والمدفوعات","خدمات مالية وخطط واشتراكات","money.html"],
  ["▧","الأعمال والشركات","تأسيس وإدارة وخدمات أعمال","workspace.html"],
  ["♜","التعليم والتدريب","تعليم ومهارات وفرص تدريب","services.html"],
  ["☷","الطعام والتوصيل","مطاعم وطلبات وتوصيل","services.html"],
  ["⚙","الخدمات المهنية","استشارات وخدمات متخصصة","services.html"],
  ["🚘","النقل والمركبات","نقل ومركبات وخدمات مساندة","services.html"],
  ["◉","الفعاليات والإعلام","فعاليات ومحتوى وإنتاج","services.html"],
  ["🌐","الخدمات العامة","خدمات متنوعة عبر المنصة","services.html"]
 ];

 const features=[
  ["✦","One World AI","مساعد ذكي للبحث عن الخدمات وتوجيه المستخدم إلى المسار المناسب.","ai.html","افتح المساعد"],
  ["▤","الطلبات والحجوزات","متابعة الطلبات والحجوزات وحالات التنفيذ من مكان واحد.","orders.html","إدارة الطلبات"],
  ["◆","بوابة مزودي الخدمات","إدارة ملفات الأعمال والعروض والخدمات المقدمة.","provider.html","بوابة المزود"],
  ["▣","مساحة الشركات","مساحة عمل للشركات والفرق وإدارة النشاط.","workspace.html","افتح مساحة العمل"],
  ["◉","المحفظة والخطط","عرض أدوات الحساب والخطط وحالة خدمات الدفع المتاحة.","money.html","عرض المحفظة"],
  ["◎","الحساب والأمان","إدارة الملف الشخصي والجلسات وإعدادات الحساب.","account.html","إدارة الحساب"]
 ];

 const path=location.pathname.split("/").pop()||"index.html";
 const isHome=path==="index.html"||path==="";
 const current=routes.find(r=>r[1]===path);

 function el(tag,cls,html){
  const n=document.createElement(tag);
  if(cls)n.className=cls;
  if(html!==undefined)n.innerHTML=html;
  return n;
 }
 function link(item){
  return '<a href="'+item[1]+'"><span>'+item[2]+'</span> '+item[0]+'</a>';
 }
 function createHeader(){
  const header=el("header","owm-header");
  header.innerHTML=`
   <div class="owm-wrap owm-header-inner">
    <a class="owm-brand" href="index.html">
     <span class="owm-logo">◎</span>
     <span class="owm-brand-name">ONE WORLD<span>MATRIX</span></span>
    </a>
    <nav class="owm-nav" aria-label="التنقل الرئيسي">
     ${routes.slice(0,7).map(r=>`<a class="${r[1]===path?'active':''}" href="${r[1]}">${r[0]}</a>`).join("")}
    </nav>
    <div class="owm-header-actions">
     <a class="desktop-only" href="search.html">⌕ البحث</a>
     <a class="desktop-only" href="account.html">♙ الحساب</a>
     <button class="owm-icon-btn owm-menu-toggle" aria-label="فتح القائمة">☰</button>
    </div>
   </div>`;
  return header;
 }
 function createDrawer(){
  const overlay=el("div","owm-overlay");
  const drawer=el("aside","owm-drawer");
  drawer.innerHTML=`
   <div class="owm-drawer-head">
    <strong>ONE WORLD MATRIX</strong>
    <button class="owm-icon-btn owm-close" aria-label="إغلاق">✕</button>
   </div>
   <p style="color:#24e4ed">مساحة العمل العالمية</p>
   ${routes.map(r=>`<a href="${r[1]}">${r[0]} <small>${r[2]}</small></a>`).join("")}`;
  document.body.append(overlay,drawer);
  const open=()=>{drawer.classList.add("open");overlay.style.display="block";document.body.style.overflow="hidden"};
  const close=()=>{drawer.classList.remove("open");overlay.style.display="none";document.body.style.overflow=""};
  header.querySelector(".owm-menu-toggle").addEventListener("click",open);
  drawer.querySelector(".owm-close").addEventListener("click",close);
  overlay.addEventListener("click",close);
 }
 function createMobileNav(){
  const nav=el("nav","owm-mobile-nav");
  const items=[
   ["الرئيسية","index.html","⌂"],
   ["الخدمات","services.html","◈"],
   ["AI","ai.html","✦"],
   ["الطلبات","orders.html","▤"],
   ["حسابي","account.html","♙"]
  ];
  nav.innerHTML=items.map(i=>`<a class="${i[1]===path?'active':''}" href="${i[1]}"><span>${i[2]}</span>${i[0]}</a>`).join("");
  document.body.append(nav);
 }
 function createHome(){
  const main=el("main","owm-wrap");
  main.innerHTML=`
   <section class="owm-hero">
    <div class="owm-hero-content">
     <div class="owm-eyebrow">ONE WORLD MATRIX · GLOBAL SERVICES & OPPORTUNITIES</div>
     <h1>One World Matrix</h1>
     <h2>منصة عالمية شاملة للخدمات والفرص</h2>
     <p>اكتشف الخدمات، قارن الخيارات، تواصل مع مزودي الخدمات، وأدر أعمالك وطلباتك من منصة واحدة.</p>
     <form class="owm-search" id="owmGlobalSearch">
      <input id="owmSearchInput" type="search" placeholder="ابحث عن خدمة أو مجال أو فرصة..." aria-label="البحث العالمي">
      <button type="submit">⌕ ابحث</button>
     </form>
     <div class="owm-quick-links">
      <a class="owm-pill" href="services.html">▦ كتالوج الخدمات</a>
      <a class="owm-pill" href="discover.html">◈ استكشاف المجالات</a>
      <a class="owm-pill" href="provider.html">◆ انضم كمزود خدمة</a>
      <a class="owm-pill" href="workspace.html">▣ مساحة الشركات</a>
     </div>
    </div>
   </section>

   <section class="owm-stats" aria-label="مكونات المنصة">
    <div class="owm-stat"><strong>13</strong><span>مجالاً رئيسياً</span></div>
    <div class="owm-stat"><strong>620</strong><span>خدمة في الكتالوج</span></div>
    <div class="owm-stat"><strong>Global</strong><span>رؤية متعددة الأسواق</span></div>
    <div class="owm-stat"><strong>One</strong><span>منصة موحدة</span></div>
   </section>

   <section class="owm-section">
    <div class="owm-section-head">
     <div><h2>استكشف المجالات</h2><p>مجالات متنوعة ضمن تجربة واحدة</p></div>
     <a class="owm-link" href="discover.html">عرض المجالات ←</a>
    </div>
    <div class="owm-grid" id="owmDomains">
     ${domains.map(d=>`
      <a class="owm-domain" href="${d[3]}">
       <div class="owm-domain-icon">${d[0]}</div>
       <h3>${d[1]}</h3><p>${d[2]}</p>
      </a>`).join("")}
    </div>
   </section>

   <section class="owm-section">
    <div class="owm-section-head">
     <div><h2>منظومة خدمات المنصة</h2><p>مساحات متصلة للمستخدمين والشركات ومقدمي الخدمات</p></div>
    </div>
    <div class="owm-feature-grid">
     ${features.map(f=>`
      <article class="owm-feature">
       <div class="owm-feature-icon">${f[0]}</div>
       <h3>${f[1]}</h3><p>${f[2]}</p>
       <a href="${f[3]}">${f[4]} ←</a>
      </article>`).join("")}
    </div>
   </section>

   <section class="owm-section owm-ai">
    <div>
     <div class="owm-eyebrow">ONE WORLD AI</div>
     <h2>ابدأ من هدفك، ودع المنصة تساعدك في الوصول إلى الخدمة المناسبة</h2>
     <p>اكتب ما تبحث عنه للوصول إلى مجال الخدمة أو صفحة البحث والمساعد الذكي.</p>
     <a class="owm-btn" href="ai.html">افتح المساعد الذكي ←</a>
     <a class="owm-btn secondary" href="search.html">البحث العالمي</a>
    </div>
    <div class="owm-ai-symbol">✦</div>
   </section>

   <section class="owm-section">
    <div class="owm-section-head">
     <div><h2>ابدأ باستخدام المنصة</h2><p>اختر المساحة المناسبة لنشاطك</p></div>
    </div>
    <div class="owm-feature-grid">
     <article class="owm-feature"><div class="owm-feature-icon">♙</div><h3>الأفراد</h3><p>اكتشف الخدمات وأدر حسابك وطلباتك.</p><a href="account.html">حساب المستخدم ←</a></article>
     <article class="owm-feature"><div class="owm-feature-icon">◆</div><h3>مزودو الخدمات</h3><p>اعرض خدماتك وتابع نشاطك التجاري.</p><a href="provider.html">بوابة المزودين ←</a></article>
     <article class="owm-feature"><div class="owm-feature-icon">▣</div><h3>الشركات</h3><p>إدارة مساحة العمل والخدمات المؤسسية.</p><a href="workspace.html">مساحة الشركات ←</a></article>
    </div>
   </section>
  `;
  main.querySelector("#owmGlobalSearch").addEventListener("submit",e=>{
   e.preventDefault();
   const q=main.querySelector("#owmSearchInput").value.trim();
   if(q) location.href="search.html?q="+encodeURIComponent(q);
   else location.href="search.html";
  });
  return main;
 }
 function createFooter(){
  const f=el("footer","owm-footer");
  f.innerHTML=`
   <div class="owm-wrap owm-footer-grid">
    <div><a class="owm-brand" href="index.html"><span class="owm-logo">◎</span><span class="owm-brand-name">ONE WORLD<span>MATRIX</span></span></a><p>منصة عالمية للخدمات والفرص والأعمال.</p></div>
    <div><h3>استكشف</h3><a href="discover.html">المجالات</a><a href="services.html">الخدمات</a><a href="search.html">البحث</a></div>
    <div><h3>مساحات العمل</h3><a href="provider.html">المزودون</a><a href="workspace.html">الشركات</a><a href="ai.html">One World AI</a></div>
    <div><h3>الحساب والدعم</h3><a href="account.html">الحساب</a><a href="orders.html">الطلبات</a><a href="money.html">المحفظة</a><a href="support.html">الدعم</a></div>
   </div>
   <div class="owm-wrap" style="border-top:1px solid rgba(92,177,255,.15);margin-top:25px;padding-top:18px;color:#8298b6;font-size:12px">© One World Matrix · Global Platform</div>`;
  return f;
 }
 function decorateExistingPage(){
  document.body.classList.add("owm-redesigned-page");
  const main=document.querySelector("main")||document.querySelector(".main-content")||document.querySelector(".container");
  if(main)main.classList.add("owm-page-shell");
 }
 const header=createHeader();
 document.body.prepend(header);
 createDrawer();
 createMobileNav();

 if(isHome){
  const oldMain=document.querySelector("main");
  const newMain=createHome();
  if(oldMain){
   oldMain.replaceWith(newMain);
  }else{
   const first=document.body.querySelector("section,.container,.content,footer");
   if(first)first.before(newMain);else document.body.append(newMain);
  }
  const oldFooter=document.querySelector("footer");
  if(oldFooter)oldFooter.remove();
  document.body.append(createFooter());
 }else{
  decorateExistingPage();
  const pageTitle=document.querySelector("h1");
  if(pageTitle){
   const breadcrumb=document.createElement("div");
   breadcrumb.style.cssText="color:#24e4ed;font-size:13px;margin:18px 0";
   breadcrumb.textContent="ONE WORLD MATRIX  /  "+(current?current[0]:"مساحة المنصة");
   pageTitle.before(breadcrumb);
  }
 }
})();
