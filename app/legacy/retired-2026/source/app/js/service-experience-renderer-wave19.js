(function(){
  'use strict';
  const STATE = window.ONE_WORLD_SERVICE_EXPERIENCE || {};
  const TRANSACTIONAL = new Set(['book','purchase','pay','payment','checkout','reserve','order','subscribe']);
  const EXECUTABLE = new Set(['view','compare','search','explore','open','select','continue','save']);
  const LABELS={
    baggage:['الأمتعة','Baggage'],seatSelection:['اختيار المقعد','Seat selection'],mealPreference:['تفضيل الوجبة','Meal preference'],loyalty:['برنامج الولاء','Loyalty'],booking:['الحجز','Booking'],payment:['الدفع','Payment'],
    paymentTiming:['توقيت الدفع','Payment timing'],paymentMethod:['طريقة الدفع','Payment method'],cancellation:['الإلغاء','Cancellation'],roomSelection:['اختيار الغرفة','Room selection'],
    query:['استعلام إضافي','Additional query'],notes:['ملاحظات','Notes'],language:['اللغة','Language'],insurance:['التأمين','Insurance'],appointmentDate:['موعد الخدمة','Appointment date']
  };
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const label=k=>LABELS[k]||[k,k];
  const keyOf=f=>typeof f==='string'?f:String(f?.key||'').trim();
  const getExp=id=>STATE.services?.[id]||null;
  function inputType(key){
    if(/date|appointment/i.test(key)) return 'date';
    if(/passenger|rooms|adults|children|radius|count|quantity|age/i.test(key)) return 'number';
    return 'text';
  }
  function injectStyles(){
    if(document.getElementById('ow-wave19-style'))return;
    const s=document.createElement('style');s.id='ow-wave19-style';s.textContent=`
      .ow19-conditional{margin-top:12px;border:1px solid rgba(127,127,127,.22);border-radius:14px;padding:10px 12px}
      .ow19-conditional summary{cursor:pointer;font-weight:700}
      .ow19-conditional-note{font-size:.82rem;opacity:.72;margin:7px 0 10px}
      .ow19-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
      .ow19-action{border:1px solid rgba(127,127,127,.28);border-radius:10px;padding:8px 12px;background:transparent;cursor:pointer}
      .ow19-action[disabled]{opacity:.45;cursor:not-allowed}
      .ow19-gate{font-size:.78rem;opacity:.72;margin-top:6px}
      .ow19-invalid{outline:2px solid #d33!important}
    `;document.head.appendChild(s);
  }
  function addConditionalInputs(card,exp){
    const c=exp?.contract||{};const fields=(Array.isArray(c.conditionalInputs)?c.conditionalInputs:[]).map(keyOf).filter(Boolean);
    if(!fields.length || card.querySelector('[data-wave19-conditional]')) return;
    const structured=new Set((Array.isArray(c.structuredInputs)?c.structuredInputs:[]).map(keyOf));
    const unique=fields.filter(k=>!structured.has(k));
    if(!unique.length)return;
    const section=document.createElement('details');section.className='ow19-conditional';section.dataset.wave19Conditional='true';
    const summary=document.createElement('summary');summary.textContent=document.documentElement.dir==='rtl'?'مدخلات إضافية مشروطة':'Conditional / additional inputs';section.appendChild(summary);
    const note=document.createElement('div');note.className='ow19-conditional-note';note.textContent=document.documentElement.dir==='rtl'?'هذه المدخلات لا تصبح مطلوبة تلقائيًا؛ تُعرض لأنها جزء من عقد الخدمة، وتُستخدم فقط عندما يتطلبها مسار الخدمة أو المزود.':'These inputs are not made mandatory automatically. They are exposed because the service contract declares them and are used only when the service workflow or provider requires them.';section.appendChild(note);
    const grid=document.createElement('div');grid.className='ow11-form-grid';
    unique.forEach(k=>{const [ar,en]=label(k);const l=document.createElement('label');l.className='ow11-form-field';l.innerHTML=`<span>${esc(document.documentElement.dir==='rtl'?ar:en)}</span><input data-structured-field="${esc(k)}" type="${inputType(k)}" ${inputType(k)==='number'?'min="0"':''} />`;grid.appendChild(l)});
    section.appendChild(grid);card.querySelector('.ow11-form-grid.ow11-service-options')?.appendChild(section) || card.appendChild(section);
  }
  function addActionBar(card,exp){
    if(card.querySelector('[data-wave19-actions]'))return;
    const actions=Array.isArray(exp?.contract?.actions)?exp.contract.actions.map(String).filter(Boolean):[];
    if(!actions.length)return;
    const runtime=exp.runtime||{};const provider=exp.provider||{};const tx=exp.transaction||exp.contract?.transactionPolicy||{};
    const live=['LIVE','LIVE_DATA','LIVE_PLATFORM'].includes(String(runtime.executionState||'').toUpperCase());
    const hasProvider=Boolean(provider.provider||provider.family||provider.capabilityMode);
    const section=document.createElement('section');section.dataset.wave19Actions='true';section.className='ow19-actions';
    actions.forEach(action=>{
      const b=document.createElement('button');b.type='button';b.className='ow19-action';b.textContent=action;
      const transactional=TRANSACTIONAL.has(action.toLowerCase());
      const executable=EXECUTABLE.has(action.toLowerCase());
      if(transactional && !(live&&hasProvider)){
        b.disabled=true;b.title=document.documentElement.dir==='rtl'?'الإجراء المعاملاتي غير متاح حتى تتوفر قدرة المزود والتنفيذ والمتطلبات اللازمة.':'Transactional action is gated until provider capability, execution and required prerequisites are available.';
      } else if(executable){
        b.addEventListener('click',()=>{const run=document.getElementById('svcRun');if(run){run.click()}});
      } else {
        b.disabled=true;b.title=document.documentElement.dir==='rtl'?'الإجراء معرف في العقد لكنه غير موصول بالتنفيذ الحالي.':'Declared by the contract but not wired to executable runtime action yet.';
      }
      section.appendChild(b);
    });
    const gate=document.createElement('div');gate.className='ow19-gate';gate.textContent=(tx?.transactionalActions||'').toString().toUpperCase()==='CONDITIONAL' && !(live&&hasProvider)?(document.documentElement.dir==='rtl'?'المعاملات محكومة بالقدرة والتنفيذ؛ لن يظهر مسار حجز/دفع قابل للتنفيذ قبل تحقق المتطلبات.':'Transactions are capability-gated; no executable booking/payment path is exposed until prerequisites are verified.'):(document.documentElement.dir==='rtl'?'إجراءات الخدمة مأخوذة من Service Contract.':'Service actions are sourced from the Service Contract.');
    section.appendChild(gate);
    const anchor=card.querySelector('#svcRun');
    (anchor?.parentElement||card).after(section);
  }
  function validateStructured(card){
    let ok=true;card.querySelectorAll('[data-structured-field]').forEach(el=>{el.classList.remove('ow19-invalid');if(el.value && el.type==='date'){const d=new Date(el.value+'T00:00:00');if(Number.isNaN(d.getTime())){el.classList.add('ow19-invalid');ok=false}}if(el.value && el.type==='number' && Number(el.value)<0){el.classList.add('ow19-invalid');ok=false}});return ok;
  }
  function enhance(){
    const card=document.querySelector('#ow11ModalRoot .ow11-modal-card');if(!card)return;
    const marker=card.querySelector('[data-service-id]');const id=marker?.dataset.serviceId;if(!id)return;
    const exp=getExp(id);if(!exp)return;
    addConditionalInputs(card,exp);addActionBar(card,exp);
    const run=card.querySelector('#svcRun');if(run&&!run.dataset.wave19Bound){run.dataset.wave19Bound='true';run.addEventListener('click',e=>{if(!validateStructured(card)){e.stopImmediatePropagation();e.preventDefault();}} ,true)}
  }
  injectStyles();
  const obs=new MutationObserver(enhance);obs.observe(document.body,{childList:true,subtree:true});
  enhance();
  window.ONE_WORLD_SERVICE_EXPERIENCE_WAVE19={version:'19.0',enhance};
})();
