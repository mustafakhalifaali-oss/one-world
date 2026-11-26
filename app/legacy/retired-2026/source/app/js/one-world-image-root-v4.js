/* ONE WORLD MATRIX — CANONICAL SERVICE VISUAL RUNTIME V4 */
(function(){
  'use strict';
  const manifest=window.ONE_WORLD_SERVICE_VISUAL_MANIFEST_V4||{services:{},options:{}};
  const services=manifest.services||{};
  const byTitle=new Map();
  const catalog=Array.isArray(window.ONE_WORLD_SERVICES)?window.ONE_WORLD_SERVICES:[];
  catalog.forEach(s=>{
    const n=String(s.name||s.title||'').toLowerCase().trim();
    if(n) byTitle.set(n,String(s.id||''));
  });
  function idOf(el){
    if(!el) return '';
    return el.getAttribute('data-service-id')||el.getAttribute('data-service')||el.getAttribute('data-service-key')||el.dataset?.serviceId||el.dataset?.service||el.dataset?.serviceKey||el.getAttribute('data-sid')||'';
  }
  function titleId(el){
    const h=el?.querySelector?.('h1,h2,h3,h4,.service-title,.card-title,[data-service-title]');
    const n=String(h?.textContent||'').toLowerCase().trim();
    return byTitle.get(n)||'';
  }
  function canonicalId(el){
    const id=idOf(el); if(id&&services[id]) return id;
    const parent=el?.closest?.('[data-service-id],[data-service],[data-service-key],[data-sid],.service-card,.ow11-service-card,.ow8-card,.ow6-service-card,.service-item,.service-tile');
    const pid=idOf(parent); if(pid&&services[pid]) return pid;
    return titleId(parent||el);
  }
  function setImageNode(img,url){
    img.removeAttribute('srcset'); img.removeAttribute('sizes'); img.removeAttribute('data-image-query'); img.removeAttribute('data-ow5-service-image');
    img.setAttribute('src',url); img.dataset.owCanonical='v4'; img.dataset.owCanonicalService=canonicalId(img);
    if(img.loading!=='eager') img.loading='lazy';
  }
  function applyElement(el){
    const id=canonicalId(el); if(!id) return;
    const v=services[id]?.src; if(!v) return;
    el.querySelectorAll?.('img').forEach(img=>setImageNode(img,v));
    const imageHosts=el.querySelectorAll?.('[data-image-query],.ow11-media,.ow5-media,.ow5-global-img,.ow-service-image,.ow6-service-media,.ow6-live-media,.ow11-detail-image,.ow6-detail-image,.workspace-media,.workspace-media img');
    imageHosts.forEach(node=>{
      if(node.tagName==='IMG') setImageNode(node,v); else { node.style.backgroundImage='url("'+v.replaceAll('"','%22')+'")'; node.dataset.owCanonical='v4'; node.dataset.owCanonicalService=id; }
    });
  }
  function apply(root){
    const r=root&&root.querySelectorAll?root:document;
    r.querySelectorAll?.('[data-service-id],[data-service],[data-service-key],[data-sid],.service-card,.ow11-service-card,.ow8-card,.ow6-service-card,.service-item,.service-tile').forEach(applyElement);
    if(r.matches?.('[data-service-id],[data-service],[data-service-key],[data-sid],.service-card,.ow11-service-card,.ow8-card,.ow6-service-card,.service-item,.service-tile')) applyElement(r);
  }
  try{
    const originalFetch=window.fetch.bind(window);
    window.fetch=function(input,init){
      const u=typeof input==='string'?input:(input&&input.url)||'';
      if(/\/api\/images(?:\?|$)/i.test(String(u))) return Promise.resolve(new Response(JSON.stringify({image:null,results:[],blockedBy:'ONE_WORLD_CANONICAL_VISUAL_V4'}),{status:200,headers:{'content-type':'application/json'}}));
      return originalFetch(input,init);
    };
  }catch(e){}
  function clearLegacyCaches(){
    try{
      for(let i=localStorage.length-1;i>=0;i--){
        const k=localStorage.key(i)||'';
        if(/(^ow11_img_|image-query|service-image|ow5_img|ow6_img|catalog-image)/i.test(k)) localStorage.removeItem(k);
      }
      for(let i=sessionStorage.length-1;i>=0;i--){
        const k=sessionStorage.key(i)||'';
        if(/(^ow11_img_|image-query|service-image|ow5_img|ow6_img|catalog-image)/i.test(k)) sessionStorage.removeItem(k);
      }
    }catch(e){}
  }
  function optionSrc(id,key,value){const a=Array.isArray(manifest.services[id]?.options)?manifest.services[id].options:[]; const x=a.find(o=>o.key===key&&(String(o.en||o.ar||'')===String(value)||String(o.ar||o.en||'')===String(value))); return x?.src||services[id]?.src||'';}
  function wireOptionVisuals(){
    document.addEventListener('click',e=>{const b=e.target.closest?.('[data-option-group][data-option-value]'); if(!b) return; const modal=b.closest?.('[data-service-id],[data-service-key],[data-service]'); const id=canonicalId(modal||b); const url=optionSrc(id,b.dataset.optionGroup,b.dataset.optionValue); if(!url) return; b.dataset.owOptionVisual=url; const host=b.closest?.('.ow11-service-options')?.querySelector?.('[data-ow-option-visual-host]'); if(host){host.style.backgroundImage='url("'+url.replaceAll('"','%22')+'")';host.dataset.owCanonical='v4-option';}});
  }
  function boot(){ clearLegacyCaches(); apply(document); wireOptionVisuals(); const mo=new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1) apply(n);}))); mo.observe(document.documentElement,{childList:true,subtree:true}); window.ONE_WORLD_CANONICAL_SERVICE_IMAGE_V4=id=>services[id]?.src||''; window.ONE_WORLD_CANONICAL_OPTION_IMAGE_V4=optionSrc; }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot,{once:true}); else boot();
})();
