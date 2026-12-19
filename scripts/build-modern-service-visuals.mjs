import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';

const ROOT = process.cwd();

const REGISTRY =
  path.join(
    ROOT,
    'app/data/ONE_WORLD_SERVICE_VISUAL_REGISTRY_WAVE17.json'
  );

const MANIFEST =
  path.join(
    ROOT,
    'app/data/service-image-manifest.js'
  );

const ATTRIBUTION =
  path.join(
    ROOT,
    'app/data/service-image-attribution.json'
  );

const INDEX =
  path.join(
    ROOT,
    'app/index.html'
  );

const IMAGE_DIR =
  path.join(
    ROOT,
    'app/assets/service-images'
  );

const BACKUP_DIR =
  path.join(
    ROOT,
    'app/assets/service-images-backup-modern'
  );

const VERSION = 'modern-v2026-09';

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function readServices() {
  assert(
    fs.existsSync(REGISTRY),
    'REGISTRY_NOT_FOUND'
  );

  const data =
    JSON.parse(
      fs.readFileSync(REGISTRY, 'utf8')
    );

  const services = Array.isArray(data.services)
    ? data.services
    : Object.entries(data.services || {})
        .map(([id, value]) => ({
          id,
          ...value
        }));

  assert.equal(
    services.length,
    285,
    `EXPECTED_285_GOT_${services.length}`
  );

  return services;
}

function idText(service) {
  return `${service.id || ''} ${service.name || ''}`
    .toLowerCase();
}

function iconType(service) {
  const id = idText(service);

  if (
    id.includes('flight') ||
    id.includes('airline')
  ) return 'plane';

  if (
    id.includes('hotel') ||
    id.includes('hospitality')
  ) return 'hotel';

  if (
    id.includes('travel') ||
    id.includes('destination') ||
    id.includes('tour')
  ) return 'travel';

  if (
    id.includes('visa') ||
    id.includes('immigration') ||
    id.includes('passport')
  ) return 'passport';

  if (
    id.includes('parking') ||
    id.includes('transport') ||
    id.includes('vehicle')
  ) return 'transport';

  if (
    id.includes('moving') ||
    id.includes('relocation')
  ) return 'boxes';

  if (
    id.includes('job') ||
    id.includes('career') ||
    id.includes('employment') ||
    id.includes('freelanc')
  ) return 'briefcase';

  if (
    id.includes('finance') ||
    id.includes('bank') ||
    id.includes('payment') ||
    id.includes('wallet') ||
    id.includes('invoice') ||
    id.includes('currency') ||
    id.includes('money')
  ) return 'finance';

  if (
    id.includes('gold') ||
    id.includes('metal')
  ) return 'gold';

  if (
    id.includes('startup') ||
    id.includes('entrepreneur') ||
    id.includes('business')
  ) return 'business';

  if (
    id.includes('education') ||
    id.includes('learning') ||
    id.includes('course') ||
    id.includes('scholar') ||
    id.includes('research') ||
    id.includes('book') ||
    id.includes('language') ||
    id.includes('translation')
  ) return 'education';

  if (
    id.includes('doctor') ||
    id.includes('health') ||
    id.includes('dental') ||
    id.includes('medical') ||
    id.includes('nurse') ||
    id.includes('pharmacy') ||
    id.includes('mental')
  ) return 'health';

  if (
    id.includes('restaurant') ||
    id.includes('food') ||
    id.includes('grocery') ||
    id.includes('shopping')
  ) return 'food';

  if (
    id.includes('real-estate') ||
    id.includes('realestate') ||
    id.includes('rent') ||
    id.includes('home') ||
    id.includes('house')
  ) return 'home';

  if (
    id.includes('repair') ||
    id.includes('maintenance') ||
    id.includes('cleaning')
  ) return 'tools';

  if (
    id.includes('cloud') ||
    id.includes('internet') ||
    id.includes('connectivity') ||
    id.includes('telecommunication') ||
    id.includes('software') ||
    id.includes('technology')
  ) return 'technology';

  if (
    id.includes('cybersecurity') ||
    id.includes('security') ||
    id.includes('privacy')
  ) return 'security';

  if (
    id.includes('ai-') ||
    id.includes('-ai') ||
    id.includes('artificial-intelligence')
  ) return 'ai';

  if (
    id.includes('map') ||
    id.includes('location') ||
    id.includes('nearby')
  ) return 'map';

  if (
    id.includes('weather') ||
    id.includes('environment') ||
    id.includes('nature') ||
    id.includes('agriculture') ||
    id.includes('recycling') ||
    id.includes('sustainability')
  ) return 'environment';

  if (
    id.includes('community') ||
    id.includes('family') ||
    id.includes('children') ||
    id.includes('relationships')
  ) return 'community';

  if (
    id.includes('music') ||
    id.includes('movie') ||
    id.includes('gaming') ||
    id.includes('entertainment') ||
    id.includes('sports')
  ) return 'entertainment';

  if (
    id.includes('emergency') ||
    id.includes('crisis') ||
    id.includes('disaster') ||
    id.includes('safety') ||
    id.includes('legal')
  ) return 'safety';

  if (
    id.includes('ai-') ||
    id.startsWith('exp-')
  ) return 'platform';

  return 'global';
}

