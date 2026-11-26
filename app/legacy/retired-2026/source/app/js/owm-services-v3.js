(function(root){
  'use strict';
  const DOMAIN_ORDER=['travel','living','work','education','health','safety','food','daily','technology','community','entertainment','environment','global'];
  const domainNames={
    travel:'السفر والتنقل',living:'السكن والحياة',work:'العمل والاقتصاد',education:'التعليم والمعرفة',health:'الصحة والرعاية',safety:'السلامة والمساعدة',food:'الغذاء والتسوق',daily:'الخدمات اليومية',technology:'التقنية والاتصالات',community:'المجتمع والأسرة',entertainment:'الترفيه والثقافة',environment:'البيئة والعالم',global:'الخدمات العالمية'
  };
  function escapeHtml(value){return String(value==null?'':value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function normalizeServices(items){
    const seen=new Set(); const out=[];
    for(const item of Array.isArray(items)?items:[]){
      if(!item||!item.id||seen.has(item.id)) continue;
      seen.add(item.id); out.push(item);
    }
    const index=new Map(DOMAIN_ORDER.map((d,i)=>[d,i]));
    return out.slice().sort((a,b)=>{
      const da=index.has(a.domain)?index.get(a.domain):999, db=index.has(b.domain)?index.get(b.domain):999;
      if(da!==db) return da-db;
      return (Number(a.order)||0)-(Number(b.order)||0);
    });
  }
  function filterServices(items,{query='',domain='all',sort='catalog'}={}){
    const q=String(query||'').trim().toLocaleLowerCase();
    let out=normalizeServices(items).filter(s=>domain==='all'||s.domain===domain);
    if(q) out=out.filter(s=>[s.id,s.name,s.description,s.category,s.domain,s.imageQuery].filter(Boolean).join(' ').toLocaleLowerCase().includes(q));
    if(sort==='name') out.sort((a,b)=>String(a.name||a.id).localeCompare(String(b.name||b.id),'ar'));
    if(sort==='options') out.sort((a,b)=>(Number(b.choiceCount)||0)-(Number(a.choiceCount)||0));
    return out;
  }
  function groupByDomain(items){
    const map=Object.fromEntries(DOMAIN_ORDER.map(d=>[d,[]]));
    for(const s of normalizeServices(items)){(map[s.domain]||(map[s.domain]=[])).push(s)}
    return map;
  }
  function visualPath(service,visuals){
    return visuals?.[service.id] || service.visual || '';
  }
  function makeCard(service,visuals){
    const img=visualPath(service,visuals);
    const optionText=service.optionGroups?`${service.optionGroups} مجموعات · ${service.choiceCount||0} اختيار`:'لا توجد خيارات مسجلة';
    return `<a class="owv3-card" href="service-global.html?id=${encodeURIComponent(service.id)}" data-service-id="${escapeHtml(service.id)}">
      <div class="owv3-image">${img?`<img src="${escapeHtml(img)}" alt="${escapeHtml(service.name)}" width="800" height="460" loading="lazy" decoding="async">`:`<div class="fallback">${escapeHtml(service.icon||'◎')}</div>`}</div>
      <div class="owv3-body"><div class="owv3-badges"><span class="owv3-badge">${escapeHtml(service.category||domainNames[service.domain]||service.domain)}</span>${service.hasOptions?`<span class="owv3-badge option">${escapeHtml(optionText)}</span>`:''}</div><h3 class="owv3-name">${escapeHtml(service.name||service.id)}</h3><p class="owv3-desc">${escapeHtml(service.description||'')}</p></div>
    </a>`;
  }
  const api={DOMAIN_ORDER,domainNames,escapeHtml,normalizeServices,filterServices,groupByDomain,visualPath,makeCard};
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
  root.OneWorldServicesV3=api;
})(typeof window!=='undefined'?window:globalThis);
