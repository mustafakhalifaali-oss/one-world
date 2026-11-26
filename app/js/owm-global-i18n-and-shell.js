(function(){
  const LANG_META = {
    ar: { dir: 'rtl', label: 'العربية' },
    en: { dir: 'ltr', label: 'English' },
    fr: { dir: 'ltr', label: 'Français' },
    es: { dir: 'ltr', label: 'Español' },
    de: { dir: 'ltr', label: 'Deutsch' },
    ru: { dir: 'ltr', label: 'Русский' },
    tr: { dir: 'ltr', label: 'Türkçe' },
    zh: { dir: 'ltr', label: '中文' }
  };

  function ensureMultiLangOptions(selectEl){
    if(!selectEl) return;
    const existing = new Set(Array.from(selectEl.options).map(o => o.value));
    Object.entries(LANG_META).forEach(([code, meta]) => {
      if(!existing.has(code)){
        const opt = document.createElement('option');
        opt.value = code;
        opt.textContent = meta.label;
        selectEl.appendChild(opt);
      }
    });
  }

  function applyDirection(lang){
    const meta = LANG_META[lang] || LANG_META.ar;
    document.documentElement.lang = lang;
    document.documentElement.dir = meta.dir;
    localStorage.setItem('owm_lang', lang);
  }

  if('serviceWorker' in navigator){
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const sel = document.getElementById('languageSelect');
    ensureMultiLangOptions(sel);
    const saved = localStorage.getItem('owm_lang') || sel?.value || 'ar';
    if(sel && LANG_META[saved]) sel.value = saved;
    applyDirection(sel?.value || saved);
    sel?.addEventListener('change', () => applyDirection(sel.value));
  });
})();