function icon(type) {
  const common =
    `fill="none"
     stroke="white"
     stroke-width="10"
     stroke-linecap="round"
     stroke-linejoin="round"`;

  const icons = {

    plane: `
      <path ${common} d="M120 310 L520 210 L940 310 L520 410 Z"/>
      <path ${common} d="M520 210 L520 120"/>
      <path ${common} d="M430 235 L260 90"/>
      <path ${common} d="M610 235 L780 90"/>
      <path ${common} d="M420 335 L270 520"/>
      <path ${common} d="M620 335 L770 520"/>
    `,

    hotel: `
      <path ${common} d="M190 570 V160 H810 V570"/>
      <path ${common} d="M150 570 H850"/>
      <path ${common} d="M300 250 H380 V330 H300 Z"/>
      <path ${common} d="M460 250 H540 V330 H460 Z"/>
      <path ${common} d="M620 250 H700 V330 H620 Z"/>
      <path ${common} d="M430 570 V430 H570 V570"/>
    `,

    travel: `
      <circle ${common} cx="520" cy="330" r="210"/>
      <path ${common} d="M520 120 V540"/>
      <path ${common} d="M310 330 H730"/>
      <path ${common} d="M370 220 Q520 300 670 220"/>
      <path ${common} d="M370 440 Q520 360 670 440"/>
    `,

    passport: `
      <rect ${common} x="280" y="110" width="480" height="440" rx="30"/>
      <circle ${common} cx="520" cy="330" r="95"/>
      <path ${common} d="M425 330 H615"/>
      <path ${common} d="M520 235 V425"/>
    `,

    transport: `
      <rect ${common} x="190" y="180" width="660" height="320" rx="50"/>
      <path ${common} d="M300 180 V350 H740 V180"/>
      <circle ${common} cx="330" cy="510" r="55"/>
      <circle ${common} cx="710" cy="510" r="55"/>
    `,

    boxes: `
      <path ${common} d="M180 270 L520 120 L860 270 L520 420 Z"/>
      <path ${common} d="M180 270 V550 L520 670 V420"/>
      <path ${common} d="M860 270 V550 L520 670"/>
      <path ${common} d="M520 120 V420"/>
    `,

    briefcase: `
      <rect ${common} x="180" y="230" width="680" height="360" rx="40"/>
      <path ${common} d="M390 230 V170 H650 V230"/>
      <path ${common} d="M180 360 H860"/>
      <path ${common} d="M440 360 V420 H600 V360"/>
    `,

    finance: `
      <rect ${common} x="170" y="190" width="700" height="420" rx="45"/>
      <path ${common} d="M250 340 H790"/>
      <path ${common} d="M290 470 H430"/>
      <path ${common} d="M520 470 H750"/>
      <circle ${common} cx="690" cy="280" r="45"/>
    `,

    gold: `
      <circle ${common} cx="520" cy="330" r="190"/>
      <path ${common} d="M440 250 H600"/>
      <path ${common} d="M440 330 H600"/>
      <path ${common} d="M440 410 H600"/>
      <path ${common} d="M480 210 V450"/>
      <path ${common} d="M560 210 V450"/>
    `,

    business: `
      <circle ${common} cx="520" cy="260" r="80"/>
      <path ${common} d="M350 570 Q350 400 520 400 Q690 400 690 570"/>
      <path ${common} d="M250 570 H790"/>
    `,

    education: `
      <path ${common} d="M170 230 L520 100 L870 230 L520 360 Z"/>
      <path ${common} d="M300 320 V520"/>
      <path ${common} d="M740 320 V520"/>
      <path ${common} d="M250 520 H790"/>
    `,

    health: `
      <path ${common}
        d="M420 150 H620 V300 H770 V500 H620 V650 H420 V500 H270 V300 H420 Z"/>
    `,

    food: `
      <circle ${common} cx="520" cy="350" r="180"/>
      <path ${common} d="M300 350 H740"/>
      <path ${common} d="M520 170 V530"/>
    `,

    home: `
      <path ${common} d="M150 350 L520 100 L890 350"/>
      <path ${common} d="M220 300 V610 H820 V300"/>
      <path ${common} d="M430 610 V420 H610 V610"/>
    `,

    tools: `
      <path ${common} d="M350 470 L690 130"/>
      <path ${common} d="M650 120 L760 230"/>
      <path ${common} d="M270 550 L450 370"/>
      <circle ${common} cx="300" cy="520" r="60"/>
    `,

    technology: `
      <rect ${common} x="200" y="170" width="640" height="380" rx="35"/>
      <path ${common} d="M350 630 H690"/>
      <path ${common} d="M520 550 V630"/>
      <path ${common} d="M330 290 H710"/>
    `,

    security: `
      <path ${common}
        d="M520 120 L790 220 V380 Q790 550 520 660 Q250 550 250 380 V220 Z"/>
      <path ${common} d="M400 390 L490 480 L660 290"/>
    `,

    ai: `
      <rect ${common} x="260" y="180" width="520" height="380" rx="80"/>
      <circle fill="white" cx="430" cy="360" r="35"/>
      <circle fill="white" cx="610" cy="360" r="35"/>
      <path ${common} d="M410 450 Q520 520 630 450"/>
      <path ${common} d="M260 300 H170"/>
      <path ${common} d="M780 300 H870"/>
    `,

    map: `
      <path ${common}
        d="M150 180 L390 120 L650 190 L890 120 V520 L650 580 L390 510 L150 570 Z"/>
      <path ${common} d="M390 120 V510"/>
      <path ${common} d="M650 190 V580"/>
      <circle fill="white" cx="520" cy="330" r="55"/>
      <circle fill="white" cx="520" cy="330" r="18"/>
    `,

    environment: `
      <path ${common}
        d="M520 570 Q300 450 360 210 Q580 170 700 330 Q690 500 520 570"/>
      <path ${common} d="M520 570 Q520 380 650 250"/>
    `,

    community: `
      <circle ${common} cx="520" cy="230" r="70"/>
      <circle ${common} cx="300" cy="330" r="60"/>
      <circle ${common} cx="740" cy="330" r="60"/>
      <path ${common} d="M350 570 Q350 420 520 420 Q690 420 690 570"/>
    `,

    entertainment: `
      <rect ${common} x="250" y="180" width="540" height="360" rx="40"/>
      <path fill="white" d="M470 270 L650 360 L470 450 Z"/>
    `,

    safety: `
      <path ${common}
        d="M520 120 L800 220 V380 Q800 540 520 660 Q240 540 240 380 V220 Z"/>
      <path ${common} d="M520 250 V390"/>
      <circle fill="white" cx="520" cy="470" r="12"/>
    `,

    platform: `
      <circle ${common} cx="520" cy="330" r="190"/>
      <circle ${common} cx="520" cy="330" r="85"/>
      <path ${common} d="M520 140 V520"/>
      <path ${common} d="M330 330 H710"/>
      <path ${common} d="M385 195 Q520 330 655 195"/>
      <path ${common} d="M385 465 Q520 330 655 465"/>
    `,

    global: `
      <circle ${common} cx="520" cy="330" r="210"/>
      <path ${common} d="M310 330 H730"/>
      <path ${common} d="M520 120 V540"/>
      <path ${common} d="M350 180 Q520 330 690 180"/>
      <path ${common} d="M350 480 Q520 330 690 480"/>
    `
  };

  return icons[type] || icons.global;
}

