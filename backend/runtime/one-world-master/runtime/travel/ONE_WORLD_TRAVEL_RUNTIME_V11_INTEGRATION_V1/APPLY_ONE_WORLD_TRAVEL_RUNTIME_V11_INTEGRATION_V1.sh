#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
PROJECT="${ONE_WORLD_HOME:-$HOME/one-world}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT"
STAMP="$(date +%Y%m%d-%H%M%S)"
RECOVERY=".recovery/travel-runtime-v11-integration-$STAMP"
mkdir -p "$RECOVERY" backend/runtime/travel-contract-engine backend/routes app/data
for f in app/js/platform-v11.js backend/server.js backend/routes/service-actions.js; do [ -f "$f" ] && { mkdir -p "$RECOVERY/$(dirname "$f")"; cp -p "$f" "$RECOVERY/$f"; }; done
cp -p "$SCRIPT_DIR/ONE_WORLD_TRAVEL_RUNTIME_V11_REGISTRY_V1.json" app/data/
cp -p "$SCRIPT_DIR/travel-runtime-v11.js" backend/runtime/travel-contract-engine/
cp -p "$SCRIPT_DIR/ONE_WORLD_TRAVEL_RUNTIME_V11_REGISTRY_V1.json" backend/runtime/travel-contract-engine/
cp -p "$SCRIPT_DIR/travel-runtime-contract-route.js" backend/routes/
cp -p "$SCRIPT_DIR/travel-runtime-v11-ui.js" app/js/
node - <<'NODE'
const fs=require('fs');
const p='app/js/platform-v11.js';
let s=fs.readFileSync(p,'utf8');
if(!s.includes('ONE_WORLD_TRAVEL_RUNTIME_V11_INTEGRATION_V1')){
  s=s.replace('  let capabilityRegistry={};', `  let capabilityRegistry={};
  let OneWorldTravelRuntimeContracts=window.OneWorldTravelRuntimeContracts||null;
  window.OneWorldTravelRuntimeContracts=OneWorldTravelRuntimeContracts;
  const ONE_WORLD_TRAVEL_RUNTIME_V11_INTEGRATION_V1=true;`);
  const oldPickStart=s.indexOf('  function pickOptionGroups(s){');
  const oldPickEnd=s.indexOf('  function optionLabel(item)',oldPickStart);
  if(oldPickStart<0||oldPickEnd<0) throw new Error('PICK_BLOCK_NOT_FOUND');
  const newPick=`  function pickOptionGroups(s){
    const runtime=window.OneWorldTravelContractUI?.buildUniverseGroups?.(s);
    if(runtime&&runtime.length) return runtime;
    const catalog=window.OneWorldServiceOptionCatalogV2?.profiles?.[s.id];
    if(Array.isArray(catalog)&&catalog.length) return catalog;
    const specific=SPECIAL_OPTION_RULES.find(r=>r.re.test(String(s.id||'')));
    if(specific) return specific.groups.map(g=>({key:g[0],label:{ar:g[1],en:g[2]},multiple:false,choices:g[3].map(x=>({value:x,en:x,ar:x}))}));
    const d=domainOf(s); return (COMMON_GROUPS[d[0]]||COMMON_GROUPS.global).map(g=>({key:g[0],label:{ar:g[1],en:g[2]},multiple:false,choices:g[3].map(x=>({value:x,en:x,ar:x}))}));
  }
`;
  s=s.slice(0,oldPickStart)+newPick+s.slice(oldPickEnd);
  const formStart=s.indexOf('  function buildServiceForm(s){');
  const formEnd=s.indexOf('  function selectedOptions()',formStart);
  if(formStart<0||formEnd<0) throw new Error('FORM_BLOCK_NOT_FOUND');
  const newForm=`  function buildServiceForm(s){
    const contractFields=window.OneWorldTravelContractUI?.buildFields?.(s)||'';
    return \`<div class="ow11-guided-note">\${lang()==='ar'?'اختر من الخيارات المناسبة للخدمة فقط. لا تحتاج إلى كتابة ما تريد. يمكنك تحديد الدولة والمدينة اختياريًا.':'Choose from service-specific options. No free-text search is required. Country and city are optional.'}</div>\${contractFields}\${buildSpecialControls(s)}\${buildOptionGroups(s)}\${buildLocationControls(s)}\`;
  }
`;
  s=s.slice(0,formStart)+newForm+s.slice(formEnd);
  const qStart=s.indexOf('  function queryFromForm(s){');
  const qEnd=s.indexOf('  function serviceEndpoint(id,v)',qStart);
  if(qStart<0||qEnd<0) throw new Error('QUERY_BLOCK_NOT_FOUND');
  let q=s.slice(qStart,qEnd);
  q=q.replace('    const selected=selectedOptions();\n    const values={};','    const selected=selectedOptions();\n    const contractFields={};\n    document.querySelectorAll(\'[data-contract-field]\').forEach(el=>{const v=String(el.value||\'\').trim();if(v)contractFields[el.dataset.contractField]=v;});\n    const values={...contractFields};');
  s=s.slice(0,qStart)+q+s.slice(qEnd);
  const bootNeedle='  async function boot(){wire();renderAll();';
  if(!s.includes(bootNeedle)) throw new Error('BOOT_ANCHOR_NOT_FOUND');
  const bootReplacement=`  async function boot(){wire();
    try{const r=await fetch('/data/ONE_WORLD_TRAVEL_RUNTIME_V11_REGISTRY_V1.json',{cache:'no-store'});if(r.ok){OneWorldTravelRuntimeContracts=await r.json();window.OneWorldTravelRuntimeContracts=OneWorldTravelRuntimeContracts;}}catch{}
    try{await new Promise(resolve=>{const sc=document.createElement('script');sc.src='js/travel-runtime-v11-ui.js?v=1';sc.onload=resolve;sc.onerror=resolve;document.head.appendChild(sc);});}catch{}
    renderAll();`;
  s=s.replace(bootNeedle,bootReplacement,1);
  fs.writeFileSync(p,s);
}
NODE
node - <<'NODE'
const fs=require('fs'); const p='backend/server.js'; let s=fs.readFileSync(p,'utf8');
if(!s.includes("travelRuntimeContractRoute")){
 s=s.replace("const { serviceActionsRoute } = require('./routes/service-actions');", "const { serviceActionsRoute } = require('./routes/service-actions');\nconst { travelRuntimeContractRoute } = require('./routes/travel-runtime-contract-route');");
 s=s.replace("  const handledServiceActions = await serviceActionsRoute(req, res);", "  const handledTravelRuntimeContract = await travelRuntimeContractRoute(req, res);\n  if (handledTravelRuntimeContract !== false) { return handledTravelRuntimeContract; }\n\n  const handledServiceActions = await serviceActionsRoute(req, res);");
 fs.writeFileSync(p,s);
}
NODE
node - <<'NODE'
const e=require('./backend/runtime/travel-contract-engine/travel-runtime-v11');
const r=e.assert(); if(!r.ok)process.exit(2);
const fs=require('fs'); const p='app/data/services.js'; const m=require('./app/data/services.js'); if(m.ONE_WORLD_SERVICES.length!==285)throw new Error('EXPECTED_285');
if(!fs.existsSync('app/data/ONE_WORLD_TRAVEL_RUNTIME_V11_REGISTRY_V1.json'))throw new Error('REGISTRY_MISSING');
console.log(JSON.stringify({status:'APPLIED',canonicalServices:285,travelContracts:r.canonicalServices,optionAtoms:r.optionAtoms,recovery:process.env.RECOVERY||null},null,2));
NODE
node --check app/js/platform-v11.js
node --check backend/server.js
node --check backend/routes/travel-runtime-contract-route.js
cat > "$RECOVERY/APPLICATION_RECORD.json" <<EOF
{"artifact":"ONE_WORLD_TRAVEL_RUNTIME_V11_INTEGRATION_V1","appliedAt":"$(date -Iseconds)","target":"$PROJECT","canonicalServices":285,"travelContracts":13,"optionAtoms":545,"status":"APPLIED_WITH_AUTOMATED_STRUCTURAL_CHECKS","recovery":"$RECOVERY"}
EOF
echo "APPLIED=$PROJECT"
echo "RECOVERY=$PROJECT/$RECOVERY"
