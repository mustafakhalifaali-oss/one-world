(function(){
  'use strict';
  const QUALITY_VERSION='19.2.1';
  const RELATION_LABELS=new Set([
    'hotels','hotel','resorts','resort','serviced apartments','apartments','car rental','car rentals','rental cars',
    'parking','cruises','cruise','ground transport','transport','local transport','road trips','sea trips','places and attractions',
    'visas','visa','immigration','relocation','motels','hostels','guest houses','guesthouse'
  ]);
  const VALUE_AR={
    'trip structure':'هيكل الرحلة','trip intent':'هدف الرحلة','traveller profile':'ملف المسافر','traveller count':'عدد المسافرين','date flexibility':'مرونة التاريخ',
    'destination':'الوجهة','origin':'نقطة الانطلاق','dates':'التواريخ','date':'التاريخ','departure date':'تاريخ المغادرة','return date':'تاريخ العودة','currency':'العملة','budget':'الميزانية',
    'baggage needs':'احتياجات الأمتعة','cabin preference':'درجة السفر','hotel preference':'تفضيل الفندق','airport preference':'تفضيل المطار',
    'visa requirement':'متطلبات التأشيرة','activities':'الأنشطة','ground transport':'النقل الأرضي','travel insurance':'تأمين السفر','passport requirement':'متطلبات جواز السفر',
    'accessibility':'إمكانية الوصول','language':'اللغة','duration':'المدة','vehicle needs':'احتياجات المركبة','pet travel':'السفر مع الحيوانات الأليفة','dietary needs':'الاحتياجات الغذائية',
    'one-way':'ذهاب فقط','round-trip':'ذهاب وعودة','multi-city':'مدن متعددة','open-jaw':'رحلة مفتوحة المسار','adults':'بالغون','children':'أطفال','infants':'رُضّع',
    'economy':'اقتصادية','premium economy':'اقتصادية ممتازة','business':'أعمال','first':'أولى','direct':'مباشر','one stop':'توقف واحد','multiple stops':'توقفات متعددة',
    'departure window':'نافذة المغادرة','arrival window':'نافذة الوصول','flexible dates':'تواريخ مرنة','preferred airline':'شركة الطيران المفضلة','excluded airline':'شركة الطيران المستبعدة',
    'origin airport':'مطار المغادرة','destination airport':'مطار الوصول','nearby airports':'مطارات قريبة','lowest fare':'أقل سعر','connection time':'مدة التوقف',
    'baggage':'الأمتعة','best value':'أفضل قيمة','shortest duration':'أقصر مدة','meal preference':'تفضيل الوجبة','assistance':'المساعدة','seat selection':'اختيار المقعد',
    'changeable':'قابل للتغيير','refundable':'قابل للاسترداد','fare family':'فئة السعر','taxes/fees':'الضرائب والرسوم','fare rules':'قواعد السعر','cancellation':'الإلغاء',
    'loyalty':'برنامج الولاء','country/market':'الدولة/السوق','corporate travel':'سفر الشركات',
    'doctor type':'نوع الطبيب','specialty':'التخصص','care service':'نوع الرعاية','facility':'المنشأة','service':'الخدمة','action':'الإجراء','location':'الموقع',
    'consultation':'استشارة','examination':'فحص','diagnosis':'تشخيص','follow-up':'متابعة','prevention':'وقاية','vaccination':'تطعيم','laboratory test':'فحص مختبري',
    'medical imaging':'تصوير طبي','medical procedure':'إجراء طبي','surgery':'جراحة','emergency':'طوارئ','home care':'رعاية منزلية','rehabilitation':'تأهيل','teleconsultation':'استشارة عن بعد',
    'search scope':'نطاق البحث','work schedule':'جدول العمل','workplace':'مكان العمل','application stage':'مرحلة التقديم',
    'search_scope':'نطاق البحث','work_schedule':'جدول العمل','application_stage':'مرحلة التقديم','tripType':'نوع الرحلة','travellers':'المسافرون','cabin':'درجة السفر','stops':'التوقفات','schedule':'الوقت والجدول','airports':'المطارات','airline':'شركات الطيران','fare':'الأسعار والتعرفة','preferences':'التفضيلات'
  };
  const GROUP_AR={
    action:'الإجراءات',type:'الخدمة',style:'النمط',service_option_universe:'خيارات الخدمة',tripType:'نوع الرحلة',travellers:'المسافرون',cabin:'درجة السفر',stops:'التوقفات',schedule:'الوقت والجدول',airports:'المطارات',airline:'شركات الطيران',fare:'الأسعار والتعرفة',baggage:'الأمتعة',preferences:'التفضيلات',stay:'نوع الإقامة',rating:'التقييم',amenities:'المزايا',doctorType:'نوع الطبيب',specialty:'التخصص',service:'الخدمة',facility:'المنشأة',search_scope:'نطاق البحث',work_schedule:'جدول العمل',workplace:'مكان العمل',application_stage:'مرحلة التقديم'
  };
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm=v=>String(v??'').trim().toLowerCase().replace(/[–—]/g,'-').replace(/_/g,' ').replace(/-/g,' ').replace(/\s+/g,' ');
  const humanKey=v=>String(v??'').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[_-]+/g,' ').replace(/\s+/g,' ').trim();
  const isRelated=v=>RELATION_LABELS.has(norm(v));
  function labelForValue(c,lang){
    const en=String(c?.en||c?.value||c?.ar||'');
    const ar=(c?.ar && norm(c.ar)!==norm(en) ? String(c.ar) : null) || VALUE_AR[norm(en)] || en;
    return lang==='ar'?ar:en;
  }
  function labelForGroup(g,lang){
    const en=String(g?.label?.en||g?.key||'');
    const key=String(g?.key||'');
    const ar=(g?.label?.ar && norm(g.label.ar)!==norm(en) ? String(g.label.ar) : null) || GROUP_AR[key] || VALUE_AR[norm(en)] || VALUE_AR[norm(key)] || humanKey(key) || en;
    return lang==='ar'?ar:(en||humanKey(key));
  }
  function clone(g){
    return {key:String(g?.key||'choice'),label:{ar:String(g?.label?.ar||g?.key||''),en:String(g?.label?.en||g?.key||'')},multiple:g?.multiple!==false,choices:Array.isArray(g?.choices)?g.choices.map(c=>({...c})):[]};
  }
  function addGroup(map,key,ar,en,choices){
    if(!map.has(key)) map.set(key,{key,label:{ar,en},multiple:true,choices:[]});
    const g=map.get(key); const seen=new Set(g.choices.map(c=>norm(c?.value||c?.en||c?.ar)));
    for(const raw of choices){const value=String(raw?.value||raw?.en||raw?.ar||raw||'').trim(); if(!value) continue; if(seen.has(norm(value))) continue; seen.add(norm(value)); g.choices.push({...raw,value,en:raw?.en||value,ar:raw?.ar||VALUE_AR[norm(raw?.en||value)]||value});}
  }
  function projectSpecialized(serviceId, universeChoices){
    const map=new Map();
    const atoms=Array.isArray(universeChoices)?universeChoices:[];
    const wanted = serviceId==='travel-flights' ? [
      ['tripType','نوع الرحلة','Trip type',['one-way','round-trip','multi-city','open-jaw']],
      ['travellers','المسافرون','Travellers',['adults','children','infants']],
      ['cabin','درجة السفر','Cabin',['economy','premium economy','business','first']],
      ['stops','التوقفات','Stops',['direct','one stop','multiple stops']],
      ['schedule','الوقت والجدول','Schedule',['flexible dates','departure window','arrival window']],
      ['airline','شركات الطيران','Airlines',['preferred airline','excluded airline']],
      ['airports','المطارات','Airports',['origin airport','destination airport','nearby airports']],
      ['fare','الأسعار والتعرفة','Fare',['lowest fare','connection time','best value','shortest duration','changeable','refundable','fare family','taxes/fees','fare rules','cancellation']],
      ['preferences','التفضيلات','Preferences',['baggage','meal preference','assistance','seat selection','loyalty','country/market','corporate travel']]
    ] : serviceId==='travel-hotels' ? [
      ['stay','نوع الإقامة','Stay',['hotel','apartment','hostel','guest house','motel','resort','villa','chalet','serviced apartment']],
      ['dates','التواريخ والإشغال','Dates & occupancy',['destination','check-in','check-out','flexible dates','nights','adults','children','infants','rooms']],
      ['rating','التقييم','Rating',['3+','4+','5','highest rated']],
      ['amenities','المزايا','Amenities',['wifi','breakfast','pool','parking','air conditioning','business centre','kitchen','view']],
      ['preferences','التفضيلات','Preferences',['brand','price','cancellation','payment timing','payment method','room selection']]
    ] : serviceId==='travel-local-transport' ? [
      ['transportMode','وسيلة النقل','Transport mode',['bus','metro','subway','tram','train','ferry','taxi','rideshare','walking connection','bicycle','motorcycle/two-wheeler']],
      ['route','المسار','Route',['origin','destination','waypoints']],
      ['time','الوقت','Time',['departure time','arrival time']],
      ['preferences','التفضيلات','Preferences',['fastest','cheapest','live departure','fare','ticketing']]
    ] : [];
    for(const [k,ar,en,vals] of wanted){
      const relevant=vals.filter(v=>atoms.some(a=>norm(a?.en||a?.value||a?.ar)===norm(v)));
      const selected=relevant.length?relevant:vals;
      addGroup(map,k,ar,en,selected.map(v=>({value:v,en:v,ar:VALUE_AR[norm(v)]||v})));
    }
    return Array.from(map.values()).filter(g=>g.choices.length);
  }
  function projectGroups(serviceId, raw){
    const source=Array.isArray(raw)?raw.map(clone):[];
    const universe=source.find(g=>g.key==='service_option_universe');
    const cleaned=[];
    for(const g of source){
      if(g.key==='action' || g.key==='service_option_universe') continue;
      if(g.key==='type' && norm(g.label?.en)==='travel service'){
        const own=g.choices.filter(c=>!isRelated(c?.en||c?.ar||c?.value));
        if(own.length){cleaned.push({...g,choices:own});}
        continue;
      }
      const choices=g.choices.filter(c=>!isRelated(c?.en||c?.ar||c?.value));
      if(!choices.length) continue;
      cleaned.push({...g,choices});
    }
    if(universe && ['travel-flights','travel-hotels','travel-local-transport'].includes(serviceId)) cleaned.push(...projectSpecialized(serviceId,universe.choices));
    return cleaned.map(g=>({...g,label:{ar:GROUP_AR[g.key]||g.label.ar||humanKey(g.key),en:g.label.en||humanKey(g.key)},choices:g.choices.map(c=>({ ...c,en:c.en||c.value||c.ar,ar:c.ar||VALUE_AR[norm(c.en||c.value||c.ar)]||c.en||c.value||c.ar }))})).filter(g=>g.choices.length);
  }
  function fieldsFor(experience){
    const f=experience?.contract?.structuredInputs;
    if(!Array.isArray(f)) return [];
    return f.map(x=>typeof x==='string'?x:String(x?.key||x?.name||'')).filter(Boolean);
  }
  function findMatchingGroup(experience,key){
    const groups=experience?.optionGroups || experience?.optionUniverse?.groups || [];
    const n=norm(key);
    return groups.find(g=>norm(g?.key)===n) || groups.find(g=>norm(g?.label?.en)===n) || null;
  }
  function renderStructuredInputs(service,experience,lang){
    const fields=fieldsFor(experience); if(!fields.length) return '';
    const explicit={origin:['نقطة الانطلاق','Origin'],destination:['الوجهة','Destination'],tripType:['نوع الرحلة','Trip type'],departureDate:['تاريخ المغادرة','Departure date'],returnDate:['تاريخ العودة','Return date'],passengers:['عدد المسافرين','Passengers'],cabinClass:['درجة السفر','Cabin class'],stops:['التوقفات','Stops'],checkIn:['تسجيل الوصول','Check-in'],checkOut:['تسجيل المغادرة','Check-out'],rooms:['الغرف','Rooms'],adults:['البالغون','Adults'],children:['الأطفال','Children'],country:['الدولة','Country'],location:['الموقع','Location'],language:['اللغة','Language'],insurance:['التأمين','Insurance'],appointmentDate:['موعد الخدمة','Appointment date']};
    const rows=fields.map(k=>{
      const pair=explicit[k]||[VALUE_AR[norm(k)]||humanKey(k),humanKey(k)];
      const title=lang==='ar'?pair[0]:pair[1];
      const type=/date/i.test(k)?'date':/(count|passenger|rooms|adults|children|radius)/i.test(k)?'number':'text';
      const group=findMatchingGroup(experience,k);
      if(group && Array.isArray(group.choices) && group.choices.length){
        const options=group.choices.map(c=>`<option value="${esc(c.value||c.en||c.ar||'')}">${esc(labelForValue(c,lang))}</option>`).join('');
        return `<label class="ow11-form-field ow19-structured-field"><span>${esc(title)}</span><select data-structured-field="${esc(k)}"><option value="">${esc(lang==='ar'?'اختر':'Select')}</option>${options}</select></label>`;
      }
      return `<label class="ow11-form-field ow19-structured-field"><span>${esc(title)}</span><input data-structured-field="${esc(k)}" name="${esc(k)}" type="${type}" ${type==='number'?'min="0"':''} autocomplete="off"></label>`;
    }).join('');
    return `<section class="ow19-structured"><div class="ow11-option-group-title">${lang==='ar'?'المدخلات الأساسية':'Core inputs'}</div><div class="ow11-form-grid">${rows}</div></section>`;
  }
  window.OneWorldExperienceQuality={QUALITY_VERSION,projectGroups,renderStructuredInputs,labelForGroup,labelForValue};
  if(!document.getElementById('ow19-2-quality-style')){const style=document.createElement('style');style.id='ow19-2-quality-style';style.textContent='.ow19-structured{margin:14px 0 4px;padding:12px;border:1px solid rgba(80,160,220,.22);border-radius:16px}.ow19-structured .ow11-form-field span{display:block;margin-bottom:6px}.ow19-quality-warning{padding:10px 12px;border-radius:12px;border:1px solid rgba(220,150,50,.25);font-size:.86rem}.ow11-option-group-title small{opacity:.68;font-weight:500}';document.head.appendChild(style);}
})();
