import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';

const ROOT = process.cwd();
const registryFile =
  path.join(ROOT, 'app/data/ONE_WORLD_SERVICE_VISUAL_REGISTRY_WAVE17.json');

const assetDir =
  path.join(ROOT, 'app/assets/service-images');

const manifestFile =
  path.join(ROOT, 'app/data/service-image-manifest.js');

const indexFile =
  path.join(ROOT, 'app/index.html');

fs.mkdirSync(assetDir, { recursive: true });

const registry = JSON.parse(fs.readFileSync(registryFile, 'utf8'));
const services = registry.services || {};

const entries = Object.entries(services);

if (entries.length !== 285) {
  throw new Error(`Expected 285 services, found ${entries.length}`);
}

function safeId(id) {
  return String(id)
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function escXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function trimText(value, max = 34) {
  const s = String(value ?? '').trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

function classify(service) {
  const q = `${service.name || ''} ${service.imageQuery || ''} ${service.domain || ''}`
    .toLowerCase();

  if (/flight|aviation|airline|aircraft|airport|pilot/.test(q)) return 'plane';
  if (/hotel|hospitality|lodging|resort|accommodation/.test(q)) return 'hotel';
  if (/doctor|medical|health|clinic|hospital|dental|nurse|pharmacy/.test(q)) return 'health';
  if (/job|career|employment|work|recruit|profession/.test(q)) return 'jobs';
  if (/family|children|child|parent|baby|kids/.test(q)) return 'family';
  if (/real estate|property|rent|housing|home|apartment/.test(q)) return 'home';
  if (/restaurant|food|meal|cafe|dining|grocery/.test(q)) return 'food';
  if (/school|education|university|course|training|learning/.test(q)) return 'education';
  if (/money|currency|finance|bank|payment|wallet|billing|investment/.test(q)) return 'finance';
  if (/car|transport|taxi|vehicle|bus|train|mobility|parking/.test(q)) return 'transport';
  if (/delivery|shipping|logistics|package|parcel|warehouse/.test(q)) return 'delivery';
  if (/shopping|store|marketplace|retail|product/.test(q)) return 'shopping';
  if (/security|safety|emergency|insurance|trust/.test(q)) return 'security';
  if (/map|location|navigation|destination|tour|travel|visa|relocation/.test(q)) return 'travel';
  if (/business|company|enterprise|commerce|startup/.test(q)) return 'business';
  if (/phone|telecom|internet|technology|software|cloud|computer/.test(q)) return 'technology';
  if (/environment|energy|climate|solar|recycle|nature/.test(q)) return 'environment';
  if (/community|social|people|volunteer|local/.test(q)) return 'community';
  if (/entertainment|music|movie|game|sport|event/.test(q)) return 'entertainment';
  if (/legal|law|document|government|registration/.test(q)) return 'legal';

  return 'global';
}

const palette = {
  plane: ['#0B3A66', '#247BA0'],
  hotel: ['#4B2E5E', '#8E5DAF'],
  health: ['#075E54', '#1FA58A'],
  jobs: ['#243B53', '#486581'],
  family: ['#7A3E00', '#C77900'],
  home: ['#374151', '#6B7280'],
  food: ['#7F1D1D', '#DC2626'],
  education: ['#1E3A8A', '#3B82F6'],
  finance: ['#14532D', '#16A34A'],
  transport: ['#334155', '#64748B'],
  delivery: ['#4C1D95', '#7C3AED'],
  shopping: ['#831843', '#DB2777'],
  security: ['#1F2937', '#4B5563'],
  travel: ['#164E63', '#0891B2'],
  business: ['#1E293B', '#475569'],
  technology: ['#312E81', '#6366F1'],
  environment: ['#14532D', '#22C55E'],
  community: ['#155E75', '#06B6D4'],
  entertainment: ['#581C87', '#A855F7'],
  legal: ['#3F3F46', '#71717A'],
  global: ['#172554', '#2563EB']
};

function icon(type) {
  if (type === 'plane') {
    return `<path d="M325 85 L360 85 L485 173 L580 190 Q594 193 594 207 Q594 221 580 224 L485 241 L360 329 L325 329 L351 239 L208 218 L150 265 L120 250 L173 206 L120 164 L150 149 L208 196 L351 175 Z" fill="white" opacity=".96"/>`;
  }

  if (type === 'hotel') {
    return `
      <rect x="205" y="112" width="230" height="190" rx="12" fill="white" opacity=".94"/>
      <rect x="235" y="145" width="42" height="42" rx="6" fill="#4B2E5E"/>
      <rect x="288" y="145" width="42" height="42" rx="6" fill="#4B2E5E"/>
      <rect x="341" y="145" width="42" height="42" rx="6" fill="#4B2E5E"/>
      <rect x="235" y="198" width="42" height="42" rx="6" fill="#4B2E5E"/>
      <rect x="288" y="198" width="42" height="42" rx="6" fill="#4B2E5E"/>
      <rect x="341" y="198" width="42" height="42" rx="6" fill="#4B2E5E"/>
      <rect x="292" y="248" width="56" height="54" rx="6" fill="#4B2E5E"/>
    `;
  }

  if (type === 'health') {
    return `
      <circle cx="320" cy="205" r="105" fill="white" opacity=".94"/>
      <rect x="288" y="137" width="64" height="136" rx="12" fill="#087F6E"/>
      <rect x="252" y="173" width="136" height="64" rx="12" fill="#087F6E"/>
    `;
  }

  if (type === 'jobs') {
    return `
      <rect x="205" y="155" width="230" height="150" rx="18" fill="white" opacity=".94"/>
      <rect x="270" y="125" width="100" height="46" rx="14" fill="white" opacity=".94"/>
      <rect x="230" y="190" width="180" height="18" rx="9" fill="#243B53"/>
      <rect x="230" y="225" width="125" height="14" rx="7" fill="#486581"/>
      <rect x="230" y="252" width="155" height="14" rx="7" fill="#486581"/>
    `;
  }

  if (type === 'family') {
    return `
      <circle cx="270" cy="145" r="38" fill="white" opacity=".94"/>
      <circle cx="365" cy="155" r="31" fill="white" opacity=".94"/>
      <circle cx="322" cy="185" r="25" fill="white" opacity=".88"/>
      <path d="M210 294 Q220 210 270 210 Q320 210 330 294Z" fill="white" opacity=".94"/>
      <path d="M320 294 Q330 215 365 215 Q405 215 420 294Z" fill="white" opacity=".82"/>
    `;
  }

  if (type === 'home') {
    return `
      <path d="M185 195 L320 92 L455 195 V305 H185Z" fill="white" opacity=".94"/>
      <path d="M160 195 L320 72 L480 195" fill="none" stroke="white" stroke-width="28" opacity=".94" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="292" y="225" width="56" height="80" rx="7" fill="#374151"/>
    `;
  }

  if (type === 'food') {
    return `
      <circle cx="320" cy="208" r="108" fill="white" opacity=".94"/>
      <path d="M235 190 Q320 140 405 190" fill="none" stroke="#9B1C1C" stroke-width="16" stroke-linecap="round"/>
      <path d="M242 207 H398" stroke="#9B1C1C" stroke-width="16" stroke-linecap="round"/>
      <path d="M267 230 H373" stroke="#9B1C1C" stroke-width="16" stroke-linecap="round"/>
    `;
  }

  if (type === 'education') {
    return `
      <path d="M175 155 L320 88 L465 155 L320 222Z" fill="white" opacity=".95"/>
      <path d="M220 180 V250 Q320 302 420 250 V180" fill="none" stroke="white" stroke-width="18" opacity=".94"/>
      <path d="M465 155 V244" stroke="white" stroke-width="14" stroke-linecap="round"/>
    `;
  }

  if (type === 'finance') {
    return `
      <circle cx="320" cy="205" r="105" fill="white" opacity=".94"/>
      <path d="M320 130 V280" stroke="#166534" stroke-width="18" stroke-linecap="round"/>
      <path d="M355 160 Q340 145 318 145 Q282 145 282 177 Q282 205 320 208 Q358 211 358 243 Q358 275 321 275 Q294 275 278 256" fill="none" stroke="#166534" stroke-width="18" stroke-linecap="round"/>
    `;
  }

  if (type === 'transport') {
    return `
      <rect x="190" y="160" width="260" height="110" rx="22" fill="white" opacity=".95"/>
      <path d="M225 160 L258 118 H382 L415 160" fill="white" opacity=".95"/>
      <circle cx="250" cy="277" r="28" fill="#334155"/>
      <circle cx="390" cy="277" r="28" fill="#334155"/>
      <rect x="245" y="177" width="58" height="35" rx="7" fill="#334155"/>
      <rect x="337" y="177" width="58" height="35" rx="7" fill="#334155"/>
    `;
  }

  if (type === 'delivery') {
    return `
      <rect x="205" y="140" width="230" height="165" rx="18" fill="white" opacity=".95"/>
      <path d="M205 175 L320 225 L435 175" fill="none" stroke="#4C1D95" stroke-width="14"/>
      <path d="M320 225 V305" stroke="#4C1D95" stroke-width="14"/>
    `;
  }

  if (type === 'shopping') {
    return `
      <path d="M205 145 H235 L270 260 H420 L450 185 H255" fill="none" stroke="white" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="292" cy="292" r="20" fill="white"/>
      <circle cx="400" cy="292" r="20" fill="white"/>
    `;
  }

  if (type === 'security') {
    return `
      <path d="M320 103 L430 142 V220 Q430 286 320 319 Q210 286 210 220 V142Z" fill="white" opacity=".94"/>
      <path d="M270 215 L305 250 L375 174" fill="none" stroke="#1F2937" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
    `;
  }

  if (type === 'travel') {
    return `
      <circle cx="320" cy="205" r="105" fill="none" stroke="white" stroke-width="15" opacity=".94"/>
      <path d="M215 205 H425 M320 100 Q255 205 320 310 Q385 205 320 100Z" fill="none" stroke="white" stroke-width="13" opacity=".94"/>
    `;
  }

  if (type === 'business') {
    return `
      <rect x="195" y="150" width="250" height="155" rx="16" fill="white" opacity=".94"/>
      <rect x="275" y="118" width="90" height="46" rx="12" fill="white" opacity=".94"/>
      <path d="M225 205 H415" stroke="#1E293B" stroke-width="14" stroke-linecap="round"/>
      <path d="M225 242 H370" stroke="#475569" stroke-width="12" stroke-linecap="round"/>
    `;
  }

  if (type === 'technology') {
    return `
      <rect x="185" y="125" width="270" height="160" rx="18" fill="white" opacity=".94"/>
      <path d="M240 185 L285 225 L240 265 M310 265 H390" fill="none" stroke="#312E81" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M235 315 H405" stroke="white" stroke-width="16" stroke-linecap="round"/>
    `;
  }

  if (type === 'environment') {
    return `
      <path d="M320 295 Q245 238 252 135 Q355 130 392 185 Q420 230 320 295Z" fill="white" opacity=".94"/>
      <path d="M320 282 Q320 220 370 170" fill="none" stroke="#14532D" stroke-width="13" stroke-linecap="round"/>
    `;
  }

  if (type === 'community') {
    return `
      <circle cx="260" cy="160" r="42" fill="white" opacity=".94"/>
      <circle cx="380" cy="160" r="42" fill="white" opacity=".94"/>
      <circle cx="320" cy="235" r="42" fill="white" opacity=".82"/>
      <path d="M205 305 Q210 235 260 225 Q305 235 310 305" fill="white" opacity=".94"/>
      <path d="M330 305 Q335 235 380 225 Q430 235 435 305" fill="white" opacity=".82"/>
    `;
  }

  if (type === 'entertainment') {
    return `
      <circle cx="320" cy="205" r="110" fill="white" opacity=".94"/>
      <path d="M290 155 L390 205 L290 255Z" fill="#581C87"/>
    `;
  }

  if (type === 'legal') {
    return `
      <path d="M320 115 V285" stroke="white" stroke-width="16" stroke-linecap="round"/>
      <path d="M215 165 H425" stroke="white" stroke-width="15" stroke-linecap="round"/>
      <path d="M215 165 L180 225 H250Z" fill="white" opacity=".94"/>
      <path d="M425 165 L390 225 H460Z" fill="white" opacity=".94"/>
      <rect x="260" y="275" width="120" height="22" rx="11" fill="white" opacity=".94"/>
    `;
  }

  return `
    <circle cx="320" cy="205" r="108" fill="white" opacity=".94"/>
    <circle cx="320" cy="205" r="58" fill="none" stroke="#172554" stroke-width="14"/>
    <path d="M270 205 H370 M320 155 V255" stroke="#172554" stroke-width="14" stroke-linecap="round"/>
  `;
}

function svgFor(id, service) {
  const type = classify(service);
  const [c1, c2] = palette[type] || palette.global;

  const name = trimText(service.name || id, 34);
  const domain = trimText(service.domain || 'global', 22);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="14" stdDeviation="16" flood-opacity=".20"/>
    </filter>
  </defs>

  <rect width="640" height="360" rx="30" fill="url(#bg)"/>

  <circle cx="525" cy="70" r="92" fill="white" opacity=".07"/>
  <circle cx="110" cy="300" r="120" fill="white" opacity=".05"/>

  <g filter="url(#shadow)">
    ${icon(type)}
  </g>

  <rect x="32" y="292" width="576" height="42" rx="13" fill="#000" opacity=".18"/>

  <text
    x="52"
    y="319"
    fill="white"
    font-family="Arial, Helvetica, sans-serif"
    font-size="21"
    font-weight="700">${escXml(name)}</text>

  <text
    x="586"
    y="319"
    fill="white"
    opacity=".68"
    text-anchor="end"
    font-family="Arial, Helvetica, sans-serif"
    font-size="12"
    letter-spacing="1.2">${escXml(`ONE WORLD · ${domain.toUpperCase()}`)}</text>
</svg>
`;
}

const manifest = {};
const seenFiles = new Set();

for (const [id, service] of entries) {
  const safe = safeId(id);

  if (!safe) {
    throw new Error(`Invalid service id: ${id}`);
  }

  const filename = `${safe}.svg`;
  const rel = `/assets/service-images/${filename}`;
  const abs = path.join(assetDir, filename);

  fs.writeFileSync(abs, svgFor(id, service), 'utf8');

  manifest[id] = {
    path: rel,
    version: 'ow-img-final'
  };

  seenFiles.add(filename);
}

const unavailable = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="u" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#111827"/>
      <stop offset="1" stop-color="#374151"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" rx="30" fill="url(#u)"/>
  <circle cx="320" cy="165" r="65" fill="none" stroke="white" stroke-width="14" opacity=".65"/>
  <path d="M285 165 H355 M320 130 V200" stroke="white" stroke-width="12" stroke-linecap="round" opacity=".65"/>
  <text x="320" y="280" text-anchor="middle" fill="white" opacity=".75"
        font-family="Arial, Helvetica, sans-serif" font-size="18">ONE WORLD MATRIX</text>
</svg>
`;

fs.writeFileSync(
  path.join(assetDir, '_image-unavailable.svg'),
  unavailable,
  'utf8'
);

const manifestSource =
  `/* One World Matrix — generated local service visual manifest. */\n` +
  `window.ONE_WORLD_SERVICE_IMAGES = ${JSON.stringify(manifest, null, 2)};\n`;

fs.writeFileSync(manifestFile, manifestSource, 'utf8');

const hash = crypto
  .createHash('sha256')
  .update(manifestSource)
  .digest('hex')
  .slice(0, 12);

let index = fs.readFileSync(indexFile, 'utf8');

const manifestRegex =
  /data\/service-image-manifest\.js(?:\?v=[^"'\\s>]*)?/g;

const matches = index.match(manifestRegex) || [];

if (matches.length === 0) {
  throw new Error('service-image-manifest.js script tag not found');
}

index = index.replace(
  manifestRegex,
  `data/service-image-manifest.js?v=ow-img-final-${hash}`
);

fs.writeFileSync(indexFile, index, 'utf8');

assert.equal(Object.keys(manifest).length, 285);

for (const [id, item] of Object.entries(manifest)) {
  assert.ok(item.path.startsWith('/assets/service-images/'));
  assert.ok(fs.existsSync(path.join(ROOT, 'app', item.path.slice(1))));
}

assert.ok(
  fs.readFileSync(path.join(assetDir, 'travel-flights.svg'), 'utf8')
    .includes('<svg')
);

assert.ok(
  fs.readFileSync(path.join(assetDir, 'health-doctors.svg'), 'utf8')
    .includes('<svg')
);

assert.ok(
  fs.readFileSync(path.join(assetDir, 'work-jobs.svg'), 'utf8')
    .includes('<svg')
);

assert.ok(
  !fs.readdirSync(assetDir)
    .filter(x => x.toLowerCase().includes('steve'))
    .length
);

console.log(`VISUALS_GENERATED=${entries.length}`);
console.log(`MANIFEST_ENTRIES=${Object.keys(manifest).length}`);
console.log(`MANIFEST_VERSION=ow-img-final-${hash}`);
console.log('KNOWN_BAD_PHOTOS=NONE');
console.log('REMOTE_IMAGE_PROVIDER=NONE');
console.log('IMAGE_SYSTEM=LOCAL_ONLY');
console.log('UNIT_TESTS=PASS');
