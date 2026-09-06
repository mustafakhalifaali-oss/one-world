const fs=require('fs');
const path=require('path');
const vm=require('vm');
const root=path.resolve(__dirname,'..');
function assert(ok,msg){if(!ok)throw new Error(msg)}
const src=fs.readFileSync(path.join(root,'app/js/service-runtime-mapper.js'),'utf8');
const sandbox={window:{}};vm.createContext(sandbox);vm.runInContext(src,sandbox);
const mapper=sandbox.window.OneWorldServiceRuntimeMapper;
assert(mapper && typeof mapper.plan==='function','runtime mapper missing');

const jobs=mapper.plan(
  {id:'work-jobs'},
  {action:['استكشف'],role:['تقنية'],employment:['عن بُعد'],seniority:['متوسط']},
  {city:'Cairo',country:'EG',currency:'USD',language:'ar'}
);
assert(jobs.query==='تقنية عن بُعد متوسط','jobs guided mapping incorrect');
assert(jobs.location==='Cairo','jobs location mapping incorrect');

const doctors=mapper.plan(
  {id:'health-doctors'},
  {action:['استكشف'],doctorType:['استشاري'],specialty:['قلب وشرايين'],service:['استشارة'],facility:['مستشفى']},
  {city:'Cairo',country:'EG'}
);
assert(!/استكشف/.test(doctors.query),'action leaked into health query');
assert(/قلب وشرايين/.test(doctors.query),'specialty missing');
assert(/مستشفى/.test(doctors.query),'facility missing');

const weather=mapper.plan(
  {id:'global-weather'},
  {forecast:['14 يومًا'],detail:['الأمطار','الرياح']},
  {city:'Cairo',country:'EG'}
);
assert(weather.days===14,'weather days mapping incorrect');

const hotel=mapper.plan(
  {id:'travel-hotels'},
  {stay:['منتجع'],rating:['4+'],amenities:['واي فاي','مسبح']},
  {city:'Cairo',country:'EG',currency:'USD'}
);
assert(/^hotel /.test(hotel.query),'hotel mapping missing');
assert(/منتجع/.test(hotel.query),'hotel stay missing');

console.log(JSON.stringify({
  status:'PASS',
  baseline:'V11+285',
  uiChanged:false,
  guidedRuntimeMapping:true,
  actionExcluded:true,
  jobs:true,
  doctors:true,
  weather:true,
  hotels:true,
  countryContext:true
},null,2));
