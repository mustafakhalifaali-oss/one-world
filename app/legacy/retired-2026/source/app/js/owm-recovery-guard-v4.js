'use strict';
const fs=require('fs'),path=require('path');
const CORE=[['app/data/services.js'],['app/js/service-options-v2.js']];
function bytes(p){return fs.readFileSync(p)}
function hash(p){return require('crypto').createHash('sha256').update(bytes(p)).digest('hex')}
function isRealV11(p){if(!fs.existsSync(p))return false;const s=fs.readFileSync(p,'utf8');return !/Placeholder replaced by installer/i.test(s)&&/platform-v11\.js/.test(s)}
function chooseSource(root){const primary=path.join(root,'app/platform-v11.html');if(isRealV11(primary))return primary;const dirs=fs.readdirSync(root,{withFileTypes:true}).filter(d=>d.isDirectory()&&/^one-world-smart-app-shell-backup-/.test(d.name)).map(d=>path.join(root,d.name)).sort().reverse();for(const d of dirs){const p=path.join(d,'index.html.before-smart-shell');if(isRealV11(p))return p}const v2=fs.readdirSync(root,{withFileTypes:true}).filter(d=>d.isDirectory()&&/^one-world-smart-runtime-v2-backup-/.test(d.name)).map(d=>path.join(root,d.name)).sort().reverse();for(const d of v2){const p=path.join(d,'app/index.html');if(isRealV11(p))return p}return null}
function destructive(src){return /rm\s+-rf\s+[^\n]*(app\/data|service-options-v2|services\.js)|document\.body\.replaceChildren|ONE_WORLD_MASTER_MAP\s*=/.test(src)}
module.exports={CORE,hash,chooseSource,isRealV11,destructive};
