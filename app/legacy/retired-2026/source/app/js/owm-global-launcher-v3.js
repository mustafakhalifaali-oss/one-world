(function(){
  'use strict';
  const LINKS=[
    ['الخدمات','services-global.html'],['مركز المنصة','platform-center-v3.html'],['مركز الحساب','account-center.html'],['الأمان','security.html'],['الخصوصية','privacy.html'],['المال','wallet.html'],['العملات','currency.html'],['الأعمال','business.html'],['الدول والتغطية','countries.html'],['المساعدة والدعم','support.html']
  ];
  function install(){
    if(document.documentElement.dataset.owmLauncher==='3')return; document.documentElement.dataset.owmLauncher='3';
    const host=document.createElement('div'); host.className='owv3-launcher-host';
    const shadow=host.attachShadow?host.attachShadow({mode:'open'}):host;
    const wrap=document.createElement('div'); wrap.innerHTML=`<style>:host{all:initial;font-family:system-ui,sans-serif}.btn{position:fixed;left:14px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:2147483000;border:1px solid rgba(102,179,255,.3);background:rgba(10,25,42,.95);color:#edf5ff;border-radius:999px;padding:10px 13px;box-shadow:0 10px 28px rgba(0,0,0,.25);font:600 11px system-ui;cursor:pointer}.panel{position:fixed;left:14px;bottom:64px;width:min(340px,calc(100vw - 28px));max-height:70vh;overflow:auto;z-index:2147483000;background:#091625;color:#edf5ff;border:1px solid rgba(148,174,204,.18);border-radius:17px;padding:12px;box-shadow:0 20px 55px rgba(0,0,0,.45);display:none}.panel.open{display:block}.panel h3{font:700 13px system-ui;margin:3px 6px 10px}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.grid a{display:block;border:1px solid rgba(148,174,204,.16);border-radius:10px;padding:9px;color:#cfdeec;background:#0c1a2c;text-decoration:none;font:500 11px system-ui}</style><button class="btn" type="button" aria-expanded="false">مراكز المنصة</button><div class="panel" role="menu"><h3>الوصول السريع</h3><div class="grid">${LINKS.map(([n,h])=>`<a href="${h}" role="menuitem">${n}</a>`).join('')}</div></div>`;
    shadow.appendChild(wrap); document.body.appendChild(host); const btn=shadow.querySelector('.btn'), panel=shadow.querySelector('.panel');
    btn.addEventListener('click',()=>{const open=panel.classList.toggle('open');btn.setAttribute('aria-expanded',String(open))});
    document.addEventListener('click',e=>{if(!host.contains(e.target)&&panel.classList.contains('open')){panel.classList.remove('open');btn.setAttribute('aria-expanded','false')}});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
