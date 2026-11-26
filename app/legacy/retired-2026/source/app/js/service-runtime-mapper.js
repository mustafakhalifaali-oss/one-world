(function(root){
  'use strict';

  const EXCLUDED_GROUPS = new Set([
    'action'
  ]);

  const PREFERRED_GROUPS = {
    'travel-hotels': ['stay','rating','amenities','style'],
    'work-jobs': ['role','employment','seniority'],
    'education-education-scholarships': ['focus','level','status','funding','applicant'],
    'education-books-resources': ['topic','format','access'],
    'education-research': ['topic','format','access'],
    'health-doctors': ['doctorType','specialty','service','facility','preference'],
    'health-medicines-pharmacies': ['category','purpose','delivery'],
    'health-dental': ['procedure','specialty','preference'],
    'safety-government': ['procedure','applicant','source'],
    'safety-visas-documents': ['document','visaType','applicant','purpose'],
    'travel-visas-immigration': ['document','visaType','applicant','purpose'],
    'work-finance': ['finance','payment','view']
  };

  const SEMANTIC_HINTS = {
    doctorType: 'doctor',
    specialty: 'specialty',
    service: 'care service',
    facility: 'facility',
    procedure: 'procedure',
    category: 'category',
    purpose: 'purpose',
    stay: 'hotel stay',
    amenities: 'amenities',
    role: 'job role',
    employment: 'employment',
    seniority: 'seniority',
    topic: 'topic',
    format: 'format',
    access: 'access',
    focus: 'focus',
    level: 'level',
    applicant: 'applicant',
    source: 'official source',
    document: 'document',
    visaType: 'visa type',
    finance: 'finance',
    payment: 'payment',
    view: 'view'
  };

  function uniq(values){
    return [...new Set((values||[]).map(v=>String(v||'').trim()).filter(Boolean))];
  }

  function nonActionParts(selected, preferred){
    const ordered=[];
    const seen=new Set();
    const push=(key)=>{
      if(seen.has(key) || EXCLUDED_GROUPS.has(key)) return;
      const vals=uniq(selected[key]);
      if(!vals.length) return;
      seen.add(key);
      for(const value of vals) ordered.push(`${SEMANTIC_HINTS[key]||key}: ${value}`);
    };
    for(const key of preferred||[]) push(key);
    for(const key of Object.keys(selected||{})) push(key);
    return ordered;
  }

  function plan(service, selected, context){
    const id=String(service?.id||'');
    const c=context||{};
    const values={};
    const preferred=PREFERRED_GROUPS[id]||[];

    // The universal free-form q is generated from guided choices, never from a
    // required user text field. This gives provider adapters one normalized
    // semantic query even when the chosen provider has no facet API.
    const parts=nonActionParts(selected,preferred);
    if(parts.length){
      values.query=parts.join(' | ');
    }

    // Provider-aware mappings:
    if(id==='work-jobs'){
      const role=uniq(selected.role);
      const employment=uniq(selected.employment);
      const seniority=uniq(selected.seniority);
      const pieces=[];
      if(role.length) pieces.push(...role);
      if(employment.length) pieces.push(...employment);
      if(seniority.length) pieces.push(...seniority);
      if(pieces.length) values.query=uniq(pieces).join(' ');
      values.location=c.city||'';
    }

    if(id==='travel-hotels'){
      const pieces=[];
      for(const key of ['stay','rating','amenities','style']) pieces.push(...uniq(selected[key]));
      if(pieces.length) values.query=`hotel ${uniq(pieces).join(' ')}`;
      values.location=c.city||'';
      values.country=c.country||'';
      values.currency=c.currency||'USD';
    }

    if(id==='education-education-scholarships'){
      const pieces=[];
      for(const key of ['focus','level','applicant','funding','mode']) pieces.push(...uniq(selected[key]));
      if(pieces.length) values.query=uniq(pieces).join(' ');
      const status=uniq(selected.status)[0];
      if(status) values.status=status;
    }

    if(id==='education-books-resources' || id==='education-research' ||
       id==='education-courses-skills' || id==='education-technology' ||
       id==='education-languages-translation'){
      const pieces=[];
      for(const key of ['topic','format','access','level','focus','mode']) pieces.push(...uniq(selected[key]));
      if(pieces.length) values.query=uniq(pieces).join(' ');
    }

    if(id==='global-weather'){
      const forecast=uniq(selected.forecast);
      const selectedForecast=forecast[0]||'';
      values.days=/14/.test(selectedForecast)?14:/7/.test(selectedForecast)?7:/24/.test(selectedForecast)?1:7;
      const details=uniq(selected.detail);
      if(details.length) values.query=details.join(' ');
    }

    if(id==='work-finance'){
      const pieces=[];
      for(const key of ['finance','payment','view']) pieces.push(...uniq(selected[key]));
      if(pieces.length) values.query=uniq(pieces).join(' ');
    }

    if(id==='health-doctors' || id==='health-medicines-pharmacies' || id==='health-dental'){
      const pieces=[];
      const keys=PREFERRED_GROUPS[id]||[];
      for(const key of keys) pieces.push(...uniq(selected[key]));
      if(pieces.length) values.query=uniq(pieces).join(' ');
      if(c.city) values.location=c.city;
      if(c.country) values.country=c.country;
      values.radius='5000';
    }

    if(id==='safety-government' || id==='safety-visas-documents' || id==='travel-visas-immigration'){
      // Official-source routes remain country-scoped. Keep selected topics in
      // metadata for server-side auditing without pretending they are provider facets.
      values.topic=uniq(Object.values(selected).flat().filter(Boolean)).join(' | ');
      if(c.country) values.country=c.country;
    }

    return values;
  }

  root.OneWorldServiceRuntimeMapper={plan};
})(window);
