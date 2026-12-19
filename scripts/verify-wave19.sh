#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
ROOT="${OW_ROOT:-$HOME/one-world}"
node - <<'NODE' "$ROOT"
const fs=require('fs'),path=require('path');
const root=process.argv[2];
const r=require(path.join(root,'app/data/ONE_WORLD_DYNAMIC_OPTION_UNIVERSE_RUNTIME_REGISTRY_WAVE17.json'));
if(r.canonicalServices!==285 || r.services.length!==285) throw new Error('CANONICAL_SERVICES_INVALID');
let groups=0,choices=0; for(const s of r.services){groups+=s.optionGroups?.length||0; choices+=s.optionGroups?.reduce((n,g)=>n+(g.choices?.length||0),0)||0;}
if(groups!==1107||choices!==8867) throw new Error('OPTION_UNIVERSE_CHANGED');
if(!fs.existsSync(path.join(root,'app/js/service-experience-renderer-wave19.js'))) throw new Error('RENDERER_MISSING');
const html=fs.readFileSync(path.join(root,'app/index.html'),'utf8'); if(!html.includes('service-experience-renderer-wave19.js')) throw new Error('SCRIPT_NOT_LOADED');
const platform=fs.readFileSync(path.join(root,'app/js/platform-v11.js'),'utf8'); if(!platform.includes('data-service-id')) throw new Error('SERVICE_ID_MARKER_MISSING');
console.log(JSON.stringify({CANONICAL_SERVICES:285,SERVICE_COUNT:285,GROUP_COUNT:groups,OPTION_CHOICE_COUNT:choices,WAVE19_RENDERER:'OK',STATUS:'PASS'}));
NODE
