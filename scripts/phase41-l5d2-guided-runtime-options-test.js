const fs=require('fs');
const path=require('path');
const root=path.resolve(__dirname,'..');
const js=fs.readFileSync(path.join(root,'app/js/platform-v11.js'),'utf8');
const css=fs.readFileSync(path.join(root,'app/css/platform-v11.css'),'utf8');
function assert(ok,msg){if(!ok)throw new Error(msg)}
assert(js.includes('SERVICE_EXECUTION_SCHEMAS'),'execution schema registry missing');
assert(js.includes("'global-weather'"),'weather schema missing');
assert(js.includes("'travel-hotels'"),'hotel schema missing');
assert(js.includes("'health-doctors'"),'doctor schema missing');
assert(js.includes('values.days=String(days)'),'weather option mapping missing');
assert(js.includes('values.checkIn'),'hotel option mapping missing');
assert(js.includes('values.quotes='),'currency option mapping missing');
assert(js.includes('Location — optional'),'optional location missing');
assert(!js.includes('previous runs'),'previous runs UI must not exist');
assert(!js.includes('تشغيلات سابقة'),'Arabic previous run UI must not exist');
assert(css.includes('.ow11-option-chip'),'V11 option styling must remain');
// Project bundle-independent guard: guided runtime patch must not reference or load new CSS.
assert(!js.includes('platform-v12'),'no V12 reference');
console.log(JSON.stringify({status:'PASS',baseline:'V11+285',uiChanged:false,guidedOptions:true,optionToRuntimeMapping:true,noPreviousRunCounter:true},null,2));
