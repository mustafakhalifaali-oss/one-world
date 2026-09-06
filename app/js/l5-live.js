(function () {
  'use strict';

  const root = document.querySelector('main#home');
  if (!root) return;

  const artBase = '/assets/l5/';
  const services = Array.isArray(window.ONE_WORLD_SERVICES) ? window.ONE_WORLD_SERVICES : [];
  const byId = new Map(services.map(s => [s.id, s]));
  const preferred = ['travel-flights','travel-hotels','work-jobs','education-universities','education-scholarships','health-doctors','health-pharmacies','food-groceries','work-finance','education-research','travel-visas-immigration','food-shopping'];

  const domainMap = {
    travel:'travel', living:'home', home:'home', work:'work', education:'education', health:'health', safety:'safety', food:'food', daily:'daily', technology:'technology', community:'community', entertainment:'entertainment', environment:'environment', global:'global'
  };

  function imgFor(service){
    const d = domainMap[String(service?.domain || 'global').toLowerCase()] || 'global';
    return `${artBase}${d}.svg`;
  }

  function esc(v){return String(v ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');}

  function inject() {
    if (document.getElementById('l5LiveShell')) return;
    const anchor = document.querySelector('.search-section');
    if (!anchor) return;
    const shell = document.createElement('section');
    shell.id = 'l5LiveShell';
    shell.className = 'l5-live-shell container';
    shell.innerHTML = `
      <div class="l5-live-toolbar">
        <div class="l5-live-title">ONE WORLD LIVE</div>
        <div id="l5State" class="l5-live-state"><span class="l5-live-dot"></span><span>Connecting…</span></div>
      </div>
      <div id="l5LiveGrid" class="l5-live-grid"></div>
      <div id="l5Metrics" class="l5-live-metrics"></div>
    `;
    anchor.insertAdjacentElement('afterend', shell);

    const search = document.createElement('section');
    search.className = 'l5-section container';
    search.id = 'l5UniversalSearch';
    search.innerHTML = `
      <div class="l5-section-head"><div><div class="eyebrow">DISCOVER</div><h2>Ask One World for something specific.</h2></div></div>
      <form id="l5SearchForm" class="l5-search-wrap"><input id="l5Query" type="search" autocomplete="off" placeholder="Hotels in Cairo, scholarships in Europe, doctors near me…"><button type="submit">Search One World</button></form>
      <div id="l5Results" class="l5-results"></div>
    `;
    shell.insertAdjacentElement('afterend', search);

    const feed = document.createElement('section');
    feed.className = 'l5-section container';
    feed.id = 'l5DiscoveryFeed';
    feed.innerHTML = `<div class="l5-section-head"><div><div class="eyebrow">LIVE DISCOVERY</div><h2>Move through One World, not a directory.</h2></div><span class="l5-live-state"><span class="l5-live-dot"></span><span>110 services online</span></span></div><div id="l5Feed" class="l5-feed"></div>`;
    search.insertAdjacentElement('afterend', feed);
  }

  function renderLiveCards(){
    const node=document.getElementById('l5LiveGrid'); if(!node) return;
    const list=preferred.map(id=>byId.get(id)).filter(Boolean).slice(0,3);
    const copy=[
      ['Live Travel','Search current flight discovery and travel services.'],
      ['Hotels & Places','Discover hotels and places around the world.'],
      ['Work & Opportunities','Explore jobs and economic opportunities.']
    ];
    node.innerHTML=list.map((s,i)=>`<article class="l5-card"><div class="l5-card-media" style="background-image:url('${imgFor(s)}')"></div><div class="l5-card-content"><div class="l5-card-kicker">${esc(copy[i]?.[0] || s.category || 'Live service')}</div><h3>${esc(s.name)}</h3><p>${esc(copy[i]?.[1] || s.description || 'Explore this One World service.')}</p><button class="l5-card-action" data-l5-service="${esc(s.id)}">Open live service →</button></div></article>`).join('');
    node.querySelectorAll('[data-l5-service]').forEach(btn=>btn.addEventListener('click',()=>{
      const id=btn.dataset.l5Service;
      const legacy=document.querySelector(`[data-service-id="${CSS.escape(id)}"]`);
      if(legacy){legacy.click();return;}
      location.hash='#/service/'+encodeURIComponent(id);
    }));
  }

  function renderFeed(){
    const node=document.getElementById('l5Feed'); if(!node) return;
    const list=preferred.map(id=>byId.get(id)).filter(Boolean).slice(0,8);
    node.innerHTML=list.map(s=>`<article class="l5-feed-card"><div class="l5-feed-image" style="background-image:url('${imgFor(s)}')"></div><div class="l5-feed-body"><h3>${esc(s.name)}</h3><p>${esc(s.description || s.category || '')}</p></div></article>`).join('');
  }

  async function refreshState(){
    const state=document.getElementById('l5State'); const metrics=document.getElementById('l5Metrics');
    try{
      const r=await fetch('/api/platform/live',{cache:'no-store'});
      const d=await r.json();
      if(!r.ok) throw new Error(d.error||`HTTP ${r.status}`);
      state.innerHTML=`<span class="l5-live-dot"></span><span>Live • ${new Date(d.serverTime).toLocaleTimeString()}</span>`;
      metrics.innerHTML=[['110','Services'],[String(d.liveCapabilities||0),'Live capabilities'],[String(d.discoveryCapabilities||0),'Discovery capabilities'],[String(d.languages||13),'Languages']].map(([a,b])=>`<div class="l5-metric"><strong>${esc(a)}</strong><span>${esc(b)}</span></div>`).join('');
    }catch(e){
      state.innerHTML=`<span class="l5-live-dot warn"></span><span>Limited connection</span>`;
      metrics.innerHTML=[['110','Services catalog'],['13','Languages'],['API','Ready'],['Offline','Fallback']].map(([a,b])=>`<div class="l5-metric"><strong>${esc(a)}</strong><span>${esc(b)}</span></div>`).join('');
    }
  }

  function liveIntent(query){
    const text = String(query || '').trim().toLowerCase();
    if (!text) return null;
    const rules = [
      { re: /hotel|hotels|فندق|فنادق/, service: 'travel-hotels' },
      { re: /job|jobs|career|وظيف|وظائف|عمل/, service: 'work-jobs' },
      { re: /scholarship|scholarships|منح|منحة/, service: 'education-education-scholarships' },
      { re: /weather|طقس|جو/, service: 'global-weather' },
      { re: /exchange rate|currency|سعر الصرف|عملة/, service: 'global-currency-exchange' },
      { re: /books?|book|كتب|كتاب/, service: 'education-books-resources' },
      { re: /research|paper|papers|بحث|أبحاث/, service: 'education-research' },
      { re: /doctor|doctors|clinic|hospital|طبيب|أطباء|عيادة|مستشفى/, service: 'health-medical-services' },
      { re: /pharmacy|pharmacies|صيدلية|صيدليات/, service: 'health-medical-services' },
      { re: /visa|visas|immigration|تأشيرة|تأشيرات|هجرة/, service: 'travel-visas-immigration' }
    ];
    return rules.find(item => item.re.test(text)) || null;
  }

  function inferLocation(query){
    const match = String(query || '').match(/(?:\bin\b|\bnear\b|\baround\b|\bفي\b|\bقرب\b|\bبالقرب من\b)\s+(.+)$/i);
    return match ? match[1].trim() : '';
  }

  async function universalSearch(query){
    const node=document.getElementById('l5Results'); if(!node) return;
    const q=query.trim();
    if(!q){node.innerHTML='<div class="l5-empty">Type something like “hotels in Cairo” or “scholarships in Europe”.</div>';return;}
    node.innerHTML='<div class="l5-empty">Searching One World…</div>';

    const intent = liveIntent(q);
    try{
      if(intent){
        const params = new URLSearchParams({ service:intent.service, q, lang:(window.OneWorldLanguage?.code || 'en'), limit:'6', offset:'0' });
        const location = inferLocation(q);
        if(location) params.set('location', location);
        if(intent.service === 'global-weather') params.set('location', location || q);
        const r = await fetch(`/api/service-action?${params.toString()}`, { cache:'no-store' });
        const d = await r.json();
        if(r.ok && Array.isArray(d.results) && d.results.length){
          node.innerHTML = `<div class="l5-result" style="grid-column:1/-1"><small>LIVE ${esc(d.provider || d.capability || 'SERVICE')}</small><h3>${esc(q)}</h3><p>${esc(String(d.count ?? d.results.length))} live results returned by One World.</p></div>` + d.results.slice(0,6).map(item=>`<article class="l5-result"><small>${esc(intent.service)}</small><h3>${esc(item.title || item.name || item.company || 'Result')}</h3><p>${esc(item.address || item.location || item.description || item.snippet || item.publisher || '')}</p>${item.thumbnail ? `<img loading="lazy" src="${esc(item.thumbnail)}" alt="" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:12px;margin-top:10px">` : ''}${item.url || item.website || item.link ? `<p><a href="${esc(item.url || item.website || item.link)}" target="_blank" rel="noopener noreferrer">Open result →</a></p>` : ''}</article>`).join('');
          return;
        }
        if(!r.ok) throw new Error(d.error || d.message || `HTTP ${r.status}`);
      }

      const r=await fetch(`/api/search?q=${encodeURIComponent(q)}`,{cache:'no-store'});
      const d=await r.json();
      if(!r.ok) throw new Error(d.error||`HTTP ${r.status}`);
      const results=Array.isArray(d.services)?d.services.slice(0,6):[];
      if(!results.length){node.innerHTML='<div class="l5-empty">No direct match. Try a more specific request such as “hotels in Cairo”, “jobs in Madrid”, or “scholarships in Germany”.</div>';return;}
      node.innerHTML=results.map(s=>`<article class="l5-result"><small>${esc(s.category||s.domain||'Service')}</small><h3>${esc(s.name)}</h3><p>${esc(s.description||'')}</p><button class="l5-card-action" data-open-service="${esc(s.id)}">Open service →</button></article>`).join('');
      node.querySelectorAll('[data-open-service]').forEach(btn=>btn.addEventListener('click',()=>{
        const legacy=document.querySelector(`[data-service-id="${CSS.escape(btn.dataset.openService)}"]`);
        legacy?.click();
      }));
    }catch(e){
      node.innerHTML=`<div class="l5-empty">One World is online, but this live provider is unavailable right now. Your service catalog remains available.</div>`;
    }
  }

  function wire(){
    document.getElementById('l5SearchForm')?.addEventListener('submit',e=>{e.preventDefault();universalSearch(document.getElementById('l5Query')?.value||'');});
  }

  function imageDecorate(){
    document.querySelectorAll('.ow-service-media .ow-service-image').forEach(node=>{
      const q=node.dataset?.imageQuery;
      if(!q || node.classList.contains('has-real-image')) return;
      const parent=node.closest('.ow-service-card');
      const serviceId=parent?.querySelector('[data-service-id]')?.dataset?.serviceId;
      const s=serviceId?byId.get(serviceId):null;
      if(s) node.style.backgroundImage=`url('${imgFor(s)}')`;
    });
  }

  function boot(){
    inject(); renderLiveCards(); renderFeed(); wire(); refreshState(); imageDecorate();
    setInterval(refreshState,15000);
    window.addEventListener('oneworld:language-changed',()=>setTimeout(()=>{renderFeed();renderLiveCards();imageDecorate();},50));
  }

  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot,{once:true}); else boot();
})();
