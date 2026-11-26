(() => {
  'use strict';
  const get = id => (window.ONE_WORLD_SERVICE_IMAGES || {})[id]?.path || '';
  function enforce(root=document){
    const nodes = root.querySelectorAll?.('[data-service-id],[data-service-key]') || [];
    for (const card of nodes){
      const id = card.getAttribute('data-service-id') || card.getAttribute('data-service-key');
      const src = get(id); if (!src) continue;
      const img = card.querySelector('img.service-image, img[data-service-image], .service-image img, [data-service-image] img');
      if (img && img.getAttribute('src') !== src) img.setAttribute('src', src);
      const cover = card.querySelector('.service-image, [data-service-image]');
      if (cover && cover.style && /backgroundImage/i.test('backgroundImage')) cover.style.backgroundImage = 'url("' + src + '")';
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => enforce()); else enforce();
  new MutationObserver(muts => muts.forEach(m => m.addedNodes.forEach(n => { if(n.nodeType===1) enforce(n); }))).observe(document.documentElement,{subtree:true,childList:true});
  window.ONE_WORLD_SERVICE_VISUAL_LOCK = { enforce };
})();
