const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}
function write(rel, data) {
  const p = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, data);
}
function replaceOnce(rel, oldText, newText, label) {
  const cur = read(rel);
  if (!cur.includes(oldText)) throw new Error(`Anchor not found: ${label}`);
  write(rel, cur.replace(oldText, newText));
}
function copyFromPatch(name, targetRel) {
  const src = path.join(__dirname, '..', 'backend', 'providers', name);
  write(targetRel, fs.readFileSync(src, 'utf8'));
}

copyFromPatch('serpapi-jobs.js', 'backend/providers/serpapi-jobs.js');
copyFromPatch('serpapi-hotels.js', 'backend/providers/serpapi-hotels.js');

replaceOnce('backend/routes/service-actions.js',
  "const { searchWorks } = require('../providers/crossref');\n",
  "const { searchWorks } = require('../providers/crossref');\nconst { searchJobs } = require('../providers/serpapi-jobs');\nconst { searchHotels } = require('../providers/serpapi-hotels');\n",
  'service-action imports');
replaceOnce('backend/routes/service-actions.js',
  "  const offset = Number(url.searchParams.get('offset') || 0);\n",
  "  const offset = Number(url.searchParams.get('offset') || 0);\n  const cursor = url.searchParams.get('cursor') || '';\n",
  'service-action cursor');
replaceOnce('backend/routes/service-actions.js',
  "  try {\n    if (service === 'global-currency-exchange') {\n",
  `  try {\n    if (service === 'work-jobs') {\n      const data = await searchJobs({\n        query: query || 'jobs',\n        location,\n        languageCode: lang,\n        limit,\n        cursor\n      });\n      return json(res, 200, { service, capability: 'LIVE_SEARCH', ...data });\n    }\n\n    if (service === 'travel-hotels') {\n      const data = await searchHotels({\n        query: query || (location ? \`hotels in \${location}\` : 'hotels'),\n        countryCode: (url.searchParams.get('country') || '').toLowerCase(),\n        languageCode: lang,\n        checkIn: url.searchParams.get('checkIn') || '',\n        checkOut: url.searchParams.get('checkOut') || '',\n        adults: url.searchParams.get('adults') || 1,\n        currency: url.searchParams.get('currency') || 'USD',\n        cursor\n      });\n      return json(res, 200, { service, capability: 'LIVE_SEARCH', ...data });\n    }\n\n    if (service === 'global-currency-exchange') {\n`,
  'specialized routes');

const capsPath = 'app/data/launch-capabilities.json';
const caps = JSON.parse(read(capsPath));
if (caps['work-jobs']) {
  caps['work-jobs'].provider = 'serpapi_google_jobs';
  caps['work-jobs'].action = 'search_jobs';
}
if (caps['travel-hotels']) {
  caps['travel-hotels'].secondaryProvider = 'serpapi_google_hotels';
  caps['travel-hotels'].secondaryAction = 'search_offers';
}
write(capsPath, JSON.stringify(caps, null, 2) + '\n');

replaceOnce('app/js/catalog-platform.js',
  "    if (!['LIVE_SEARCH', 'LIVE_CONTENT', 'LIVE_DATA'].includes(mode)) return null;\n    return capability;\n",
  "    if (['LIVE_SEARCH', 'LIVE_CONTENT', 'LIVE_DATA'].includes(mode)) return capability;\n    if (service.id === 'travel-hotels' && capability.secondaryProvider === 'serpapi_google_hotels') {\n      return { ...capability, mode: 'LIVE_SEARCH', capability: 'LIVE_SEARCH', provider: capability.secondaryProvider, secondary: true };\n    }\n    return null;\n",
  'secondary provider config');
replaceOnce('app/js/catalog-platform.js',
  "    const location = form ? String(form.elements.location.value || '').trim() : '';\n    localStorage.setItem(`one_world_live_query_${service.id}`, q);\n",
  "    const location = form ? String(form.elements.location.value || '').trim() : '';\n    const cursor = more ? String(more.dataset.nextCursor || '') : '';\n    localStorage.setItem(`one_world_live_query_${service.id}`, q);\n",
  'cursor capture');
replaceOnce('app/js/catalog-platform.js',
  "    if (q) params.set('q', q);\n    if (location) params.set('location', location);\n",
  "    if (q) params.set('q', q);\n    if (location) params.set('location', location);\n    if (cursor) params.set('cursor', cursor);\n    if (service.id === 'travel-hotels' && form) {\n      const checkIn = form.elements.checkIn?.value || '';\n      const checkOut = form.elements.checkOut?.value || '';\n      const adults = form.elements.adults?.value || '1';\n      const country = form.elements.country?.value || '';\n      const currency = form.elements.currency?.value || 'USD';\n      if (checkIn) params.set('checkIn', checkIn);\n      if (checkOut) params.set('checkOut', checkOut);\n      if (adults) params.set('adults', adults);\n      if (country) params.set('country', country);\n      if (currency) params.set('currency', currency);\n    }\n",
  'hotel form params');
replaceOnce('app/js/catalog-platform.js',
  "        more.hidden = !data.hasMore;\n        more.dataset.nextOffset = data.nextOffset == null ? '' : String(data.nextOffset);\n",
  "        more.hidden = !data.hasMore;\n        more.dataset.nextOffset = data.nextOffset == null ? '' : String(data.nextOffset);\n        more.dataset.nextCursor = data.nextPageToken || '';\n",
  'cursor pagination');
replaceOnce('app/js/catalog-platform.js',
  "    } else if (discoveryConfig(service)) {\n      capability.innerHTML = discoveryPanel(service);\n      wireDiscoveryPanel(service, capability.querySelector('[data-discovery-panel]'));\n    } else if (liveSearchConfig(service)) {\n",
  "    } else if (service.id === 'travel-hotels' && liveSearchConfig(service)) {\n      capability.innerHTML = `${discoveryPanel(service)}${liveActionPanel(service)}`;\n      wireDiscoveryPanel(service, capability.querySelector('[data-discovery-panel]'));\n      wireLiveActionPanel(service, capability.querySelector('[data-live-action-panel]'));\n    } else if (discoveryConfig(service)) {\n      capability.innerHTML = discoveryPanel(service);\n      wireDiscoveryPanel(service, capability.querySelector('[data-discovery-panel]'));\n    } else if (liveSearchConfig(service)) {\n",
  'hotel dual panel');

console.log('Phase 1.4-C provider specialization applied');
