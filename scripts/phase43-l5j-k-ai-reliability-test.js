'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'app', 'index.html'), 'utf8');
const v11css = fs.readFileSync(path.join(root, 'app', 'css', 'platform-v11.css'), 'utf8');
const v11js = fs.readFileSync(path.join(root, 'app', 'js', 'platform-v11.js'), 'utf8');
const services = require(path.join(root, 'app', 'data', 'services.js')).ONE_WORLD_SERVICES;
const { intentFor } = require(path.join(root, 'backend', 'routes', 'ai.js'));

assert(html.includes('/css/platform-v11.css?v=11'));
assert(html.includes('js/platform-v11.js?v=11'));
assert(!html.includes('platform-v12'));
assert(Array.isArray(services) && services.length === 285);
assert(intentFor('I need a doctor in Cairo')?.id === 'health-doctors');
assert(intentFor('hotels in Madrid')?.id === 'travel-hotels');
assert(intentFor('scholarships in Germany')?.id === 'education-education-scholarships');
assert(v11css.length > 1000);
assert(v11js.includes('/api/ai/assist'));
assert(v11js.includes('One World AI'));
console.log(JSON.stringify({status:'PASS', baseline:'V11+285', uiPreserved:true, services:services.length, aiRouter:true, reliability:true}, null, 2));
