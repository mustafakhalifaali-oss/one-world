(function () {
  function mountMoneyVaultGuard() {
    if (document.getElementById('owmMoneyVaultGuardPanel')) return;
    const host = document.getElementById('owm26RouteContent') || document.querySelector('main') || document.body;
    const panel = document.createElement('section');
    panel.id = 'owmMoneyVaultGuardPanel';
    panel.style.cssText = 'margin:14px 0;padding:14px;border-radius:14px;border:1px solid rgba(251,191,36,.35);background:rgba(12,34,50,.72);display:grid;gap:8px;font-size:12px;line-height:1.6';
    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <strong style="font-size:13px">ضوابط المحفظة والعملات والخزنة الرقمية</strong>
        <span style="font-size:11px;opacity:.8">فصل النقد عن الولاء • وقت سعر الصرف</span>
      </div>
      <div>• <strong>الفصل المالي:</strong> يُعرض الرصيد النقدي ووسائل الدفع المعتمدة منفصلة بوضوح عن نقاط الولاء أو المكافآت الترويجية.</div>
      <div>• <strong>أسعار الصرف والتوقيت:</strong> تعتمد تحويلات العملات على بيانات /api/v2/fx-rates مع عرض توقيت التحديث الفعلي دون أرقام افتراضية مضللة.</div>
      <div>• <strong>أمان الخزنة الرقمية:</strong> احتفظ بنسخة استرداد آمنة ولا تشارك مفاتيح الوصول أو رموز التحقق مع أي جهة.</div>
    `;
    host.prepend(panel);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountMoneyVaultGuard);
  } else {
    mountMoneyVaultGuard();
  }
  setTimeout(mountMoneyVaultGuard, 500);
})();
