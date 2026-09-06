const fs=require('fs');
const path=require('path');
const http=require('http');
const root=path.resolve(__dirname,'..');
const app=path.join(root,'app');
function countServices(){const s=fs.readFileSync(path.join(app,'data','services.js'),'utf8');const m=s.match(/285 core catalog services/);return Boolean(m);}
function start(){return new Promise((resolve,reject)=>{const s=http.createServer((req,res)=>{let u=decodeURIComponent((req.url||'/').split('?')[0]);if(u==='/')u='/index.html';const safe=path.normalize(path.join(app,u));if(!safe.startsWith(app)||!fs.existsSync(safe)||fs.statSync(safe).isDirectory()){res.statusCode=404;return res.end('not found')}const ext=path.extname(safe);const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'};res.statusCode=200;res.setHeader('Content-Type',types[ext]||'text/plain');res.end(fs.readFileSync(safe));});s.listen(0,'127.0.0.1',()=>resolve([s,s.address().port]));s.on('error',reject);});}
function get(port,p){return new Promise((resolve,reject)=>{const r=http.get({host:'127.0.0.1',port,path:p},res=>{let b='';res.on('data',c=>b+=c);res.on('end',()=>resolve({status:res.statusCode,body:b,headers:res.headers}));});r.on('error',reject);});}
(async()=>{const [server,port]=await start();try{const rootRes=await get(port,'/');const css=await get(port,'/css/platform-v11.css?v=11');const js=await get(port,'/js/platform-v11.js?v=11');const html=rootRes.body;const sourceJs=fs.readFileSync(path.join(app,'js','platform-v11.js'),'utf8');const sourceCss=fs.readFileSync(path.join(app,'css','platform-v11.css'),'utf8');const checks={
  root200:rootRes.status===200,
  css200:css.status===200,
  js200:js.status===200,
  v11Entry:html.includes('/css/platform-v11.css?v=11')&&html.includes('js/platform-v11.js?v=11'),
  noV6Entry:!html.includes('platform-v6.js'),
  noCatalogEntry:!html.includes('catalog-platform.js'),
  services285:countServices(),
  responsiveContainment:sourceCss.includes('html,body{width:100%;max-width:100%;overflow-x:hidden}')&&sourceCss.includes('.ow11-service-row{width:100%;max-width:100%;min-width:0;direction:ltr'),
  arrowControls:sourceJs.includes('data-rail-prev')&&sourceJs.includes('data-rail-next'),
  accountAction:sourceJs.includes("$('#accountBtn').onclick=openAccount"),
  businessAction:sourceJs.includes("$('#businessBtn').onclick=openBusiness"),
  languageAction:sourceJs.includes("$('#languageBtn').onclick=openLanguage"),
  currencyAction:sourceJs.includes("$('#currencyBtn').onclick=openCurrency"),
  footerSecurity:html.includes('id="footerSecurity"'),
  footerComplaints:html.includes('id="footerComplaints"'),
  footerContact:html.includes('id="footerContact"'),
  footerAccessibility:html.includes('id="footerAccessibility"'),
  footerTerms:html.includes('id="footerTerms"')
};
const failed=Object.entries(checks).filter(([,v])=>!v);console.log(JSON.stringify({status:failed.length?'FAIL':'PASS',checks,failed:failed.map(([k])=>k)},null,2));if(failed.length)process.exitCode=2;}finally{server.close();}})().catch(e=>{console.error(e.stack);process.exit(1)});
