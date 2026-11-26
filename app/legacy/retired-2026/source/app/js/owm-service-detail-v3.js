(function(){
  'use strict';
  const esc=window.OneWorldServicesV3.escapeHtml;
  const params=new URLSearchParams(location.search); const id=params.get('id')||'';
  const detail=document.getElementById('detail');
  const status=document.getElementById('detailStatus');
  const dataUrl='data/service-summary-v3.json';
  const optionScript='js/service-options-v3-l6.js?v=20261008.1';
  const fallbackIcon=(s)=>s?.icon||'◎';
  function scriptLoad(src){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=()=>reject(new Error('Failed to load '+src));document.head.appendChild(s)})}
  function imageFor(id,summary){return summary?.visual||''}
  function renderOptions(groups){
    if(!Array.isArray(groups)||!groups.length)return '<div class="owv3-empty">لا توجد خيارات مسجلة لهذه الخدمة في كتالوج الخيارات الحالي.</div>';
    return groups.map(g=>`<section class="owv3-choice-group"><h3>${esc(g.label?.ar||g.label?.en||g.key||'مجموعة خيارات')}${g.multiple?` <small>اختيارات متعددة</small>`:''}</h3><div class="owv3-choice-wrap">${(Array.isArray(g.choices)?g.choices:[]).map(c=>`<span class="owv3-choice">${esc(c.ar||c.en||c.value||'')}</span>`).join('')}</div></section>`).join('');
  }
  async function boot(){
    try{
      const r=await fetch(dataUrl,{cache:'no-store'}); if(!r.ok)throw new Error('catalog unavailable'); const payload=await r.json();
      const service=(payload.services||[]).find(x=>x.id===id); if(!service){detail.innerHTML='<div class="owv3-empty">لم يتم العثور على الخدمة المطلوبة. <a href="services-global.html">العودة إلى مركز الخدمات</a></div>';return}
      document.title='One World Matrix — '+service.name; document.getElementById('crumb').textContent=service.name;
      detail.innerHTML=`<section class="owv3-detail-grid"><article class="owv3-section"><div class="owv3-hero-image">${imageFor(id,service)?`<img src="${esc(imageFor(id,service))}" alt="${esc(service.name)}" width="800" height="460" fetchpriority="high">`:`<div class="fallback">${esc(fallbackIcon(service))}</div>`}</div><div style="margin-top:14px"><div class="owv3-kicker">${esc(service.domainName?.ar||service.domain)}</div><h1 class="owv3-title" style="font-size:30px">${esc(service.name)}</h1><p class="owv3-lead">${esc(service.description)}</p><div class="owv3-legacy-note">حالة الكتالوج: هذه الخدمة موجودة في طبقة الكتالوج. وجودها أو وجود خياراتها لا يعني أن تنفيذ الحجز/الدفع/المزود Live في كل دولة.</div></div></article><article class="owv3-section"><h2>خيارات الخدمة</h2><p class="owv3-lead">الخيارات المعروضة مأخوذة من ملف هذه الخدمة، وليست خيارات عامة من مجال آخر.</p><div id="optionArea"><div class="owv3-empty">جاري تحميل خيارات هذه الخدمة فقط…</div></div></article></section>`;
      await scriptLoad(optionScript);
      const profiles=window.OneWorldServiceOptionCatalogV3?.profiles||window.OneWorldServiceOptionCatalogV2?.profiles||{};
      document.getElementById('optionArea').innerHTML=renderOptions(profiles[service.id]);
      if(status)status.textContent=`${service.optionGroups||0} مجموعات · ${service.choiceCount||0} اختيار`;
    }catch(err){console.error(err);detail.innerHTML='<div class="owv3-empty">تعذر تحميل بيانات الخدمة. الكتالوج الأساسي لم يتم تغييره.</div>'}
  }
  boot();
})();
