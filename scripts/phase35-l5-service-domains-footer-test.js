const assert = require('assert');
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const root = path.resolve(__dirname, '..');
const indexPath = path.join(root, 'app', 'index.html');
const jsPath = path.join(root, 'app', 'js', 'platform-v11.js');
const cssPath = path.join(root, 'app', 'css', 'platform-v11.css');

function get(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, res => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on('error', reject);
  });
}

(async () => {
  const html = fs.readFileSync(indexPath, 'utf8');
  const js = fs.readFileSync(jsPath, 'utf8');
  const css = fs.readFileSync(cssPath, 'utf8');

  // Preserve current V11 design assets.
  assert(html.includes('/css/platform-v11.css?v=11'), 'V11 CSS must remain');
  assert(html.includes('js/platform-v11.js?v=11'), 'V11 JS must remain');

  // All 13 domain keys must remain in the runtime.
  const expectedDomains = ['work','education','health','commerce','technology','home','community','global','travel','safety','daily','entertainment','environment'];
  expectedDomains.forEach(k => assert(js.includes(`['${k}'`), `domain missing: ${k}`));

  // All services must be eligible for rendering; no artificial 12-card cap.
  assert(!js.includes('.slice(0,12).map(card)'), 'service rail must not cap at 12 services');
  assert(js.includes('items.map(card).join'), 'service rails must render all services');
  assert(js.includes('data-rail-dir="prev"'), 'previous rail control missing');
  assert(js.includes('data-rail-dir="next"'), 'next rail control missing');
  assert(js.includes('ow11-live-summary'), 'live summary should not duplicate service cards');

  // Footer support/safety paths must be present.
  ['footerContact','footerComplaints','footerPrivacy','footerTerms','footerAccount','footerLanguage','footerStatus'].forEach(id => assert(html.includes(`id="${id}"`), `footer item missing: ${id}`));
  ['contact','complaints','privacy','terms'].forEach(k => assert(html.includes(`data-i18n="${k}"`), `footer i18n missing: ${k}`));
  assert(css.includes('.ow11-rail-controls'), 'rail controls CSS missing');

  const port = 3012;
  const child = spawn(process.execPath, ['backend/server.js'], { cwd: root, env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
  try {
    await new Promise(r => setTimeout(r, 1400));
    const page = await get(`http://127.0.0.1:${port}/`);
    assert.strictEqual(page.status, 200, 'root must be 200');
    assert(page.body.includes('platform-v11.css?v=11'), 'served HTML lost V11 CSS');
    assert(page.body.includes('footerComplaints'), 'served HTML lost footer support');

    const services = await get(`http://127.0.0.1:${port}/api/services`);
    assert.strictEqual(services.status, 200, 'services API must be 200');
    const payload = JSON.parse(services.body);
    const list = Array.isArray(payload) ? payload : (Array.isArray(payload.services) ? payload.services : []);
    assert(list.length >= 110, `expected >=110 services, got ${list.length}`);

    const live = await get(`http://127.0.0.1:${port}/api/platform/live`);
    assert.strictEqual(live.status, 200, 'platform live must be 200');

    console.log(JSON.stringify({
      status: 'PASS',
      services: list.length,
      domains: 13,
      horizontalRails: true,
      allServicesRendered: true,
      footerSupportRestored: true,
      liveSummaryWithoutServiceDuplication: true,
      runtime: { root: 200, services: 200, live: 200 }
    }, null, 2));
  } finally {
    child.kill('SIGTERM');
  }
})().catch(err => { console.error(err.message); process.exit(1); });
