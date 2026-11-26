/* One World Matrix V8 — interface interactions. Local catalog matching only; no false live/AI claims. */
(function(){
  'use strict';
  const body=document.body;
  body.classList.add('owm-v8-ready');
  const form=document.getElementById('v8NeedForm');
  const field=document.getElementById('v8NeedInput');
  if(form&&field){
    form.addEventListener('submit',function(e){
      e.preventDefault();
      const q=field.value.trim();
      if(!q){field.focus();return;}
      const target='ai.html?q='+encodeURIComponent(q);
      window.location.href=target;
    });
  }
  // Keep the product mark consistent on pages that share the V7 shell.
  document.querySelectorAll('.brand-globe').forEach(el=>{
    if(el.textContent.trim()==='🌍🛜') el.setAttribute('aria-label','One World Matrix global network mark');
  });
  // An explicit, accessible close action for the mobile drawer, while preserving V7 menu handlers.
  const sidebar=document.getElementById('sidebar');
  if(sidebar&&!sidebar.querySelector('.v8-drawer-close')){
    const close=document.createElement('button');
    close.type='button';close.className='v8-drawer-close';close.setAttribute('aria-label','Close navigation');
    close.textContent='×';close.addEventListener('click',()=>{
      sidebar.classList.remove('open');body.classList.remove('owm-drawer-open');
      document.getElementById('menuBtn')?.setAttribute('aria-expanded','false');
    });
    const brand=sidebar.querySelector('.brand');if(brand)brand.appendChild(close);
  }
  // Keep current mobile bar selection aligned with the actual page.
  const page=body.dataset.page;
  const map={home:'index.html',services:'services.html',service:'services.html',ai:'ai.html',workspace:'workspace.html',money:'money.html',account:'account.html',provider:'provider.html',support:'support.html'};
  document.querySelectorAll('.mobile-bottom-nav a').forEach(a=>{
    const active=a.getAttribute('href')===map[page];
    a.classList.toggle('active',active);
    if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
  // Horizontal movement is disabled for people who requested reduced motion.
  if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    const stage=document.querySelector('.v8-network-stage');
    if(stage&&window.matchMedia('(pointer:fine)').matches){
      stage.addEventListener('pointermove',e=>{
        const r=stage.getBoundingClientRect();
        const x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
        const planet=stage.querySelector('.v8-planet');
        if(planet)planet.style.translate=(x*8)+'px '+(y*7)+'px';
      });
      stage.addEventListener('pointerleave',()=>{const p=stage.querySelector('.v8-planet');if(p)p.style.translate='0 0'});
    }
  }
})();
