(() => {
  "use strict";
  if (window.__OWM_NEW_HOME__) return;
  window.__OWM_NEW_HOME__ = true;

  const oldAnchors = [...document.querySelectorAll("a[href]")].map(a => ({
    label: (a.innerText || a.textContent || "").trim().replace(/\s+/g," "),
    href: a.getAttribute("href") || ""
  })).filter(x => x.label && x.href && !x.href.startsWith("#") && !x.href.startsWith("javascript:"));

  const unique = [];
  const seen = new Set();
  for (const item of oldAnchors) {
    const key = item.label.toLowerCase() + "|" + item.href;
    if (!seen.has(key)) { seen.add(key); unique.push(item); }
  }

  const findLink = (words, fallback) => {
    const found = unique.find(x => words.some(w => x.label.toLowerCase().includes(w.toLowerCase())));
    return found ? found.href : fallback;
  };

  const routes = {
    home: "index.html",
    domains: findLink(["استكشاف المجالات","المجالات","domains"], "domains.html"),
    services: findLink(["كتالوج الخدمات","الخدمات","services"], "services.html"),
    search: findLink(["البحث العالمي","البحث","search"], "search.html"),
    ai: findLink(["one world ai","الذكاء الاصطناعي","المساعد الذكي"], "ai.html"),
    market: findLink(["السوق","marketplace"], "marketplace.html"),
    orders: findLink(["الطلبات والحجوزات","الطلبات","orders"], "orders.html"),
    providers: findLink(["بوابة المزودين","المزودين","providers"], "provider.html"),
    workspace: findLink(["مساحة العمل","الشركات","workspace"], "workspace.html"),
    account: findLink(["الحساب والأمان","الحساب","account"], "account.html")
  };

  const domains = [
    ["السفر والطيران","رحلات، تذاكر، إقامة وتنقل","✈"],
    ["الصحة والطب","الرعاية الصحية ومقدمو الخدمات الطبية","✚"],
    ["العقارات والإنشاءات","العقارات والصيانة والمقاولات","⌂"],
    ["التقنية والذكاء الاصطناعي","البرمجيات والحلول الرقمية","⌘"],
    ["التجارة والتسوق","المنتجات والمتاجر والتجارة الإلكترونية","▣"],
    ["المال والمدفوعات","الخدمات المالية والباقات المتاحة","◈"],
    ["الأعمال والشركات","تأسيس وإدارة الأعمال","▥"],
    ["التعليم والتدريب","التعليم والمهارات والفرص","✧"],
    ["الطعام والتوصيل","الطعام والطلبات والتوصيل","◇"],
    ["الخدمات المهنية","الاستشارات والخدمات المتخصصة","⚙"],
    ["النقل والمركبات","النقل والمركبات والخدمات المساندة","◉"],
    ["الفعاليات والإعلام","الفعاليات والإنتاج والمحتوى","▤"],
    ["الخدمات العامة","خدمات متنوعة عبر المنصة","◎"]
  ];

  const card = (title, desc, symbol, href) =>
    `<a class="owm-card" href="${escapeAttr(href)}"><div><div class="owm-symbol">${symbol}</div><b>${escapeHtml(title)}</b></div><span>${escapeHtml(desc)}　↗</span></a>`;

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function escapeAttr(s) { return escapeHtml(s); }

  function render() {
    const root = document.createElement("main");
    root.id = "owm-new-world";
    root.innerHTML = `
      <header class="owm-top">
        <a class="owm-brand" href="${routes.home}">
          <span class="owm-logo">◎</span>
          <span>ONE WORLD <small>MATRIX</small></span>
        </a>
        <nav class="owm-nav">
          <a href="${routes.home}">الرئيسية</a>
          <a href="${routes.domains}">المجالات</a>
          <a href="${routes.services}">الخدمات</a>
          <a href="${routes.market}">السوق</a>
          <a href="${routes.orders}">الطلبات</a>
          <a href="${routes.ai}">One World AI</a>
          <a href="${routes.account}">حسابي</a>
        </nav>
      </header>

      <section class="owm-hero">
        <div class="owm-hero-content">
          <div class="owm-eyebrow">GLOBAL DIGITAL PLATFORM · ONE WORLD MATRIX</div>
          <h1>عالم واحد.<br>خدمات وفرص بلا حدود.</h1>
          <p>اكتشف الخدمات، استكشف المجالات، قارن الخيارات، وتواصل مع مزودي الخدمات من منصة عالمية موحدة.</p>
          <form class="owm-search" id="owm-home-search">
            <input id="owm-search-input" type="search" placeholder="ابحث عن خدمة أو مجال أو فرصة..." aria-label="البحث في المنصة">
            <button class="owm-btn" type="submit">⌕　ابحث الآن</button>
          </form>
          <div class="owm-shortcuts">
            <a href="${routes.services}">كتالوج الخدمات ↗</a>
            <a href="${routes.domains}">استكشاف المجالات ↗</a>
            <a href="${routes.providers}">انضم كمزود خدمة ↗</a>
            <a href="${routes.workspace}">مساحة الشركات ↗</a>
          </div>
        </div>
      </section>

      <section class="owm-section">
        <div class="owm-section-head"><div><h2>استكشف المجالات</h2><p>مجالات متعددة ضمن تجربة رقمية واحدة</p></div><a href="${routes.domains}">عرض جميع المجالات ↗</a></div>
        <div class="owm-grid">${domains.map((d,i)=>card(d[0],d[1],d[2],routes.domains+"#domain-"+(i+1))).join("")}</div>
      </section>

      <section class="owm-section">
        <div class="owm-section-head"><div><h2>منظومة One World Matrix</h2><p>مساحات مترابطة للأفراد ومزودي الخدمات والشركات</p></div></div>
        <div class="owm-features">
          <article class="owm-feature"><div class="owm-symbol">✦</div><h3>One World AI</h3><p>ابحث عن الخدمات ووجّه طلبك إلى المجال والمسار المناسب.</p><a href="${routes.ai}">افتح المساعد الذكي ↗</a></article>
          <article class="owm-feature"><div class="owm-symbol">▤</div><h3>الطلبات والحجوزات</h3><p>تابع طلباتك وحجوزاتك وحالات التنفيذ من مساحة واحدة.</p><a href="${routes.orders}">إدارة الطلبات ↗</a></article>
          <article class="owm-feature"><div class="owm-symbol">◆</div><h3>بوابة مزودي الخدمات</h3><p>إدارة ملف النشاط والخدمات والعروض المقدمة.</p><a href="${routes.providers}">بوابة المزود ↗</a></article>
          <article class="owm-feature"><div class="owm-symbol">▣</div><h3>مساحة الشركات</h3><p>مساحة رقمية لإدارة نشاط الشركات وفرق العمل.</p><a href="${routes.workspace}">افتح مساحة العمل ↗</a></article>
          <article class="owm-feature"><div class="owm-symbol">◉</div><h3>السوق العالمي</h3><p>استكشف العروض والخدمات المتاحة من المزودين.</p><a href="${routes.market}">استكشف السوق ↗</a></article>
          <article class="owm-feature"><div class="owm-symbol">◎</div><h3>الحساب والأمان</h3><p>إدارة حسابك وملفك الشخصي وإعدادات الأمان.</p><a href="${routes.account}">إدارة الحساب ↗</a></article>
        </div>
      </section>

      <footer class="owm-footer">
        <b>ONE WORLD MATRIX</b><br>
        منصة عالمية للخدمات والفرص والأعمال.
      </footer>`;

    document.body.replaceChildren(root);

    document.getElementById("owm-home-search").addEventListener("submit", e => {
      e.preventDefault();
      const q = document.getElementById("owm-search-input").value.trim();
      if (!q) { location.href = routes.search; return; }
      location.href = routes.search + (routes.search.includes("?") ? "&" : "?") + "q=" + encodeURIComponent(q);
    });

    const observer = new MutationObserver(() => {
      if (!document.getElementById("owm-new-world")) {
        document.body.replaceChildren(root);
      }
    });
    observer.observe(document.body, { childList:true });
  }

  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "owm-new-home.css?v=20261130";
  document.head.appendChild(css);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render, {once:true});
  } else {
    render();
  }
})();
