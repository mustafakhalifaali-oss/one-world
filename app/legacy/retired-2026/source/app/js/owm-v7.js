/* One World Matrix V7 — navigation and small interaction corrections. */
(function(){
  'use strict';
  const body=document.body;
  const sidebar=document.getElementById('sidebar');
  const menu=document.getElementById('menuBtn');
  if(!document.querySelector('.skip-link')){
    const skip=document.createElement('a');
    skip.href='#pageMain'; skip.className='skip-link'; skip.textContent=(document.documentElement.lang==='ar'?'تخطَّ إلى المحتوى':'Skip to content');
    body.prepend(skip);
  }
  function closeDrawer(){sidebar?.classList.remove('open');body.classList.remove('owm-drawer-open');menu?.setAttribute('aria-expanded','false');}
  function syncDrawer(){const open=!!sidebar?.classList.contains('open');body.classList.toggle('owm-drawer-open',open);menu?.setAttribute('aria-expanded',String(open));if(open)sidebar?.querySelector('a')?.focus({preventScroll:true});}
  if(menu&&sidebar){
    menu.setAttribute('aria-controls','sidebar');menu.setAttribute('aria-expanded','false');
    menu.addEventListener('click',()=>requestAnimationFrame(syncDrawer));
    document.addEventListener('click',e=>{
      if(!body.classList.contains('owm-drawer-open'))return;
      if(e.target===body || (!e.target.closest('#sidebar')&&!e.target.closest('#menuBtn')))closeDrawer();
    });
    sidebar.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeDrawer));
    document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDrawer()});
  }
  // Ensure the mobile bottom navigation marks the current center consistently.
  const page=body.dataset.page;
  const pageToFile={home:'index.html',services:'services.html',service:'services.html',ai:'ai.html',workspace:'workspace.html',money:'money.html',account:'account.html',provider:'provider.html',support:'support.html'};
  const current=pageToFile[page];
  document.querySelectorAll('.mobile-bottom-nav a').forEach(a=>{
    const active=a.getAttribute('href')===current;
    a.classList.toggle('active',active);
    if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
  // Keep anchors and focus from disappearing behind the fixed mobile nav.
  document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',()=>{
    const target=document.querySelector(a.getAttribute('href'));
    if(target)target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
  }));
  // Make generated artwork robust when the image request was cached as a failure.
  function watchImages(root){root.querySelectorAll?.('img[data-fallback-icon]').forEach(img=>{
    if(img.dataset.owmV7Watched)return;img.dataset.owmV7Watched='1';
    const fallback=()=>{if(!img.isConnected)return;const el=document.createElement('div');el.className='service-icon-fallback';el.setAttribute('role','img');el.setAttribute('aria-label',img.alt||'Service visual');el.textContent=img.dataset.fallbackIcon||'🌐';img.replaceWith(el)};
    img.addEventListener('error',fallback,{once:true});if(img.complete&&img.naturalWidth===0)fallback();
  })}
  watchImages(document);
  const observer=new MutationObserver(mutations=>mutations.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1){if(n.matches?.('img[data-fallback-icon]'))watchImages(n.parentNode||document);else watchImages(n)}})));
  observer.observe(document.body,{childList:true,subtree:true});
})();
