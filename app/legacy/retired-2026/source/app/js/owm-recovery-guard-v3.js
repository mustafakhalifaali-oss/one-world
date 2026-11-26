(function(root){
  'use strict';
  const CORE=[
    'app/data/services.js',
    'app/js/service-options-v2.js'
  ];
  function requiredFiles(rootPath){return CORE.map(x=>rootPath.replace(/\/$/,'')+'/'+x)}
  function hasDestructiveRewrite(source){
    return /\b(?:rm\s+-rf|replaceChildren\s*\(|document\.body\.(?:innerHTML|replaceChildren)|ONE_WORLD_SERVICES\s*=\s*\[|ServiceOptionCatalogV2\s*=\s*\{)/.test(String(source||''));
  }
  function injectableIndex(original,index){
    const marker='one-world-global-launcher-v3.js';
    if(String(original).includes(marker))return String(original);
    const tag='<script src="js/owm-global-launcher-v3.js?v=20261008.1" defer></script>';
    if(/<\/body>/i.test(String(original))) return String(original).replace(/<\/body>/i,tag+'\n</body>');
    return String(original)+'\n'+tag+'\n';
  }
  const api={CORE,requiredFiles,hasDestructiveRewrite,injectableIndex};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.OneWorldRecoveryGuardV3=api;
})(typeof window!=='undefined'?window:globalThis);
