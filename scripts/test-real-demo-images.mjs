#!/usr/bin/env node
'use strict';

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();

const registryPath = path.join(
  ROOT,
  'app',
  'data',
  'ONE_WORLD_SERVICE_VISUAL_REGISTRY_WAVE17.json'
);

const scriptPath =
  path.join(ROOT, 'scripts', 'install-real-demo-images.mjs');

test('registry exists', async () => {
  const stat = await fs.stat(registryPath);

  assert.equal(stat.isFile(), true);
});

test('registry contains exactly 285 services', async () => {
  const raw = await fs.readFile(registryPath, 'utf8');
  const data = JSON.parse(raw);

  assert.equal(
    Object.keys(data.services || {}).length,
    285
  );
});

test('installer exists', async () => {
  const stat = await fs.stat(scriptPath);

  assert.equal(stat.isFile(), true);
});

test('installer is valid JavaScript', async () => {
  const { default: fsSync } =
    await import('node:fs');

  const source =
    fsSync.readFileSync(scriptPath, 'utf8');

  assert.match(
    source,
    /https:\/\/commons\.wikimedia\.org/
  );

  assert.match(
    source,
    /ONE_WORLD_SERVICE_IMAGES/
  );

  assert.match(
    source,
    /AbortController/
  );

  assert.match(
    source,
    /response\.ok/
  );
});

test('demo service list has 10 services', async () => {
  const source =
    await fs.readFile(scriptPath, 'utf8');

  const expected = [
    'travel-travel',
    'travel-flights',
    'travel-hotels',
    'work-jobs',
    'education-scholarships',
    'health-doctors',
    'food-food-restaurants',
    'living-real-estate',
    'business-business',
    'global-currency-exchange'
  ];

  for (const id of expected) {
    assert.match(
      source,
      new RegExp(id.replaceAll('-', '\\-'))
    );
  }
});
