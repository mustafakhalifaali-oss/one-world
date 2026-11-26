(function(){
'use strict';
function add(){
 if(document.documentElement.dataset.owmServicesV4==='1')return;
 document.documentElement.dataset.owmServicesV4='1';
 const a=document.createElement('a');
 a.href='services.html';a.textContent='الخدمات · 620';a.setAttribute('aria-label','فتح كتالوج الخدمات العالمي');
 a.style.cssText='position:fixed;right:14px;bottom:14px;z-index:2147483000;background:linear-gradient(135deg,#12558b,#0a2d4c);color:#f2f8ff;border:1px solid rgba(116,192,255,.35);border-radius:12px;padding:10px 13px;font:800 12px system-ui,sans-serif;text-decoration:none;box-shadow:0 12px 32px rgba(0,0,0,.28)';
 document.body.appendChild(a);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',add,{once:true});else add();
})();
