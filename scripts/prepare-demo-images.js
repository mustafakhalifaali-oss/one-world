const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'app', 'assets', 'service-images');
const DATA = path.join(ROOT, 'app', 'data');

fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(DATA, { recursive: true });

for (const f of fs.readdirSync(OUT)) {
  fs.rmSync(path.join(OUT, f), { recursive: true, force: true });
}

const demo = {
  'travel-travel': {
    q: 'travel tourism luggage vacation trip',
    must: ['travel','tourism','tourist','luggage','vacation','trip']
  },
  'travel-flights': {
    q: 'airplane airport passenger flight airline',
    must: ['airplane','aircraft','airport','flight','airline']
  },
  'travel-hotels': {
    q: 'hotel building room lodging accommodation resort',
    must: ['hotel','lodging','accommodation','resort','hostel','inn']
  },
  'travel-transportation': {
    q: 'public transportation bus train taxi',
    must: ['transport','bus','train','taxi','transportation']
  },
  'living-real-estate': {
    q: 'real estate house apartment property',
    must: ['real estate','property','house','apartment']
  },
  'work-business': {
    q: 'business company entrepreneur office',
    must: ['business','company','entrepreneur','office']
  },
  'education-research': {
    q: 'scientific research scientist laboratory',
    must: ['research','scientist','laboratory','researcher']
  },
  'health-doctors': {
    q: 'doctor physician patient medical clinic',
    must: ['doctor','physician','medical','clinic','hospital']
  },
  'food-food-restaurants': {
    q: 'restaurant dining chef food',
    must: ['restaurant','dining','chef','food','meal']
  },
  'global-currency-exchange': {
    q: 'currency exchange money bank notes',
    must: ['currency','money','exchange','bank','cash']
  }
};

const UA = 'OneWorldMatrix-Demo/0.1';

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function esc(s) {
  return String(s || '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])
  );
}

async function getJSON(url) {
  const r = await fetch(url, {
    headers: {
      'User-Agent': UA,
      'Accept': 'application/json'
    }
  });

  if (!r.ok) {
    throw new Error(`HTTP ${r.status}`);
  }

  return r.json();
}

async function download(url, dest) {
  const r = await fetch(url, {
    headers: {
      'User-Agent': UA
    }
  });

  if (!r.ok) {
    throw new Error(`IMAGE_HTTP_${r.status}`);
  }

  const type =
    String(r.headers.get('content-type') || '')
      .split(';')[0]
      .toLowerCase();

  if (!/^image\/(jpeg|png|webp)$/.test(type)) {
    throw new Error(`BAD_IMAGE_TYPE_${type}`);
  }

  const buf = Buffer.from(await r.arrayBuffer());

  if (buf.length < 10000) {
    throw new Error('IMAGE_TOO_SMALL');
  }

  fs.writeFileSync(dest, buf);
}

function relevant(item, words) {
  const title = String(item.title || '').toLowerCase();

  const tags = Array.isArray(item.tags)
    ? item.tags.map(t =>
        typeof t === 'string'
          ? t.toLowerCase()
          : String(t?.name || '').toLowerCase()
      ).join(' ')
    : '';

  const text = title + ' ' + tags;

  let matches = 0;

  for (const w of words) {
    if (text.includes(w.toLowerCase())) matches++;
  }

  return matches;
}

(async () => {
  const servicesResponse =
    await getJSON('http://127.0.0.1:3000/api/services');

  const services =
    servicesResponse.services ||
    servicesResponse.data ||
    [];

  if (services.length !== 285) {
    throw new Error(
      `EXPECTED_285_GOT_${services.length}`
    );
  }

  const manifest = {};

  for (const s of services) {
    manifest[s.id] = {
      path: '/assets/service-images/_image-unavailable.svg'
    };
  }

  const attribution = {};

  for (const [id, cfg] of Object.entries(demo)) {
    console.log(`SEARCH ${id}`);

    const url =
      'https://api.openverse.org/v1/images/?q=' +
      encodeURIComponent(cfg.q) +
      '&page_size=30&mature=false&license_type=commercial';

    const data = await getJSON(url);

    const candidates = (data.results || [])
      .filter(x =>
        x &&
        x.thumbnail &&
        x.url &&
        !x.isSensitive &&
        Number(x.width || 0) >= 700 &&
        Number(x.height || 0) >= 400
      )
      .map(x => ({
        item: x,
        score: relevant(x, cfg.must)
      }))
      .sort((a,b) => b.score - a.score);

    const best = candidates.find(x => x.score >= 2);

    if (!best) {
      throw new Error(
        `NO_GOOD_IMAGE_${id}`
      );
    }

    const safe =
      id.replace(/[^a-z0-9_-]/gi, '-');

    const fileName =
      `demo-${safe}.jpg`;

    await download(
      best.item.thumbnail,
      path.join(OUT, fileName)
    );

    manifest[id] = {
      path:
        `/assets/service-images/${fileName}`,
      title:
        best.item.title || id,
      source:
        best.item.foreign_landing_url ||
        best.item.url
    };

    attribution[id] = {
      serviceId: id,
      source: best.item.provider || best.item.source || '',
      title: best.item.title || '',
      creator: best.item.creator || '',
      license: best.item.license || '',
      licenseUrl: best.item.license_url || '',
      sourceUrl:
        best.item.foreign_landing_url ||
        best.item.url,
      query: cfg.q
    };

    console.log(
      `OK ${id} score=${best.score} :: ${best.item.title}`
    );

    await sleep(2500);
  }

  fs.writeFileSync(
    path.join(DATA, 'service-image-manifest.js'),
    'window.ONE_WORLD_SERVICE_IMAGES = ' +
      JSON.stringify(manifest) +
      ';\\n'
  );

  fs.writeFileSync(
    path.join(DATA, 'service-image-attribution.json'),
    JSON.stringify(attribution, null, 2)
  );

  const rows =
    Object.entries(attribution)
      .map(([id, a]) => `
<tr>
<td>${esc(id)}</td>
<td>${esc(a.title)}</td>
<td>${esc(a.creator)}</td>
<td>${esc(a.license)}</td>
<td><a href="${esc(a.sourceUrl)}" target="_blank" rel="noopener">Source</a></td>
</tr>`)
      .join('\\n');

  fs.writeFileSync(
    path.join(ROOT, 'app', 'image-credits.html'),
    `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>One World Matrix — Demo Image Credits</title>
</head>
<body>
<h1>One World Matrix — Demo Image Credits</h1>
<table border="1" cellpadding="8">
<tr><th>Service</th><th>Image</th><th>Creator</th><th>License</th><th>Source</th></tr>
${rows}
</table>
</body>
</html>`
  );

  console.log('');
  console.log('DEMO_IMAGES_OK');
  console.log('REAL_IMAGES=10');
  console.log('OTHER_SERVICES=PLACEHOLDER');
  console.log('OLD_REMOTE_SERVICE_IMAGES=DISABLED');
})();
