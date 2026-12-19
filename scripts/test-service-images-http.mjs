#!/usr/bin/env node
/**
 * Runtime smoke test for the local image catalog.
 * Run after starting the backend:
 *   node scripts/test-service-images-http.mjs
 * Optional:
 *   OW_BASE=http://127.0.0.1:3000 node scripts/test-service-images-http.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const BASE = process.env.OW_BASE || 'http://127.0.0.1:3000';
const manifestFile = path.join(ROOT, 'app', 'data', 'service-image-manifest.js');
const source = fs.readFileSync(manifestFile, 'utf8');
const context = { window: {} };
vm.runInNewContext(source, context, { timeout: 1000 });
const manifest = context.window.ONE_WORLD_SERVICE_IMAGES || {};
const ids = Object.keys(manifest);

let failed = 0;
let checked = 0;
const queue = ids.slice();
const workers = Array.from({ length: 8 }, async () => {
  while (queue.length) {
    const id = queue.shift();
    const rel = manifest[id]?.path;
    try {
      const res = await fetch(BASE + rel, { cache: 'no-store' });
      checked++;
      const type = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok || !type.includes('image/svg+xml')) {
        failed++;
        console.error(`FAIL ${id} HTTP=${res.status} CONTENT_TYPE=${type}`);
      }
    } catch (err) {
      failed++;
      console.error(`FAIL ${id} ${err.message}`);
    }
  }
});
await Promise.all(workers);
console.log(`IMAGE_HTTP_CHECKED=${checked}`);
console.log(`IMAGE_HTTP_FAILED=${failed}`);
if (checked !== 285 || failed !== 0) process.exit(1);
console.log('IMAGE_HTTP_ALL_285=PASS');
