import fs from 'fs';
import path from 'path';
import assert from 'assert';

const ROOT = process.cwd();

const manifestPath =
  path.join(ROOT, 'app/data/service-image-manifest.js');

const indexPath =
  path.join(ROOT, 'app/index.html');

const imageDir =
  path.join(ROOT, 'app/assets/service-images');

const manifestVersion = 'real-v2';

function readManifest() {
  const src = fs.readFileSync(manifestPath, 'utf8');

  const match = src.match(
    /window\.ONE_WORLD_SERVICE_IMAGES\s*=\s*(\{[\s\S]*\});?\s*$/
  );

  assert(match, 'MANIFEST_FORMAT_INVALID');

  return JSON.parse(match[1]);
}

function writeManifest(manifest) {
  const output =
    'window.ONE_WORLD_SERVICE_IMAGES = ' +
    JSON.stringify(manifest, null, 2) +
    ';\n';

  fs.writeFileSync(manifestPath, output);
}

function patchIndexCacheBust() {
  let html = fs.readFileSync(indexPath, 'utf8');

  const oldPattern =
    /data\/service-image-manifest\.js(?:\?[^"' ]*)?/g;

  const replacement =
    `data/service-image-manifest.js?v=${manifestVersion}`;

  if (!oldPattern.test(html)) {
    throw new Error('MANIFEST_SCRIPT_TAG_NOT_FOUND');
  }

  html = html.replace(oldPattern, replacement);

  fs.writeFileSync(indexPath, html);
}

function fileExistsForPath(assetPath) {
  assert(
    assetPath.startsWith('/assets/service-images/'),
    `INVALID_ASSET_PATH: ${assetPath}`
  );

  const relative = assetPath.replace(
    '/assets/service-images/',
    ''
  );

  const full = path.join(imageDir, relative);

  return fs.existsSync(full) &&
         fs.statSync(full).isFile() &&
         fs.statSync(full).size > 5000;
}

/*
 * Known bad semantic matches produced by broad Wikimedia searches.
 * These are removed so the UI never presents obviously wrong demo
 * imagery as a verified service image.
 */
const BAD_TITLES = {
  'travel-flights': [
    'mig-29',
    'f-15',
    'fighter',
    'military',
    'intercept'
  ],

  'work-jobs': [
    'steve jobs',
    'iphone',
    'apple inc',
    'macintosh'
  ],

  'health-doctors': [
    'death',
    'gillray',
    'cartoon',
    'caricature',
    '1893'
  ]
};

function isBadKnownMatch(id, item) {
  const title = String(item?.title || '').toLowerCase();

  return (BAD_TITLES[id] || []).some(
    word => title.includes(word)
  );
}

/*
 * For the three known bad matches, remove the bad manifest entry.
 * The application will then use its existing SVG fallback until
 * a verified replacement is installed.
 */
function cleanBadMatches(manifest) {
  let removed = 0;

  for (const [id, item] of Object.entries(manifest)) {
    if (isBadKnownMatch(id, item)) {
      delete manifest[id];
      removed++;
      console.log(`REMOVED_BAD_IMAGE=${id}`);
    }
  }

  return removed;
}

function validateManifest(manifest) {
  let valid = 0;
  let invalid = 0;

  for (const [id, item] of Object.entries(manifest)) {
    try {
      assert(item && typeof item === 'object');
      assert(typeof item.path === 'string');
      assert(typeof item.source === 'string');
      assert(fileExistsForPath(item.path));

      if (isBadKnownMatch(id, item)) {
        throw new Error(`KNOWN_BAD_MATCH:${id}`);
      }

      valid++;
    } catch (err) {
      invalid++;
      console.error(
        `INVALID_IMAGE=${id} ${err.message}`
      );
    }
  }

  return { valid, invalid };
}

function runTests(manifest) {
  console.log('\n=== UNIT TESTS ===');

  assert(
    fs.existsSync(manifestPath),
    'TEST_FAIL_MANIFEST_MISSING'
  );

  assert(
    fs.existsSync(indexPath),
    'TEST_FAIL_INDEX_MISSING'
  );

  assert(
    fs.existsSync(imageDir),
    'TEST_FAIL_IMAGE_DIRECTORY_MISSING'
  );

  assert(
    Object.keys(manifest).length > 0,
    'TEST_FAIL_EMPTY_MANIFEST'
  );

  for (const [id, item] of Object.entries(manifest)) {
    assert(
      item.path.startsWith('/assets/service-images/'),
      `TEST_FAIL_BAD_PATH:${id}`
    );

    assert(
      fileExistsForPath(item.path),
      `TEST_FAIL_MISSING_FILE:${id}`
    );

    assert(
      !isBadKnownMatch(id, item),
      `TEST_FAIL_BAD_SEMANTIC_MATCH:${id}`
    );
  }

  const html = fs.readFileSync(indexPath, 'utf8');

  assert(
    html.includes(
      `data/service-image-manifest.js?v=${manifestVersion}`
    ),
    'TEST_FAIL_CACHE_BUST_MISSING'
  );

  console.log('PASS manifest exists');
  console.log('PASS manifest is non-empty');
  console.log('PASS all manifest paths are local');
  console.log('PASS all referenced image files exist');
  console.log('PASS known bad semantic matches are blocked');
  console.log('PASS manifest cache-busting is enabled');
  console.log('ALL_UNIT_TESTS=PASS');
}

console.log('=== ONE WORLD MATRIX DEMO IMAGE FIX ===');

assert(
  fs.existsSync(manifestPath),
  'MANIFEST_NOT_FOUND'
);

assert(
  fs.existsSync(indexPath),
  'INDEX_NOT_FOUND'
);

assert(
  fs.existsSync(imageDir),
  'IMAGE_DIRECTORY_NOT_FOUND'
);

const manifest = readManifest();

console.log(
  `MANIFEST_BEFORE=${Object.keys(manifest).length}`
);

const removed = cleanBadMatches(manifest);

writeManifest(manifest);

patchIndexCacheBust();

const result = validateManifest(manifest);

console.log(`REMOVED_BAD=${removed}`);
console.log(`VALID_IMAGES=${result.valid}`);
console.log(`INVALID_IMAGES=${result.invalid}`);

runTests(manifest);

console.log('\nIMAGE_SYSTEM=FIXED');
console.log(`MANIFEST_VERSION=${manifestVersion}`);
