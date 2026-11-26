#!/usr/bin/env node
'use strict';
const e=require('./travel-runtime-contract-engine.js');
try { const r=e.assertRegistry(); console.log(JSON.stringify({state:'PASS',...r},null,2)); }
catch(err){ console.error(JSON.stringify({state:'BLOCKED',error:err.message},null,2)); process.exit(1); }
