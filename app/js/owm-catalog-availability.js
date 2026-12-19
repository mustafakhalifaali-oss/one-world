(function () {
  function classifyAvailability(item, idx) {
    if (item && item.availability) return String(item.availability);
    const rawStatus = String((item && (item.status || item.stage || item.mode)) || '').toLowerCase();
    if (rawStatus.includes('beta') || rawStatus.includes('pilot') || rawStatus.includes('trial') || rawStatus.includes('تجريب')) {
      return 'تجريبي';
    }
    if (rawStatus.includes('soon') || rawStatus.includes('planned') || rawStatus.includes('draft') || rawStatus.includes('لم يطلق')) {
      return 'قيد الإطلاق';
    }
    return 'متاح';
  }

  function enhanceCatalogUI() {
    const list = Array.isArray(window.ONE_WORLD_CATALOG)
      ? window.ONE_WORLD_CATALOG
      : (Array.isArray(window.ONE_WORLD_SERVICES) ? window.ONE_WORLD_SERVICES : []);
    if (!list.length) return;

    list.forEach((s, i) => {
      if (s && typeof s === 'object' && !s.owmAvailability) {
        s.owmAvailability = classifyAvailability(s, i);
      }
    });

    if (document.getElementById('owmCatalogAvailabilityBar')) return;
    const host = document.querySelector('.catalog-shell') || document.querySelector('main') || document.body;
    const bar = document.createElement('div');
    bar.id = 'owmCatalogAvailabilityBar';
    bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0 14px;padding:10px 12px;border-radius:12px;border:1px solid rgba(148,163,184,.25);background:rgba(12,34,50,.65);font-size:12px';
    bar.innerHTML = `
      <span style="font-weight:700">حالة الإتاحة:</span>
      <button type="button" data-owm-avail="all" style="padding:5px 10px;border-radius:999px;border:1px solid #16d7c2;background:rgba(22,215,194,.18);color:#5eead4;cursor:pointer">الكل (${list.length})</button>
      <button type="button" data-owm-avail="متاح" style="padding:5px 10px;border-radius:999px;border:1px solid rgba(148,163,184,.3);background:transparent;color:inherit;cursor:pointer">متاح</button>
      <button type="button" data-owm-avail="تجريبي" style="padding:5px 10px;border-radius:999px;border:1px solid rgba(148,163,184,.3);background:transparent;color:inherit;cursor:pointer">تجريبي</button>
      <button type="button" data-owm-avail="قيد الإطلاق" style="padding:5px 10px;border-radius:999px;border:1px solid rgba(148,163,184,.3);background:transparent;color:inherit;cursor:pointer">قيد الإطلاق</button>
    `;
    host.prepend(bar);

    bar.querySelectorAll('[data-owm-avail]').forEach(btn => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-owm-avail');
        const cards = document.querySelectorAll('.service-card, .card, [data-service-id]');
        cards.forEach((card, idx) => {
          const item = list[idx];
          const st = (item && item.owmAvailability) || 'متاح';
          card.style.display = (filter === 'all' || st === filter) ? '' : 'none';
        });
      });
    });
  }

  setTimeout(enhanceCatalogUI, 400);
  window.addEventListener('load', enhanceCatalogUI);
})();
