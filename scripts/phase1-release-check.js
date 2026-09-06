#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const files = [
  'app/js/language.js',
  'app/js/platform.js',
  'app/js/catalog-platform.js',
  'app/js/business.js',
  'app/js/travel.js',
  'backend/server.js'
];

function fail(message) {
  console.error(`FAIL: ${message}`);
  process.exitCode = 1;
}

for (const relative of files) {
  const full = path.join(ROOT, relative);
  if (!fs.existsSync(full)) {
    fail(`missing ${relative}`);
    continue;
  }
  const result = require('child_process').spawnSync(process.execPath, ['--check', full], {
    encoding: 'utf8'
  });
  if (result.status !== 0) fail(`syntax ${relative}: ${result.stderr}`);
}

const index = fs.readFileSync(path.join(ROOT, 'app/index.html'), 'utf8');
if (index.includes('\\n')) fail('app/index.html contains literal \\n sequences');
if (!index.includes('js/language.js')) fail('language.js is not loaded');
if (!index.includes('data/services.js')) fail('service catalog is not loaded');

const { ONE_WORLD_SERVICES } = require(path.join(ROOT, 'app/data/services.js'));
if (!Array.isArray(ONE_WORLD_SERVICES) || ONE_WORLD_SERVICES.length !== 110) {
  fail(`expected 110 services, got ${ONE_WORLD_SERVICES?.length}`);
}

const language = fs.readFileSync(path.join(ROOT, 'app/js/language.js'), 'utf8');
for (const code of ['ar', 'en', 'es', 'fr', 'pt', 'de', 'it', 'tr', 'zh', 'ja', 'ko', 'hi', 'ru']) {
  if (!language.includes(`code: '${code}'`)) fail(`language ${code} missing`);
}

if (process.exitCode) process.exit(process.exitCode);

const port = Number(process.env.PORT || 3216);
const child = spawn(process.execPath, ['backend/server.js'], {
  cwd: ROOT,
  env: { ...process.env, PORT: String(port) },
  stdio: ['ignore', 'pipe', 'pipe']
});

let output = '';
child.stdout.on('data', chunk => { output += chunk; });
child.stderr.on('data', chunk => { output += chunk; });

setTimeout(async () => {
  try {
    const checks = ['/', '/api/health', '/api/services', '/js/language.js', '/js/platform.js', '/js/catalog-platform.js'];
    for (const url of checks) {
      const response = await fetch(`http://127.0.0.1:${port}${url}`);
      if (!response.ok) throw new Error(`${url} -> HTTP ${response.status}`);
    }
    const servicesResponse = await fetch(`http://127.0.0.1:${port}/api/services`);
    const payload = await servicesResponse.json();
    if (payload.count !== 110 || !Array.isArray(payload.services) || payload.services.length !== 110) {
      throw new Error(`service API expected 110, got ${payload.count}`);
    }
    console.log('PASS: Phase 1 release checks');
    console.log('services=110');
    console.log('http=healthy');
  } catch (error) {
    console.error(`FAIL: runtime smoke: ${error.message}`);
    console.error(output);
    process.exitCode = 1;
  } finally {
    child.kill('SIGTERM');
  }
}, 1200);
