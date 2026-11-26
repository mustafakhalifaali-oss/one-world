(function(){'use strict';
  const NAV=[
    {section:'أساسي',items:[['home','الرئيسية','⌂','index.html'],['services','الخدمات','▦','services.html'],['discover','استكشاف','◎','discover.html'],['ai','One World AI','✦','ai.html']]},
    {section:'مساحتي',items:[['activity','الطلبات والحجوزات','□','activity.html'],['favorites','المفضلة','♡','favorites.html'],['history','السجل','◴','history.html'],['notifications','الإشعارات','◉','notifications.html']]},
    {section:'المال',items:[['wallet','المحفظة والمدفوعات','¤','wallet.html'],['currency','العملات وأسعار الصرف','↔','currency.html']]},
    {section:'الحساب',items:[['account','مركز الحساب','●','account-center.html'],['security','الأمان','◈','security.html'],['privacy','الخصوصية','⌘','privacy.html'],['localization','المنطقة واللغة','⊕','localization.html'],['countries','الدول والتغطية','◉','countries.html']]},
    {section:'الثقة والأعمال',items:[['trust','الثقة والسلامة','△','trust.html'],['provider','مركز مزود الخدمة','◆','provider-center.html'],['business','الأعمال والخطط','◇','business.html'],['support','المساعدة والدعم','?','support.html']]},
    {section:'الموقع',items:[['nearby','قريب مني','⌖','nearby.html']]}
  ];
  const path=(location.pathname.split('/').pop()||'index.html').toLowerCase();
  const page=path==='platform-v11.html'?'home':({"index.html":'home'}[path]||path.replace(/\.html$/,''));
  const el=(tag,attrs={},html='')=>{const n=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>k==='class'?n.className=v:n.setAttribute(k,v));if(html)n.innerHTML=html;return n};
  function link(item){const [key,label,icon,href]=item;const a=el('a',{href,'data-nav':key});a.innerHTML='<span class="owm-nav-icon">'+icon+'</span><span>'+label+'</span>';if(key===page)a.setAttribute('aria-current','page');return a}
  function buildNav(root,mode){NAV.forEach(s=>{const sec=el('section',{class:'owm-nav-section'});sec.innerHTML='<div class="owm-nav-title">'+s.section+'</div>';const nav=el('nav',{class:'owm-nav','aria-label':s.section});s.items.forEach(i=>nav.appendChild(link(i)));sec.appendChild(nav);root.appendChild(sec)})}
  function mobileLinks(root){NAV.forEach(s=>s.items.forEach(i=>root.appendChild(link(i))))}
  function inject(){
    document.documentElement.lang=document.documentElement.lang||'ar';
    document.documentElement.dir=document.documentElement.dir||'rtl';
    const app=el('div',{class:'owm-app'});
    const top=el('header',{class:'owm-topbar'});
    const menu=el('button',{class:'owm-icon-btn owm-menu-btn',type:'button','aria-label':'فتح القائمة','aria-expanded':'false'} ,'☰');
    const brand=el('a',{class:'owm-brand',href:'index.html','aria-label':'One World Matrix — الرئيسية'});
    brand.innerHTML='<span class="owm-brand-mark">OW</span><span class="owm-brand-text"><strong>One World Matrix</strong><span>Smart Global Platform</span></span>';
    const actions=el('div',{class:'owm-top-actions'});
    const search=el('a',{class:'owm-icon-btn',href:'discover.html','aria-label':'البحث'} ,'⌕');
    const notif=el('a',{class:'owm-icon-btn',href:'notifications.html','aria-label':'الإشعارات'} ,'◉');
    const account=el('a',{class:'owm-icon-btn',href:'account-center.html','aria-label':'الحساب'} ,'●');
    actions.append(search,notif,account); top.append(menu,brand,actions);
    const body=el('div',{class:'owm-body'});const side=el('aside',{class:'owm-sidebar'});buildNav(side);const main=el('div',{class:'owm-main'});
    const existing=Array.from(document.body.childNodes); existing.forEach(n=>main.appendChild(n)); body.append(side,main); app.append(top,body);
    const bottom=el('nav',{class:'owm-bottom','aria-label':'التنقل الرئيسي المحمول'});[['home','الرئيسية','⌂','index.html'],['services','الخدمات','▦','services.html'],['discover','استكشاف','◎','discover.html'],['activity','النشاط','□','activity.html'],['account','الحساب','●','account-center.html']].forEach(i=>{const [k,l,ic,h]=i;const a=el('a',{href:h});a.innerHTML='<span class="ico">'+ic+'</span><span>'+l+'</span>';if(k===page)a.setAttribute('aria-current','page');bottom.appendChild(a)});app.append(bottom);
    const overlay=el('div',{class:'owm-overlay'});const panel=el('aside',{class:'owm-mobile-panel','aria-label':'قائمة المنصة'});const close=el('button',{class:'owm-icon-btn',type:'button','aria-label':'إغلاق القائمة'},'×');close.style.position='absolute';close.style.top='18px';close.style.insetInlineStart='14px';panel.append(close);mobileLinks(panel);
    const toast=el('div',{class:'owm-toast'});app.append(overlay,panel,toast);document.body.replaceChildren(app);
    function toggle(open){panel.hidden=!open;overlay.hidden=!open;menu.setAttribute('aria-expanded',String(open));document.body.style.overflow=open?'hidden':'';if(open)close.focus()}
    overlay.hidden=true;panel.hidden=true;menu.onclick=()=>toggle(panel.hidden);close.onclick=()=>toggle(false);overlay.onclick=()=>toggle(false);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)toggle(false)});
    window.OneWorldAppShell={toast(msg){toast.textContent=msg;toast.classList.add('show');clearTimeout(window.__owToast);window.__owToast=setTimeout(()=>toast.classList.remove('show'),2600)}};
  }
  function style(){const linkEl=document.createElement('link');linkEl.rel='stylesheet';linkEl.href='css/owm-app-shell-v1.css?v=20261004';document.head.appendChild(linkEl);if('serviceWorker' in navigator){navigator.serviceWorker.register('sw-owm-smart-v1.js',{scope:'./'}).catch(()=>{})}}
  if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',()=>{style();inject()},{once:true})}else{style();inject()}
})();
