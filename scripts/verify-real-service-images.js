const fs = require('fs');
const path = require('path');
const root = path.join(process.env.HOME, 'one-world');
const manifestPath = path.join(root,'app','data','service-image-manifest.js');
const attrPath = path.join(root,'app','data','service-image-attribution.json');
const uiPath = path.join(root,'app','js','platform-v11.js');
const htmlPath = fs.existsSync(path.join(root,'app','index.html')) ? path.join(root,'app','index.html') : path.join(root,'index.html');
const mtxt = fs.readFileSync(manifestPath,'utf8');
const manifest = JSON.parse(mtxt.replace(/^window\.ONE_WORLD_SERVICE_IMAGES\s*=\s*/, '').replace(/;\s*$/, ''));
const attr = JSON.parse(fs.readFileSync(attrPath,'utf8'));
const ids = Object.keys(manifest);
let missing = 0;
for (const id of ids) {
  const file = path.join(root, manifest[id].path.replace(/^\//,''));
  if (!fs.existsSync(file)) { console.log('MISSING', id, manifest[id].path); missing++; }
}
const ui = fs.readFileSync(uiPath,'utf8');
const html = fs.readFileSync(htmlPath,'utf8');
if (ui.includes('/assets/l5/')) throw new Error('Legacy /assets/l5/ reference remains');
if (!ui.includes('window.ONE_WORLD_SERVICE_IMAGES')) throw new Error('Image manifest not referenced in UI');
if (!html.includes('data/service-image-manifest.js')) throw new Error('Manifest script is not loaded before V11');
if (ids.length !== 285) throw new Error(`Manifest count ${ids.length}, expected 285`);
if (Object.keys(attr).length !== 285) throw new Error(`Attribution count ${Object.keys(attr).length}, expected 285`);
if (missing) throw new Error(`${missing} image files missing`);
console.log(`IMAGE_VERIFY_OK 285/285`);
