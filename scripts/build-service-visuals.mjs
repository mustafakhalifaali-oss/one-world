#!/usr/bin/env node
/**
 * One World Matrix — deterministic local service visual builder.
 *
 * Goals:
 *  - 285 services -> 285 local SVG assets, one per service.
 *  - No remote image API, no Openverse/Wikimedia dependency, no 429.
 *  - Every SVG embeds its own service id/domain metadata.
 *  - Manifest is generated from the same source of truth as the catalog.
 *
 * Usage from ~/one-world:
 *   node scripts/build-service-visuals.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = process.cwd();
const SERVICES_FILE = path.join(ROOT, 'app', 'data', 'services.js');
const OUT_DIR = path.join(ROOT, 'app', 'assets', 'service-images');
const MANIFEST_FILE = path.join(ROOT, 'app', 'data', 'service-image-manifest.js');
const EXPECTED_SERVICES = 285;

function die(message) {
  console.error(`IMAGE_BUILD_FAIL: ${message}`);
  process.exit(1);
}

if (!fs.existsSync(SERVICES_FILE)) die(`missing ${SERVICES_FILE}`);
const data = require(SERVICES_FILE);
const services = Array.isArray(data.ONE_WORLD_SERVICES) ? data.ONE_WORLD_SERVICES : [];
if (services.length !== EXPECTED_SERVICES) {
  die(`catalog count is ${services.length}; expected ${EXPECTED_SERVICES}`);
}

function safeId(id) {
  return String(id).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);
}
function escXml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
}
function hash32(s) {
  return crypto.createHash('sha256').update(String(s)).digest('hex');
}
function num(hash, offset=0) {
  return parseInt(hash.slice(offset, offset + 6), 16);
}

const domainPalettes = {
  travel: ['#071C2E', '#0D4A67', '#43D9FF'],
  living: ['#121C2A', '#275A63', '#62E5C7'],
  work: ['#12192B', '#3E4C91', '#B3B9FF'],
  education: ['#17152A', '#5C4B97', '#C8B5FF'],
  health: ['#102126', '#26736A', '#7DEEDB'],
  safety: ['#171B27', '#51486F', '#FFCC72'],
  food: ['#231A16', '#8A4D3A', '#FFB68F'],
  daily: ['#162026', '#396071', '#8DD5F0'],
  technology: ['#0C1827', '#274D86', '#77C7FF'],
  community: ['#1C1826', '#71416E', '#F4A9D8'],
  entertainment: ['#1B1624', '#6E3C8F', '#DD8BFF'],
  environment: ['#10231C', '#2E6B4F', '#8AE0A9'],
  global: ['#0D1D2C', '#245E79', '#8BD7FF'],
};

const kindRules = [
  [/fighter|military|mig-?29|air force|warplane/i, 'globe'],
  [/flight|airline|airport|air travel|aviation/i, 'plane'],
  [/hotel|hospitality|hostel|resort|lodging/i, 'hotel'],
  [/parking/i, 'parking'],
  [/transport|taxi|mobility|trip|car|vehicle|moving|relocation/i, 'car'],
  [/visa|immigration|passport|government|documents?|identity|verification/i, 'document'],
  [/real estate|rent|buy|housing|home|house|childcare|elder care|pet/i, 'home'],
  [/cleaning|repair|maintenance|utility|utilities|moving/i, 'tools'],
  [/job|career|work|freelanc|internship|professional|business|startup|merchant|marketplace|sales|marketing|analytics/i, 'work'],
  [/finance|bank|payment|wallet|currency|exchange|gold|metals|money|invoice|credit|refund|billing|subscription/i, 'money'],
  [/school|education|learning|course|skills|research|scholarship|book|language|translation|certificate|literacy/i, 'education'],
  [/doctor|nurse|health|medical|medicine|pharmacy|dental|vision|wellbeing|care/i, 'health'],
  [/safety|emergency|legal|security|privacy|crisis|disaster|fraud|complaint|report|sos|scam|cyber/i, 'shield'],
  [/restaurant|food|grocery|shopping|fashion|electronics|baby|beauty|orders|product|delivery/i, 'shop'],
  [/delivery|package|printing|documents|orders|bookings|appointments|reservations/i, 'package'],
  [/phone|telecom|internet|cloud|software|technology|ai|digital|connectivity|device|messages|inbox|notifications/i, 'tech'],
  [/family|community|relationship|social|volunteer|charit|donation|neighborhood|local organizations|events|sports|fitness/i, 'people'],
  [/movie|media|music|arts|culture|gaming|entertainment|leisure|sports/i, 'media'],
  [/environment|recycling|sustainability|nature|clean energy|agriculture|animals|wildlife/i, 'leaf'],
  [/map|location|nearby|destination|place|country|timezone|weather|news|information|opportunities/i, 'globe'],
];

function getKind(service) {
  const text = `${service.id} ${service.name} ${service.description || ''}`;
  for (const [re, kind] of kindRules) if (re.test(text)) return kind;
  return domainPalettes[service.domain] ? 'globe' : 'document';
}

function icon(kind, accent, seed) {
  const n = seed % 3;
  switch (kind) {
    case 'plane': return `<g transform="translate(0 ${n*4})" fill="none" stroke="${accent}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><path d="M610 170l105 250-105 60-75-40 36 205-48 29-70-230-126 115-36-32 125-158-45-117 47-20 98 105z"/></g>`;
    case 'hotel': return `<g fill="none" stroke="${accent}" stroke-width="14" stroke-linejoin="round"><path d="M430 590V245h280v345"/><path d="M390 590h360"/><path d="M505 340h40v55h-40zM595 340h40v55h-40zM505 440h40v55h-40zM595 440h40v55h-40z"/><path d="M535 590v-92h90v92"/></g>`;
    case 'parking': return `<g fill="none" stroke="${accent}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"><circle cx="560" cy="390" r="190"/><path d="M510 500V280h90c80 0 100 120 0 120h-90"/></g>`;
    case 'car': return `<g fill="none" stroke="${accent}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><path d="M330 505l50-150q12-35 50-35h245q38 0 50 35l50 150v95H330z"/><path d="M386 392h333"/><circle cx="430" cy="600" r="38"/><circle cx="690" cy="600" r="38"/></g>`;
    case 'document': return `<g fill="none" stroke="${accent}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><path d="M430 180h220l85 85v345H430z"/><path d="M650 180v100h85M485 375h190M485 445h190M485 515h135"/></g>`;
    case 'home': return `<g fill="none" stroke="${accent}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><path d="M300 410l260-205 260 205v240H300z"/><path d="M485 650V510h150v140"/><path d="M410 370h300"/></g>`;
    case 'tools': return `<g fill="none" stroke="${accent}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><path d="M360 580l170-170 120 120-170 170z"/><path d="M575 350l55-55 55 55-55 55zM700 475l55-55 55 55-55 55z"/></g>`;
    case 'work': return `<g fill="none" stroke="${accent}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><rect x="345" y="330" width="430" height="300" rx="28"/><path d="M475 330v-55h170v55M345 430h430M540 430v65h40v-65"/><path d="M430 520h100M590 520h100"/></g>`;
    case 'money': return `<g fill="none" stroke="${accent}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><rect x="315" y="280" width="490" height="280" rx="38"/><circle cx="560" cy="420" r="70"/><path d="M450 360c-45 0-70 25-70 60s25 60 70 60M670 360c45 0 70 25 70 60s-25 60-70 60"/></g>`;
    case 'education': return `<g fill="none" stroke="${accent}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><path d="M310 365l250-125 250 125-250 125z"/><path d="M415 420v110c90 70 200 70 290 0V420"/><path d="M810 380v135"/></g>`;
    case 'health': return `<g fill="none" stroke="${accent}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"><path d="M560 650C440 565 345 480 345 370c0-70 56-120 125-120 40 0 75 18 90 55 15-37 50-55 90-55 69 0 125 50 125 120 0 110-95 195-215 280z"/><path d="M560 335v180M470 425h180"/></g>`;
    case 'shield': return `<g fill="none" stroke="${accent}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"><path d="M560 190l220 85v155c0 130-95 230-220 270-125-40-220-140-220-270V275z"/><path d="M470 450l60 60 125-135"/></g>`;
    case 'shop': return `<g fill="none" stroke="${accent}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><path d="M330 325h460l-45 315H375z"/><path d="M365 325l45-105h300l45 105M430 395h260"/><path d="M475 500h170"/></g>`;
    case 'package': return `<g fill="none" stroke="${accent}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><path d="M340 340l220-110 220 110-220 110zM340 340v245l220 115 220-115V340M560 450v250"/><path d="M450 285l220 110"/></g>`;
    case 'tech': return `<g fill="none" stroke="${accent}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><rect x="355" y="250" width="410" height="310" rx="30"/><path d="M470 650h180M560 560v90"/><path d="M450 350h45M520 350h45M590 350h45M450 420h45M520 420h45M590 420h45"/></g>`;
    case 'people': return `<g fill="none" stroke="${accent}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><circle cx="460" cy="345" r="60"/><circle cx="660" cy="345" r="60"/><path d="M345 590c10-110 70-165 115-165s105 55 115 165M545 590c10-110 70-165 115-165s105 55 115 165"/></g>`;
    case 'media': return `<g fill="none" stroke="${accent}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><rect x="330" y="245" width="460" height="330" rx="35"/><path d="M490 365l150 85-150 85zM380 640h360"/></g>`;
    case 'leaf': return `<g fill="none" stroke="${accent}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><path d="M720 240C500 245 350 350 350 510c0 110 80 180 185 180 160 0 205-170 185-450z"/><path d="M390 650c85-85 165-155 290-250"/></g>`;
    case 'globe': default: return `<g fill="none" stroke="${accent}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"><circle cx="560" cy="430" r="220"/><path d="M340 430h440M560 210c-75 70-105 145-105 220s30 150 105 220M560 210c75 70 105 145 105 220s-30 150-105 220"/><path d="M395 310c55 32 110 48 165 48s110-16 165-48M395 550c55-32 110-48 165-48s110 16 165 48"/></g>`;
  }
}

function buildSvg(service, index) {
  const h = hash32(`${service.id}|${service.name}|${index}`);
  const palette = domainPalettes[service.domain] || ['#0B1827','#31506B','#8BD8FF'];
  const kind = getKind(service);
  const angle = num(h, 0) % 360;
  const blobX = 120 + (num(h, 6) % 500);
  const blobY = 80 + (num(h, 12) % 260);
  const accent = palette[2];
  const title = String(service.name || service.id).slice(0, 48);
  const domain = String(service.domain || 'global').replace(/[-_]+/g, ' ');
  const initials = title.split(/\s+/).filter(Boolean).slice(0,2).map(x => x[0]).join('').toUpperCase();
  const iconOffset = ((num(h, 18) % 3) - 1) * 9;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="760" viewBox="0 0 1200 760" role="img" aria-labelledby="title desc"
  data-ow-service-id="${escXml(service.id)}" data-ow-domain="${escXml(service.domain || '')}" data-ow-kind="${kind}">
  <title id="title">${escXml(title)} — One World Matrix</title>
  <desc id="desc">Local deterministic service visual for ${escXml(title)}.</desc>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1" gradientTransform="rotate(${angle} .5 .5)">
      <stop offset="0" stop-color="${palette[0]}"/><stop offset="0.55" stop-color="${palette[1]}"/><stop offset="1" stop-color="${palette[0]}"/>
    </linearGradient>
    <radialGradient id="glow" cx="${blobX/1200}" cy="${blobY/760}" r="0.72">
      <stop offset="0" stop-color="${accent}" stop-opacity="0.23"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <filter id="blur"><feGaussianBlur stdDeviation="34"/></filter>
  </defs>
  <rect width="1200" height="760" fill="url(#bg)"/>
  <rect width="1200" height="760" fill="url(#glow)"/>
  <circle cx="${blobX}" cy="${blobY}" r="125" fill="${accent}" opacity="0.08" filter="url(#blur)"/>
  <circle cx="1015" cy="110" r="90" fill="none" stroke="${accent}" stroke-opacity="0.12" stroke-width="2"/>
  <circle cx="1015" cy="110" r="135" fill="none" stroke="${accent}" stroke-opacity="0.08" stroke-width="2"/>
  <path d="M0 625 C260 560 360 720 610 635 S1000 520 1200 610 V760 H0Z" fill="#000" opacity="0.16"/>
  <g transform="translate(0 ${iconOffset})">${icon(kind, accent, num(h,24))}</g>
  <g font-family="Inter,system-ui,-apple-system,Segoe UI,Arial,sans-serif">
    <text x="76" y="92" fill="${accent}" font-size="20" font-weight="700" letter-spacing="3">ONE WORLD MATRIX</text>
    <text x="76" y="652" fill="#FFFFFF" font-size="42" font-weight="750">${escXml(title)}</text>
    <text x="78" y="690" fill="#C7D4DF" font-size="18" letter-spacing="1.8">${escXml(domain.toUpperCase())}  ·  ${escXml(initials || 'OW')}</text>
  </g>
  <g transform="translate(1010 650)">
    <circle cx="0" cy="0" r="31" fill="#06131F" fill-opacity="0.42" stroke="${accent}" stroke-opacity="0.5"/>
    <text x="0" y="8" text-anchor="middle" fill="${accent}" font-size="18" font-weight="800">OW</text>
  </g>
</svg>\n`;
}

function atomicReplaceDir(sourceDir, targetDir) {
  const parent = path.dirname(targetDir);
  const backup = `${targetDir}.backup-${Date.now()}`;
  if (fs.existsSync(targetDir)) fs.renameSync(targetDir, backup);
  fs.renameSync(sourceDir, targetDir);
  if (fs.existsSync(backup)) fs.rmSync(backup, { recursive: true, force: true });
}

fs.mkdirSync(path.dirname(MANIFEST_FILE), { recursive: true });
const workDir = path.join(ROOT, `.one-world-image-build-${process.pid}`);
const tmpAssets = path.join(workDir, 'service-images');
fs.rmSync(workDir, { recursive: true, force: true });
fs.mkdirSync(tmpAssets, { recursive: true });

const manifest = {};
const seenIds = new Set();
for (let i = 0; i < services.length; i++) {
  const service = services[i];
  if (!service || typeof service.id !== 'string' || !service.id.trim()) die(`service ${i} has invalid id`);
  if (seenIds.has(service.id)) die(`duplicate service id: ${service.id}`);
  seenIds.add(service.id);
  const fileName = `${safeId(service.id)}.svg`;
  const svg = buildSvg(service, i);
  fs.writeFileSync(path.join(tmpAssets, fileName), svg, 'utf8');
  manifest[service.id] = { path: `/assets/service-images/${fileName}` };
}

// Validate before changing the real asset directory.
const builtFiles = fs.readdirSync(tmpAssets).filter(x => x.endsWith('.svg'));
if (builtFiles.length !== EXPECTED_SERVICES) die(`built ${builtFiles.length} SVGs; expected ${EXPECTED_SERVICES}`);
if (new Set(builtFiles).size !== builtFiles.length) die('duplicate asset filename detected');

const digest = crypto.createHash('sha256');
for (const file of builtFiles.sort()) digest.update(file).update(fs.readFileSync(path.join(tmpAssets, file)));
const VERSION = `ow-img-${digest.digest('hex').slice(0, 12)}`;
const manifestJs = `/* AUTO-GENERATED — do not edit manually. Version: ${VERSION} */\nwindow.ONE_WORLD_SERVICE_IMAGES = ${JSON.stringify(manifest, null, 2)};\n`;
const tmpManifest = path.join(workDir, 'service-image-manifest.js');
fs.writeFileSync(tmpManifest, manifestJs, 'utf8');

// Replace assets and manifest only after the build is complete.
fs.mkdirSync(path.dirname(OUT_DIR), { recursive: true });
atomicReplaceDir(tmpAssets, OUT_DIR);
fs.renameSync(tmpManifest, MANIFEST_FILE);
fs.rmSync(workDir, { recursive: true, force: true });

console.log(`IMAGE_BUILD_OK=${EXPECTED_SERVICES}`);
console.log(`IMAGE_VERSION=${VERSION}`);
console.log(`IMAGE_DIR=${OUT_DIR}`);
console.log(`MANIFEST=${MANIFEST_FILE}`);