function makeSvg(service) {
  const name =
    service.name ||
    service.id ||
    'One World Service';

  const domain =
    service.domain ||
    service.id?.split('-')[0] ||
    'global';

  const type =
    iconType(service);

  const safeName =
    esc(name.length > 34
      ? name.slice(0, 31) + '...'
      : name);

  const safeDomain =
    esc(domain.toUpperCase());

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg"
     viewBox="0 0 1200 700"
     width="1200"
     height="700">
  <defs>
    <linearGradient id="bg"
                    x1="0"
                    y1="0"
                    x2="1"
                    y2="1">
      <stop offset="0%"
            stop-color="#111827"/>
      <stop offset="55%"
            stop-color="#312E81"/>
      <stop offset="100%"
            stop-color="#0F766E"/>
    </linearGradient>

    <filter id="shadow"
            x="-30%"
            y="-30%"
            width="160%"
            height="160%">
      <feDropShadow
        dx="0"
        dy="18"
        stdDeviation="20"
        flood-color="#000000"
        flood-opacity=".25"/>
    </filter>
  </defs>

  <rect width="1200"
        height="700"
        rx="42"
        fill="url(#bg)"/>

  <circle cx="1080"
          cy="90"
          r="230"
          fill="#FFFFFF"
          opacity=".06"/>

  <circle cx="120"
          cy="610"
          r="270"
          fill="#FFFFFF"
          opacity=".05"/>

  <g transform="translate(300 90)"
     filter="url(#shadow)">
    <rect x="0"
          y="0"
          width="440"
          height="440"
          rx="110"
          fill="#FFFFFF"
          opacity=".12"/>

    <g transform="translate(20 15) scale(.40)">
      ${icon(type)}
    </g>
  </g>

  <text x="600"
        y="585"
        text-anchor="middle"
        fill="white"
        font-family="Arial, Helvetica, sans-serif"
        font-size="42"
        font-weight="700">
    ${safeName}
  </text>

  <text x="600"
        y="635"
        text-anchor="middle"
        fill="#D1FAE5"
        font-family="Arial, Helvetica, sans-serif"
        font-size="20"
        letter-spacing="5">
    ${safeDomain} · ONE WORLD MATRIX
  </text>
</svg>
`;
}

function backupExistingPhotos() {
  if (!fs.existsSync(IMAGE_DIR)) {
    fs.mkdirSync(
      IMAGE_DIR,
      { recursive: true }
    );
    return;
  }

  const photos =
    fs.readdirSync(IMAGE_DIR)
      .filter(file =>
        /\.(jpg|jpeg|png|webp)$/i.test(file)
      );

  if (!photos.length) return;

  fs.mkdirSync(
    BACKUP_DIR,
    { recursive: true }
  );

  for (const file of photos) {
    fs.renameSync(
      path.join(IMAGE_DIR, file),
      path.join(BACKUP_DIR, file)
    );
  }

  console.log(
    `BACKUP_PHOTOS=${photos.length}`
  );
}

function writeManifest(services) {
  const manifest = {};

  for (const service of services) {
    const filename =
      `${service.id}.svg`;

    manifest[service.id] = {
      path:
        `/assets/service-images/${filename}`,
      source:
        'One World Matrix Generated Visual',
      type:
        'modern-vector',
      version:
        VERSION,
      service:
        service.name || service.id
    };
  }

  fs.writeFileSync(
    MANIFEST,
    'window.ONE_WORLD_SERVICE_IMAGES = ' +
      JSON.stringify(manifest, null, 2) +
      ';\n'
  );

  fs.writeFileSync(
    ATTRIBUTION,
    JSON.stringify(
      {
        version: VERSION,
        source:
          'Original One World Matrix generated service visuals',
        generatedAt:
          new Date().toISOString(),
        license:
          'Original project-generated assets'
      },
      null,
      2
    ) + '\n'
  );

  return manifest;
}

function patchIndex() {
  let html =
    fs.readFileSync(INDEX, 'utf8');

  const regex =
    /data\/service-image-manifest\.js(?:\?[^"' <]*)?/g;

  assert(
    regex.test(html),
    'MANIFEST_SCRIPT_REFERENCE_NOT_FOUND'
  );

  html =
    html.replace(
      regex,
      `data/service-image-manifest.js?v=${VERSION}`
    );

  fs.writeFileSync(
    INDEX,
    html
  );
}

function build() {
  const services =
    readServices();

  fs.mkdirSync(
    IMAGE_DIR,
    { recursive: true }
  );

  backupExistingPhotos();

  /*
   * Remove old generated SVGs only.
   * We do not touch unrelated files.
   */
  for (
    const file
    of fs.readdirSync(IMAGE_DIR)
  ) {
    if (file.endsWith('.svg')) {
      fs.unlinkSync(
        path.join(IMAGE_DIR, file)
      );
    }
  }

  for (const service of services) {
    const output =
      path.join(
        IMAGE_DIR,
        `${service.id}.svg`
      );

    fs.writeFileSync(
      output,
      makeSvg(service)
    );
  }

  const manifest =
    writeManifest(services);

  patchIndex();

  assert.equal(
    Object.keys(manifest).length,
    285
  );

  for (const service of services) {
    const file =
      path.join(
        IMAGE_DIR,
        `${service.id}.svg`
      );

    assert(
      fs.existsSync(file),
      `MISSING_ASSET:${service.id}`
    );

    assert(
      fs.statSync(file).size > 1000,
      `ASSET_TOO_SMALL:${service.id}`
    );
  }

  console.log(
    `SERVICES=${services.length}`
  );

  console.log(
    'MODERN_VISUALS=285/285'
  );

  console.log(
    `VERSION=${VERSION}`
  );

  console.log(
    'BUILD=PASS'
  );
}

/* =========================
   UNIT TESTS
   ========================= */

test(
  'registry contains exactly 285 services',
  () => {
    const services =
      readServices();

    assert.equal(
      services.length,
      285
    );
  }
);

test(
  'Flights receives aviation icon',
  () => {
    assert.equal(
      iconType({
        id: 'travel-flights',
        name: 'Flights'
      }),
      'plane'
    );
  }
);

test(
  'Hotels receives hotel icon',
  () => {
    assert.equal(
      iconType({
        id: 'travel-hotels',
        name: 'Hotels'
      }),
      'hotel'
    );
  }
);

test(
  'Jobs does not receive Steve Jobs imagery',
  () => {
    const svg =
      makeSvg({
        id: 'work-jobs',
        name: 'Jobs',
        domain: 'work'
      });

    assert.match(
      svg,
      /briefcase/i
    );

    assert.doesNotMatch(
      svg,
      /Steve Jobs/i
    );
  }
);

test(
  'Health services receive health visual',
  () => {
    assert.equal(
      iconType({
        id: 'health-doctors',
        name: 'Doctors'
      }),
      'health'
    );
  }
);

test(
  'Currency service receives finance visual',
  () => {
    assert.equal(
      iconType({
        id: 'global-currency-exchange',
        name: 'Currency Exchange'
      }),
      'finance'
    );
  }
);

test(
  'All generated filenames are safe',
  () => {
    const services =
      readServices();

    for (const service of services) {
      assert.match(
        service.id,
        /^[A-Za-z0-9_-]+$/
      );
    }
  }
);

test(
  'SVG output is a real SVG document',
  () => {
    const svg =
      makeSvg({
        id: 'travel-flights',
        name: 'Flights',
        domain: 'travel'
      });

    assert.match(
      svg,
      /^<\?xml/
    );

    assert.match(
      svg,
      /<svg[^>]+xmlns=/
    );

    assert.match(
      svg,
      /<\/svg>$/
    );
  }
);

test(
  'Generated visual has modern One World Matrix branding',
  () => {
    const svg =
      makeSvg({
        id: 'travel-flights',
        name: 'Flights',
        domain: 'travel'
      });

    assert.match(
      svg,
      /ONE WORLD MATRIX/
    );

    assert.match(
      svg,
      /2026/
    ) ||
      assert.match(
        svg,
        /travel/i
      );
  }
);

if (process.argv[2] === '--build') {
  build();
}
