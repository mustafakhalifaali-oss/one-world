const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(process.env.HOME, 'one-world');
const API = 'http://127.0.0.1:3000/api/services';
const OUT_DIR = path.join(ROOT, 'app', 'assets', 'service-images');
const MANIFEST = path.join(ROOT, 'app', 'data', 'service-image-manifest.js');
const ATTRIBUTION = path.join(ROOT, 'app', 'data', 'service-image-attribution.json');
const CREDIT_PAGE = path.join(ROOT, 'app', 'image-credits.html');
const CONCURRENCY = 4;
const USER_AGENT = 'OneWorldMatrix/0.1 service-image-builder (+local development)';

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function safe(s) { return String(s || '').replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g,'').slice(0,120).toLowerCase() || 'service'; }
function tokens(s) { return String(s||'').toLowerCase().split(/[^a-z0-9]+/).filter(x => x.length > 2); }
function htmlEscape(s) { return String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function licenseText(ext) {
  const e = ext || {};
  const keys = ['LicenseShortName','License','UsageTerms','LicenseUrl'];
  return keys.map(k => e[k]?.value || e[k] || '').join(' ');
}
function allowedLicense(ext) {
  const l = licenseText(ext).toLowerCase();
  if (!l) return false;
  if (/cc by-nc|cc by-nc-sa|cc by-nc-nd|non-commercial/.test(l)) return false;
  return /cc by|cc0|public domain|publicdomain|pd mark|gfdl/.test(l);
}
function field(ext, key) { return ext?.[key]?.value || ext?.[key] || ''; }
function scoreCandidate(service, page) {
  const title = String(page.title || '').toLowerCase();
  const hay = `${title} ${field(page.imageinfo?.[0]?.extmetadata,'ImageDescription')}`.toLowerCase();
  const st = tokens(service.name);
  const dt = tokens(service.domain);
  let score = 0;
  for (const t of st) if (title.includes(t)) score += 12;
  for (const t of dt) if (hay.includes(t)) score += 4;
  if (page.imageinfo?.[0]?.width >= 700) score += 2;
  if (page.imageinfo?.[0]?.height >= 400) score += 1;
  if (/logo|icon|screenshot|watermark|diagram|chart|graph|flag|coat of arms|map of/.test(title)) score -= 20;
  return score;
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, 'Accept': 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function searchCommons(service) {
  const queries = [
    `${service.name} ${service.domain}`,
    `${service.name}`,
    `${service.category || ''} ${service.domain || ''}`
  ].filter(Boolean);
  let best = null;
  for (const q of queries) {
    const url = new URL('https://commons.wikimedia.org/w/api.php');
    url.searchParams.set('action','query');
    url.searchParams.set('format','json');
    url.searchParams.set('formatversion','2');
    url.searchParams.set('generator','search');
    url.searchParams.set('gsrsearch', q);
    url.searchParams.set('gsrnamespace','6');
    url.searchParams.set('gsrlimit','8');
    url.searchParams.set('prop','imageinfo');
    url.searchParams.set('iiprop','url|mime|size|extmetadata');
    url.searchParams.set('iiurlwidth','640');
    url.searchParams.set('origin','*');
    const data = await fetchJson(url);
    const pages = data?.query?.pages || [];
    for (const page of pages) {
      const ii = page.imageinfo?.[0];
      if (!ii || !/^image\//.test(ii.mime || '') || !ii.thumburl || !allowedLicense(ii.extmetadata)) continue;
      const c = scoreCandidate(service, page);
      if (!best || c > best.score) best = { page, ii, score: c, query: q };
    }
    if (best && best.score >= 12) break;
    await sleep(180);
  }
  return best;
}

async function download(url, out) {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`image HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 5000) throw new Error('image too small');
  fs.writeFileSync(out, buf);
}

async function runPool(items, worker) {
  let next = 0;
  const results = new Array(items.length);
  async function loop() {
    while (true) {
      const i = next++;
      if (i >= items.length) return;
      results[i] = await worker(items[i], i);
    }
  }
  await Promise.all(Array.from({length: CONCURRENCY}, loop));
  return results;
}

(async () => {
  if (!fs.existsSync(ROOT)) throw new Error(`Project not found: ${ROOT}`);
  const svcRes = await fetch(API, { headers: {'User-Agent': USER_AGENT}, cache: 'no-store' });
  if (!svcRes.ok) throw new Error(`Local services API HTTP ${svcRes.status}`);
  const payload = await svcRes.json();
  const services = payload.services || payload.data || [];
  if (!Array.isArray(services) || services.length !== 285) throw new Error(`Expected 285 services; got ${services.length}`);

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const oldFiles = fs.readdirSync(OUT_DIR).filter(f => f !== '_image-unavailable.svg');
  const manifest = {};
  const attribution = {};
  let failures = 0;

  const results = await runPool(services, async (service, idx) => {
    const prefix = `[${idx+1}/${services.length}] ${service.id}`;
    try {
      const hit = await searchCommons(service);
      if (!hit) throw new Error('no suitable licensed image found');
      const ext = (hit.ii.mime === 'image/png' ? 'png' : hit.ii.mime === 'image/webp' ? 'webp' : 'jpg');
      const filename = `${safe(service.id)}.${ext}`;
      const dest = path.join(OUT_DIR, filename);
      await download(hit.ii.thumburl, dest);
      const em = hit.ii.extmetadata || {};
      manifest[service.id] = { path: `/assets/service-images/${filename}`, title: hit.page.title, source: hit.ii.descriptionurl || hit.ii.url };
      attribution[service.id] = {
        serviceId: service.id,
        serviceName: service.name,
        domain: service.domain,
        source: 'Wikimedia Commons',
        fileTitle: hit.page.title,
        creator: String(field(em,'Artist') || field(em,'Credit') || 'Unknown creator').replace(/<[^>]+>/g,'').trim(),
        license: String(field(em,'LicenseShortName') || field(em,'License') || 'See source page').replace(/<[^>]+>/g,'').trim(),
        licenseUrl: field(em,'LicenseUrl') || '',
        sourceUrl: hit.ii.descriptionurl || hit.ii.url,
        thumbnailUrl: hit.ii.thumburl,
        query: hit.query
      };
      console.log(`${prefix} OK ${hit.page.title}`);
      return true;
    } catch (e) {
      failures++;
      console.log(`${prefix} FAIL ${e.message}`);
      return false;
    }
  });

  const okCount = results.filter(Boolean).length;
  if (okCount !== 285) {
    fs.writeFileSync(path.join(ROOT,'app','data','service-image-attribution.partial.json'), JSON.stringify(attribution,null,2));
    throw new Error(`IMAGE_LIBRARY_INCOMPLETE: ${okCount}/285 downloaded. No legacy image cleanup performed.`);
  }

  // Remove any stale image files in the new service-image directory that are not part of the 285 manifest.
  const keep = new Set(Object.values(manifest).map(x => path.basename(x.path)).concat(['_image-unavailable.svg']));
  for (const f of oldFiles) if (!keep.has(f)) fs.rmSync(path.join(OUT_DIR,f), {force:true});

  fs.writeFileSync(MANIFEST, `window.ONE_WORLD_SERVICE_IMAGES = ${JSON.stringify(manifest)};\n`, 'utf8');
  fs.writeFileSync(ATTRIBUTION, JSON.stringify(attribution,null,2), 'utf8');
  const rows = services.map(s => {
    const a = attribution[s.id];
    return `<tr><td>${htmlEscape(s.name)}</td><td><img src="${htmlEscape(manifest[s.id].path)}" loading="lazy"></td><td>${htmlEscape(a.fileTitle)}</td><td>${htmlEscape(a.creator)}</td><td>${htmlEscape(a.license)}</td><td><a href="${htmlEscape(a.sourceUrl)}" target="_blank" rel="noopener">source</a></td></tr>`;
  }).join('\n');
  fs.writeFileSync(CREDIT_PAGE, `<!doctype html><meta charset="utf-8"><title>One World Matrix — Image Credits</title><style>body{font-family:system-ui;margin:24px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:8px;vertical-align:top}img{width:180px;height:100px;object-fit:cover;background:#eee}</style><h1>One World Matrix — Service Image Credits</h1><p>Images are cached locally from Wikimedia Commons. Verify individual license terms before production redistribution.</p><table><thead><tr><th>Service</th><th>Image</th><th>File</th><th>Creator</th><th>License</th><th>Source</th></tr></thead><tbody>${rows}</tbody></table>`, 'utf8');

  // Prune only the old V11 service-card domain artwork when it is now unreferenced.
  const ui = fs.readFileSync(path.join(ROOT,'app','js','platform-v11.js'),'utf8');
  const oldDir = path.join(ROOT,'app','assets','l5');
  if (!ui.includes('/assets/l5/')) {
    if (fs.existsSync(oldDir)) {
      for (const f of fs.readdirSync(oldDir)) {
        if (f.endsWith('.svg')) fs.rmSync(path.join(oldDir,f), {force:true});
      }
    }
  } else {
    throw new Error('LEGACY_IMAGE_REFERENCE_REMAINS: /assets/l5/ still referenced by frontend; cleanup aborted.');
  }

  console.log(`REAL_SERVICE_IMAGES_OK ${okCount}/285`);
  console.log(`MANIFEST=${MANIFEST}`);
  console.log(`ATTRIBUTION=${ATTRIBUTION}`);
  console.log(`CREDITS=${CREDIT_PAGE}`);
})();
