const fs=require('fs'); const vm=require('vm'); const path=require('path');
const root=path.resolve(__dirname,'..');
function syntax(rel){ const src=fs.readFileSync(path.join(root,rel),'utf8'); new vm.Script(src,{filename:rel}); }
['app/js/language.js','app/js/locale-catalogs.js','backend/routes/product.js'].forEach(syntax);
const langs=['ar','en','es','fr','pt','de','it','tr','zh','ja','ko','hi','ru'];
let total=0, translatedCore=0;
for(const code of langs){ const f=path.join(root,'app/data/i18n',code+'.json'); if(!fs.existsSync(f)) throw new Error('Missing locale '+code); const d=JSON.parse(fs.readFileSync(f,'utf8')); total += d._meta.keyCount; translatedCore += d._meta.keyCount - d._meta.untranslatedKeys.length; }
const product=fs.readFileSync(path.join(root,'backend/routes/product.js'),'utf8'); if(/passwordHash\s*:\s*legacyHash/.test(product)) throw new Error('legacy SHA-256 still used for new password storage'); if(!product.includes('scryptSync')) throw new Error('scrypt missing'); if(!product.includes('needsUpgrade')) throw new Error('migration missing');
console.log('PASS: L2/L3 foundation gate'); console.log('languages=13'); console.log('localeCatalogs=13'); console.log('uiKeys='+total); console.log('translatedCoreKeys='+translatedCore); console.log('passwordHash=scrypt'); console.log('legacyMigration=true');
