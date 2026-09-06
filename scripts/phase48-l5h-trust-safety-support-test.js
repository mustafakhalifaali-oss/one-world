const assert = require('assert');
const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');

for (const file of [
  'backend/routes/support.js',
  'backend/server.js',
  'app/js/platform-v11.js'
]) {
  assert(fs.existsSync(path.join(ROOT, file)), `missing ${file}`);
}

const index = fs.readFileSync(path.join(ROOT, 'app/index.html'), 'utf8');
assert(index.includes('platform-v11.css'), 'V11 CSS missing');
assert(index.includes('platform-v11.js'), 'V11 JS missing');
assert(!index.includes('platform-v6.js'), 'legacy v6 must not be entry-loaded');
assert(!index.includes('catalog-platform.js'), 'legacy catalog must not be entry-loaded');

function request(pathname, options = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port: 3328, path: pathname, method: options.method || 'GET', headers: options.headers || {} }, res => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => {
        let data;
        try { data = JSON.parse(body); } catch { data = body; }
        resolve({ status: res.statusCode, data });
      });
    });
    req.on('error', reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}

async function main() {
  const checks = [];
  const health = await request('/api/health');
  assert.strictEqual(health.status, 200);
  checks.push(['health', 200]);

  const security = await request('/api/support/docs/security');
  assert.strictEqual(security.status, 200);
  assert(Array.isArray(security.data.topics));
  checks.push(['security-doc', 200]);

  const privacy = await request('/api/support/docs/privacy');
  assert.strictEqual(privacy.status, 200);
  checks.push(['privacy-doc', 200]);

  const emergency = await request('/api/support/emergency');
  assert.strictEqual(emergency.status, 200);
  checks.push(['emergency', 200]);

  const contact = await request('/api/support/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Automated Test', email: 'qa@example.com', subject: 'L5-H test', message: 'automated runtime check' })
  });
  assert.strictEqual(contact.status, 201);
  assert(contact.data.ticketId);
  checks.push(['contact', 201]);

  const complaint = await request('/api/support/complaints', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ category: 'test', message: 'should reject unauthenticated request' })
  });
  assert.strictEqual(complaint.status, 401);
  checks.push(['complaint-unauthenticated', 401]);

  const source = fs.readFileSync(path.join(ROOT, 'app/js/platform-v11.js'), 'utf8');
  for (const token of ['supportForm(\'contact\')', 'supportForm(\'complaint\')', 'openSupportDoc(\'security\'', 'openSupportDoc(\'privacy\'', 'openSupportDoc(\'accessibility\'', 'openSupportDoc(\'terms\'']) {
    assert(source.includes(token), `missing UI hook ${token}`);
  }
  checks.push(['v11-support-hooks', true]);

  console.log(JSON.stringify({ status: 'PASS', checks }, null, 2));
}

main().catch(error => {
  console.error(JSON.stringify({ status: 'FAIL', error: error.message }, null, 2));
  process.exit(1);
});
