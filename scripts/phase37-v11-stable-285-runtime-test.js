const http=require('http'), fs=require('fs'), vm=require('vm');
function get(path){return new Promise((resolve,reject)=>{const req=http.request({host:'127.0.0.1',port:3000,path},res=>{let b='';res.on('data',c=>b+=c);res.on('end',()=>resolve({status:res.statusCode,body:b,headers:res.headers}))});req.on('error',reject);req.end()})}
(async()=>{
 const root=await get('/'); const services=await get('/api/services'); const live=await get('/api/platform/live');
 const html=root.body;
 const hasV11=html.includes('platform-v11.css?v=11')&&html.includes('platform-v11.js?v=11');
 const servicesData=JSON.parse(services.body);
 const count=Array.isArray(servicesData)?servicesData.length:(servicesData.data?.length||servicesData.services?.length||0);
 const hasLegacy=!html.includes('platform-v6.js')&&!html.includes('catalog-platform.js');
 const js=fs.readFileSync('app/js/platform-v11.js','utf8');
 const allVisible=!js.includes('items.slice(0,12)')&&js.includes('items.map(card).join');
 const arrows=js.includes('data-rail-prev')&&js.includes('data-rail-next');
 const footer=['footerContact','footerSecurity','footerComplaints','footerPrivacy'].every(x=>html.includes(x)&&js.includes(x));
 console.log(JSON.stringify({status:(root.status===200&&services.status===200&&live.status===200&&hasV11&&hasLegacy&&count===285&&allVisible&&arrows&&footer)?'PASS':'FAIL',root:root.status,services:services.status,live:live.status,serviceCount:count,hasV11,hasLegacy,allVisible,arrows,footer},null,2));
 if(!(root.status===200&&services.status===200&&live.status===200&&hasV11&&hasLegacy&&count===285&&allVisible&&arrows&&footer)) process.exit(1);
})().catch(e=>{console.error(e);process.exit(1)});
