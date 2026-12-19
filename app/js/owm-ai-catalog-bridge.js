(function () {
  function getCatalogItems() {
    if (Array.isArray(window.ONE_WORLD_CATALOG) && window.ONE_WORLD_CATALOG.length) return window.ONE_WORLD_CATALOG;
    if (Array.isArray(window.ONE_WORLD_SERVICES) && window.ONE_WORLD_SERVICES.length) return window.ONE_WORLD_SERVICES;
    return [];
  }

  function searchLocalCatalog(q) {
    const query = (q || '').trim().toLowerCase();
    const list = getCatalogItems();
    if (!query || !list.length) return [];
    return list
      .filter((item) => {
        const hay = [
          item.title || item.name || '',
          item.category || item.domain || '',
          item.description || item.summary || ''
        ].join(' ').toLowerCase();
        return hay.includes(query);
      })
      .slice(0, 6);
  }

  function mountBridge() {
    if (document.getElementById('owmAiCatalogBridgePanel')) return;
    const host = document.getElementById('owm26RouteContent') || document.querySelector('main') || document.body;
    const panel = document.createElement('section');
    panel.id = 'owmAiCatalogBridgePanel';
    panel.style.cssText = 'margin:16px 0;padding:14px;border-radius:14px;border:1px solid rgba(69,211,255,.32);background:rgba(12,34,50,.72);display:grid;gap:10px';
    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <strong style="font-size:14px">One World AI — البحث الذكي والمساعد المرتبط بالمنصة</strong>
        <span style="font-size:11px;opacity:.8">/api/ai/assist + الكتالوج</span>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <input id="owmAiBridgeInput" type="text" placeholder="ابحث عن خدمة أو اسأل المساعد (مثال: سفر، أعمال، ذكاء اصطناعي)..." style="flex:1;min-width:220px;padding:9px 12px;border-radius:10px;border:1px solid rgba(148,163,184,.35);background:rgba(7,21,34,.75);color:inherit">
        <button id="owmAiBridgeSearchBtn" type="button" style="padding:9px 14px;border-radius:10px;border:1px solid #45d3ff;background:transparent;color:#45d3ff;font-weight:700;cursor:pointer">بحث في المنصة</button>
        <button id="owmAiBridgeAskBtn" type="button" style="padding:9px 14px;border-radius:10px;border:0;background:#16d7c2;color:#05202b;font-weight:700;cursor:pointer">اسأل One World AI</button>
      </div>
      <div id="owmAiBridgeOutput" style="font-size:12px;line-height:1.6;display:grid;gap:8px"></div>
    `;
    host.prepend(panel);

    const inputEl = panel.querySelector('#owmAiBridgeInput');
    const outEl = panel.querySelector('#owmAiBridgeOutput');

    panel.querySelector('#owmAiBridgeSearchBtn').addEventListener('click', () => {
      const q = inputEl.value.trim();
      const matches = searchLocalCatalog(q);
      if (!q) {
        outEl.innerHTML = '<div style="opacity:.8">اكتب كلمة للبحث في خدمات ومجالات المنصة.</div>';
        return;
      }
      if (!matches.length) {
        outEl.innerHTML = `<div style="opacity:.85">لم يتم العثور على مطابقة مباشرة لـ "${q}" في الكتالوج المحمّل حالياً. جرّب "اسأل One World AI".</div>`;
        return;
      }
      outEl.innerHTML = matches.map((m) => `
        <div style="padding:8px 10px;border-radius:10px;border:1px solid rgba(148,163,184,.22);background:rgba(7,21,34,.55)">
          <strong>${m.title || m.name || 'خدمة'}</strong>
          <div style="opacity:.8;font-size:11px">${m.category || m.domain || ''} ${m.owmAvailability ? '• ' + m.owmAvailability : ''}</div>
        </div>
      `).join('');
    });

    panel.querySelector('#owmAiBridgeAskBtn').addEventListener('click', async () => {
      const prompt = inputEl.value.trim();
      if (!prompt) {
        outEl.innerHTML = '<div style="opacity:.8">أدخل سؤالك أو طلبك أولاً.</div>';
        return;
      }
      outEl.innerHTML = '<div style="opacity:.8">جارٍ التواصل مع /api/ai/assist ...</div>';
      try {
        const token = localStorage.getItem('one_world_token') || '';
        const res = await fetch('/api/ai/assist', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: 'Bearer ' + token } : {})
          },
          body: JSON.stringify({ prompt, query: prompt, message: prompt })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          outEl.innerHTML = `<div style="color:#fca5a5">تعذر إتمام الطلب (${res.status}): ${data.message || data.error || 'تحقق من خدمة الذكاء الاصطناعي'}</div>`;
          return;
        }
        const reply = data.reply || data.answer || data.message || data.output || JSON.stringify(data);
        outEl.innerHTML = `<div style="padding:10px;border-radius:10px;border:1px solid rgba(22,215,194,.35);background:rgba(7,21,34,.65)">${reply}</div>`;
      } catch (err) {
        outEl.innerHTML = '<div style="color:#fca5a5">تعذر الاتصال بواجهة /api/ai/assist على الخادم المحلي.</div>';
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountBridge);
  } else {
    mountBridge();
  }
  setTimeout(mountBridge, 500);
})();
