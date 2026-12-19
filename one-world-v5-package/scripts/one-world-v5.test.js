'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const os = require('os');
const cp = require('child_process');

const main = require('./one-world-v5.js');
const ROOT_PACKAGE = path.resolve(__dirname, '..');
const GUARD = path.join(ROOT_PACKAGE, 'app/js/one-world-service-visual-guard-v5.js');

function tmpProject() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'ow-v5-fixture-'));
}
function write(p, s) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); }
function read(p) { return fs.readFileSync(p, 'utf8'); }

function fixtureRoot() {
  const root = tmpProject();
  write(path.join(root, 'app/index.html'), '<html><body><div id="app"></div></body></html>');
  write(path.join(root, 'app/js/services.js'), "const services = [{id:'a',name:'Flights'}];\n" + 'x'.repeat(120));
  write(path.join(root, 'app/js/service-options-v2.js'), "const ServiceOptionCatalogV2 = {a:[{id:'one',label:'One'}]};\n" + 'x'.repeat(240));
  write(path.join(root, 'app/js/service-translations.js'), "const translations = {a:{en:'Flights'}};\n" + 'x'.repeat(80));
  write(path.join(root, 'app/data/service-expansion-175.json'), JSON.stringify([{id:'a',options:['one']}], null, 2));
  write(path.join(root, 'app/data/services.js'), "module.exports=[{id:'a',name:'Flights'}];\n");
  return root;
}

function createBackup(root) {
  const b = path.join(root, 'one-world-image-root-v4-backup-TEST');
  write(path.join(b, 'app/js/service-options-v2.js'), "const ServiceOptionCatalogV2 = {a:[{id:'one',label:'One'},{id:'two',label:'Two'}]};\n" + 'y'.repeat(1000));
  write(path.join(b, 'app/data/service-expansion-175.json'), JSON.stringify([{id:'a',options:['one','two']}], null, 2));
  return b;
}

test('package runtime guard has valid JavaScript syntax', () => {
  const r = cp.spawnSync(process.execPath, ['--check', GUARD], { encoding:'utf8' });
  assert.equal(r.status, 0, r.stderr || r.stdout);
});

test('runtime guard contains no literal escaped newline program prefix', () => {
  assert.equal(read(GUARD).includes('\\n(function'), false);
});

test('healthy service-option catalog is never overwritten', () => {
  const root = fixtureRoot();
  const before = main.statInfo(path.join(root, 'app/js/service-options-v2.js'));
  const report = main.run(root, true);
  const after = main.statInfo(path.join(root, 'app/js/service-options-v2.js'));
  assert.equal(after.sha256, before.sha256);
  assert.equal(report.catalog.find(x => x.rel === 'app/js/service-options-v2.js').restored, false);
});

test('truncated service-option catalog can be restored from an explicit backup', () => {
  const root = fixtureRoot();
  createBackup(root);
  const target = path.join(root, 'app/js/service-options-v2.js');
  write(target, 'const ServiceOptionCatalogV2 = {};\n');
  const beforeBytes = fs.statSync(target).size;
  const report = main.run(root, true);
  const afterBytes = fs.statSync(target).size;
  const item = report.catalog.find(x => x.rel === 'app/js/service-options-v2.js');
  assert.equal(item.restored, true);
  assert.ok(afterBytes > beforeBytes);
  assert.match(read(target), /two/);
});

test('old service image directory is moved to quarantine, not deleted', () => {
  const root = fixtureRoot();
  const oldDir = path.join(root, 'app/assets/service-images');
  write(path.join(oldDir, 'flights.jpg'), 'old-photo');
  main.run(root, true);
  assert.equal(fs.existsSync(oldDir), false);
  const recovered = path.join(root, 'one-world-image-root-v4-backup-TEST');
  const quarantineCandidates = [];
  function scan(d) {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, {withFileTypes:true})) {
      const p = path.join(d,e.name);
      if (e.isDirectory()) scan(p); else if (e.name === 'flights.jpg') quarantineCandidates.push(p);
    }
  }
  scan(root);
  assert.ok(quarantineCandidates.some(p => p.includes('one-world-v5-recovery-')));
});

test('V5 index injection is idempotent', () => {
  const root = fixtureRoot();
  main.run(root, true);
  const first = read(path.join(root, 'app/index.html'));
  main.run(root, true);
  const second = read(path.join(root, 'app/index.html'));
  const markerCount = (second.match(/one-world-service-visual-guard-v5\.js/g) || []).length;
  assert.equal(markerCount, 1);
  assert.ok(second.length >= first.length);
});

console.log('ONE_WORLD_V5_UNIT_TESTS=PASS');
