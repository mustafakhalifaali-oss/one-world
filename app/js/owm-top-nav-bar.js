(function () {
  if (window.__OWM_NAV_V3_LOADED__) return;
  window.__OWM_NAV_V3_LOADED__ = true;

  const BOTTOM_ITEMS = [
    { label: 'الرئيسية', href: '/index.html', icon: '🏠' },
    { label: 'القطاعات (13)', href: '/services.html?allDomains=1', icon: '🌐' },
    { label: 'الخدمات (620)', href: '/services.html', icon: '⚡' },
    { label: 'الخيارات (+33K)', href: '/services.html?options=33k', icon: '🎛️' },
    { label: 'المقارنة', href: '/compare.html', icon: '⚖️' },
    { label: 'كأس العالم 2030', href: '#owmWorldOffers', icon: '🏆' },
    { label: 'الطيران', href: '#owmWorldOffers', icon: '✈️' },
    { label: 'الفنادق', href: '#owmWorldOffers', icon: '🏨' },
    { label: 'السياحة', href: '#owmWorldOffers', icon: '🗺️' },
    { label: 'One World AI', href: '/ai.html', icon: '✨' },
    { label: 'مساحتي', href: '/workspace', icon: '🗂️' },
    { label: 'المال والباقات', href: '/money', icon: '💳' },
    { label: 'المزودون', href: '/provider', icon: '🏢' },
    { label: 'الحساب والخصوصية', href: '/account', icon: '🛡️' }
  ];

  const DRAWER_CARDS = [
    { title: 'مصفوفة المقارنة', tag: '620 خدمة • 33K خيار', href: '/compare.html', badge: 'CMP', w: 40, h: 30, bg: '#0284c7' },
    { title: 'الاشتراكات والباقات', tag: 'Free / Plus / Pro / Ent', href: '/money.html', badge: 'PLN', w: 40, h: 30, bg: '#0d9488' },
    { title: 'بوابة المزودين', tag: 'تسجيل واعتماد الشركاء', href: '/provider.html', badge: 'PRV', w: 40, h: 30, bg: '#7c3aed' },
    { title: 'الإعدادات واللغة', tag: '196 دولة • عملات متعددة', href: '/account.html#settings', badge: 'SET', w: 40, h: 30, bg: '#2563eb' },
    { title: 'الخصوصية والبيانات', tag: 'حوكمة الجلسات والبيانات', href: '/account.html#privacy', badge: 'PRV+', w: 40, h: 30, bg: '#059669' }
  ];

  function thumbUrl(badge, w, h, bg) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      <rect width="${w}" height="${h}" rx="7" fill="${bg}"/>
      <text x="50%" y="56%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="system-ui,sans-serif" font-size="9.5" font-weight="800">${badge}</text>
    </svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function ensureBottomBar() {
    if (!document.body || document.getElementById('owmBottomQuickNav')) return;
    const path = window.location.pathname || '/';
    const bar = document.createElement('nav');
    bar.id = 'owmBottomQuickNav';
    bar.setAttribute('aria-label', 'شريط القطاعات والخدمات السفلي');
    bar.style.cssText = [
      'position:fixed',
      'bottom:0',
      'left:0',
      'right:0',
      'z-index:45',
      'display:flex',
      'align-items:center',
      'gap:8px',
      'padding:9px 12px',
      'overflow-x:auto',
      'white-space:nowrap',
      'width:100%',
      'max-width:100%',
      'box-sizing:border-box',
      'background:rgba(11,18,32,0.97)',
      'backdrop-filter:blur(10px)',
      'border-top:1px solid rgba(56,189,248,0.4)'
    ].join(';');

    bar.innerHTML = BOTTOM_ITEMS.map((item) => {
      const cleanHref = item.href.split('#')[0] || '/';
      const active = cleanHref !== '/' && path.endsWith(cleanHref);
      return `<a href="${item.href}" style="flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border-radius:999px;text-decoration:none;font-size:0.84rem;font-weight:700;line-height:1.25;border:1px solid ${active ? 'rgba(56,189,248,0.9)' : 'rgba(148,163,184,0.3)'};background:${active ? 'rgba(2,132,199,0.36)' : 'rgba(15,23,42,0.95)'};color:${active ? '#7dd3fc' : '#f8fafc'};"><span style="font-size:1.15rem;line-height:1;">${item.icon}</span><span>${item.label}</span></a>`;
    }).join('');

    document.body.appendChild(bar);
    document.body.style.setProperty('padding-bottom', '84px', 'important');
    const main = document.querySelector('main');
    if (main) main.style.setProperty('padding-bottom', '84px', 'important');
  }

  function ensureDrawerCards() {
    if (document.querySelector('[data-owm-drawer-cards]')) return;
    const candidates = Array.from(document.querySelectorAll('aside, nav, div')).filter((el) => {
      const txt = el.textContent || '';
      return txt.includes('مساحتي') && txt.includes('المال والمدفوعات') && el.offsetHeight > 260 && el.offsetWidth > 180;
    });
    const host = candidates.find((el) => !candidates.some((child) => child !== el && el.contains(child)));
    if (!host) return;

    const wrap = document.createElement('div');
    wrap.setAttribute('data-owm-drawer-cards', '1');
    wrap.style.cssText = 'margin:10px;padding:8px;border-radius:14px;background:rgba(15,23,42,0.95);border:1px solid rgba(56,189,248,0.28);display:grid;gap:6px;box-sizing:border-box;';
    wrap.innerHTML = DRAWER_CARDS.map((c) => {
      const src = thumbUrl(c.badge, c.w, c.h, c.bg);
      return `<a href="${c.href}" style="display:flex;align-items:center;gap:8px;padding:7px 8px;border-radius:10px;background:rgba(30,41,59,0.78);text-decoration:none;color:#f1f5f9;">
        <img src="${src}" alt="${c.title}" width="${c.w}" height="${c.h}" style="width:${c.w}px;height:${c.h}px;flex:0 0 ${c.w}px;border-radius:7px;object-fit:cover;" />
        <span style="display:grid;gap:1px;min-width:0;">
          <strong style="font-size:0.8rem;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${c.title}</strong>
          <small style="font-size:0.68rem;color:#94a3b8;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${c.tag} (${c.w}×${c.h})</small>
        </span>
      </a>`;
    }).join('');
    host.appendChild(wrap);
  }

  function runOnce() {
    ensureBottomBar();
    ensureDrawerCards();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runOnce, { once: true });
  } else {
    runOnce();
  }
  setTimeout(runOnce, 500);
})();
