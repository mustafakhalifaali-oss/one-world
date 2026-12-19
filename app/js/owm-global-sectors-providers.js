(function () {
  const REGULATED_SECTORS = ['قانون', 'صح', 'طب', 'مال', 'بنك', 'تأمين', 'legal', 'health', 'medical', 'finance', 'bank', 'insurance'];

  const SECTOR_FILTERS = [
    { key: 'all', label: 'كل القطاعات' },
    { key: 'travel', label: 'السفر والتنقل' },
    { key: 'home', label: 'السكن والخدمات المنزلية' },
    { key: 'health', label: 'الصحة والرعاية' },
    { key: 'jobs', label: 'الوظائف والأعمال' },
    { key: 'edu', label: 'التعليم والمهارات' },
    { key: 'commerce', label: 'التجارة والمنتجات' },
    { key: 'food', label: 'الطعام والاحتياجات اليومية' },
    { key: 'tech', label: 'التقنية والذكاء الاصطناعي' },
    { key: 'finance', label: 'المال والمدفوعات' }
  ];

  function matchesSector(text, key) {
    if (key === 'all') return true;
    const t = String(text || '').toLowerCase();
    const map = {
      travel: ['سفر', 'طيران', 'فندق', 'نقل', 'رحل', 'travel', 'flight', 'hotel', 'transport'],
      home: ['عقار', 'إيجار', 'صيان', 'تنظيف', 'منزل', 'home', 'real estate', 'maintenance'],
      health: ['صح', 'طب', 'عيا', 'مختبر', 'صيدل', 'health', 'medical', 'clinic', 'pharmacy'],
      jobs: ['وظيف', 'توظيف', 'عمل', 'أعمال', 'شرك', 'استشار', 'job', 'career', 'business', 'legal'],
      edu: ['تعليم', 'جامع', 'منح', 'دور', 'تدريب', 'education', 'university', 'course'],
      commerce: ['تجار', 'متجر', 'منتج', 'سوق', 'شحن', 'commerce', 'shop', 'store', 'product'],
      food: ['مطعم', 'طعام', 'بقال', 'توصيل', 'food', 'restaurant', 'grocery'],
      tech: ['تقن', 'برمج', 'ذكاء', 'استضاف', 'tech', 'software', 'ai', 'cloud'],
      finance: ['مال', 'دفع', 'تحويل', 'بنك', 'تأمين', 'finance', 'payment', 'bank', 'insurance']
    };
    return (map[key] || []).some((kw) => t.includes(kw));
  }

  function isRegulated(text) {
    const t = String(text || '').toLowerCase();
    return REGULATED_SECTORS.some((kw) => t.includes(kw));
  }

  function mountSectorAndProviderLayer() {
    if (document.getElementById('owmGlobalSectorsPanel')) return;
    const host = document.querySelector('.catalog-shell') || document.getElementById('owm26RouteContent') || document.querySelector('main') || document.body;
    const panel = document.createElement('section');
    panel.id = 'owmGlobalSectorsPanel';
    panel.style.cssText = 'margin:14px 0;padding:14px;border-radius:14px;border:1px solid rgba(22,215,194,.3);background:rgba(12,34,50,.7);display:grid;gap:10px';

    const buttonsHtml = SECTOR_FILTERS.map((s) =>
      `<button type="button" data-owm-sector="${s.key}" style="padding:6px 11px;border-radius:999px;border:1px solid rgba(148,163,184,.35);background:rgba(7,21,34,.55);color:inherit;font-size:12px;cursor:pointer">${s.label}</button>`
    ).join('');

    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <strong style="font-size:13px">القطاعات العالمية وربط المزودين المؤهلين / المرخصين</strong>
        <span style="font-size:11px;opacity:.82">حفظ كامل للقطاعات القائمة + توضيح التراخيص والتأهيل</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px">${buttonsHtml}</div>
      <div id="owmSectorProviderInfo" style="padding:10px 12px;border-radius:10px;border:1px solid rgba(148,163,184,.22);background:rgba(7,21,34,.55);font-size:12px;line-height:1.6">
        يتم ربط الطلبات في القطاعات القانونية والصحية والمالية بمزودين مؤهلين أو مرخصين حسب ولاية السوق والجهة المعتمدة دون عرض خدمات غير مرخصة على أنها مضمونة.
      </div>
    `;

    host.prepend(panel);
    const infoEl = panel.querySelector('#owmSectorProviderInfo');

    panel.querySelectorAll('[data-owm-sector]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-owm-sector');
        const cards = document.querySelectorAll('.service-card, .card, [data-service-id]');
        let visibleCount = 0;
        let regulatedCount = 0;

        cards.forEach((card) => {
          const text = card.textContent || '';
          const show = matchesSector(text, key);
          card.style.display = show ? '' : 'none';
          if (show) {
            visibleCount++;
            if (isRegulated(text)) regulatedCount++;
          }
        });

        const sectorLabel = (SECTOR_FILTERS.find((x) => x.key === key) || {}).label || key;
        const regNote = regulatedCount > 0
          ? ` — يتضمن ${regulatedCount} عنصراً في مجالات تتطلب مزوداً مؤهلاً أو مرخصاً حسب السوق.`
          : ' — يُربط بالمزودين المؤهلين المتاحين في السوق.';
        infoEl.textContent = `القطاع: ${sectorLabel} | العناصر الظاهرة: ${visibleCount}${regNote}`;
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountSectorAndProviderLayer);
  } else {
    mountSectorAndProviderLayer();
  }
  setTimeout(mountSectorAndProviderLayer, 500);
})();
