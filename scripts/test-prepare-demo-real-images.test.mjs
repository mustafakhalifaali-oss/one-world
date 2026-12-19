'use strict';

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { safeId, buildSearchUrl, scoreCandidate, chooseCandidate, extensionFor } from './prepare-demo-real-images.mjs';

test('Node.js can syntax-check the production script', () => {
  const file = path.join(path.dirname(new URL(import.meta.url).pathname), 'prepare-demo-real-images.mjs');
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test('safeId produces filesystem-safe service filenames', () => {
  assert.equal(safeId('Travel & Flights'), 'travel-flights');
  assert.equal(safeId('health/doctors'), 'health-doctors');
  assert.equal(safeId('  Hotels  '), 'hotels');
});

test('Commons search URL uses file namespace and imageinfo thumbnails', () => {
  const u = new URL(buildSearchUrl('hotel room accommodation resort'));
  assert.equal(u.hostname, 'commons.wikimedia.org');
  assert.equal(u.searchParams.get('generator'), 'search');
  assert.equal(u.searchParams.get('gsrnamespace'), '6');
  assert.equal(u.searchParams.get('prop'), 'imageinfo');
  assert.equal(u.searchParams.get('iiurlwidth'), '1000');
  assert.equal(u.searchParams.get('origin'), '*');
});

test('candidate scoring rejects non-image and SVG resources', () => {
  assert.equal(scoreCandidate({ title: 'File:Hotel.svg', imageinfo: [{ mime: 'image/svg+xml', url: 'https://upload.wikimedia.org/a.svg' }] }, 'hotel room'), -Infinity);
  assert.equal(scoreCandidate({ title: 'File:Hotel.jpg', imageinfo: [{ mime: 'application/pdf', url: 'https://upload.wikimedia.org/a.pdf' }] }, 'hotel room'), -Infinity);
});

test('candidate selection prefers semantically relevant photographic results', () => {
  const pages = [
    { title: 'File:Random Logo.png', imageinfo: [{ mime: 'image/png', thumburl: 'https://upload.wikimedia.org/logo.png', size: 500000 }] },
    { title: 'File:Hotel room.jpg', imageinfo: [{ mime: 'image/jpeg', thumburl: 'https://upload.wikimedia.org/hotel.jpg', size: 500000 }] },
    { title: 'File:Diagram hotel.svg', imageinfo: [{ mime: 'image/svg+xml', thumburl: 'https://upload.wikimedia.org/diagram.svg', size: 500000 }] }
  ];
  const chosen = chooseCandidate(pages, 'hotel room accommodation');
  assert.equal(chosen.title, 'File:Hotel room.jpg');
});

test('extensionFor maps trusted image MIME types to safe local extensions', () => {
  assert.equal(extensionFor('image/jpeg', ''), '.jpg');
  assert.equal(extensionFor('image/png', ''), '.png');
  assert.equal(extensionFor('image/webp', ''), '.webp');
  assert.equal(extensionFor('', 'https://upload.wikimedia.org/x.png'), '.png');
  assert.equal(extensionFor('', 'https://upload.wikimedia.org/x.webp'), '.webp');
});
