const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');

function sha256(file) {
  return crypto
    .createHash('sha256')
    .update(fs.readFileSync(file))
    .digest('hex');
}

test('service-options-v2.js is present and unchanged', () => {
  const file = path.join(ROOT, 'app/js/service-options-v2.js');

  expect(fs.existsSync(file)).toBe(true);

  expect(sha256(file)).toBe(
    '6a80f70794c00059bb071571233c19653e73b5442f5a39a77676cf2065214010'
  );
});

test('final visual root exists', () => {
  const file = path.join(
    ROOT,
    'app/js/one-world-visual-root-final.js'
  );

  expect(fs.existsSync(file)).toBe(true);
});

test('final visual root does not modify service catalog or options', () => {
  const file = fs.readFileSync(
    path.join(ROOT, 'app/js/one-world-visual-root-final.js'),
    'utf8'
  );

  expect(file).not.toMatch(
    /service-options-v2\.js|data\/services\.js/
  );

  expect(file).not.toMatch(
    /\bfs\.(writeFile|writeFileSync|unlink|unlinkSync|rm|rmSync)\b/
  );
});

test('final visual root forbids raster service visuals', () => {
  const file = fs.readFileSync(
    path.join(ROOT, 'app/js/one-world-visual-root-final.js'),
    'utf8'
  );

  expect(file).toContain('isLegacyRaster');
  expect(file).toContain('.svg');
  expect(file).toContain('srcset');
});

test('final visual root uses only canonical V4 visual root', () => {
  const file = fs.readFileSync(
    path.join(ROOT, 'app/js/one-world-visual-root-final.js'),
    'utf8'
  );

  expect(file).toContain(
    '/assets/one-world-service-visuals-v4/services/'
  );

  expect(file).not.toContain(
    '/assets/service-images/'
  );
});

test('index loads final visual root after Wave 19 renderer', () => {
  const html = fs.readFileSync(
    path.join(ROOT, 'app/index.html'),
    'utf8'
  );

  const renderer =
    html.indexOf('service-experience-renderer-wave19.js');

  const visualRoot =
    html.indexOf('one-world-visual-root-final.js');

  expect(renderer).toBeGreaterThan(-1);
  expect(visualRoot).toBeGreaterThan(renderer);
});

test('service catalog remains available', () => {
  const file = path.join(ROOT, 'app/data/services.js');

  expect(fs.existsSync(file)).toBe(true);

  const content = fs.readFileSync(file, 'utf8');

  expect(content.length).toBeGreaterThan(10000);
  expect(content).toContain('OneWorld');
});
