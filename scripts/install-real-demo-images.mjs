#!/usr/bin/env node
'use strict';

import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();

const REGISTRY = path.join(
  ROOT,
  'app',
  'data',
  'ONE_WORLD_SERVICE_VISUAL_REGISTRY_WAVE17.json'
);

const IMAGE_DIR = path.join(
  ROOT,
  'app',
  'assets',
  'service-images'
);

const MANIFEST = path.join(
  ROOT,
  'app',
  'data',
  'service-image-manifest.js'
);

const SERVICES = [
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

const TIMEOUT_MS = 15000;
const WIDTH = 900;

function log(message) {
  process.stdout.write(`${message}\n`);
}

function fail(message, error) {
  const detail = error instanceof Error ? `: ${error.message}` : '';
  throw new Error(`${message}${detail}`);
}

function safeFilename(id) {
  return String(id)
    .replace(/[^A-Za-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
}

function isImageContentType(value) {
  return /^image\/(jpeg|jpg|png|webp)$/i.test(String(value || ''));
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': 'One-World-Matrix-Demo/1.0',
        'Accept': 'application/json,image/*,*/*;q=0.8',
        ...(options.headers || {})
      }
    });

    return response;
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new Error(`request timeout after ${TIMEOUT_MS}ms`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function readRegistry() {
  let raw;

  try {
    raw = await fs.readFile(REGISTRY, 'utf8');
  } catch (error) {
    fail(`Cannot read registry ${REGISTRY}`, error);
  }

  try {
    const data = JSON.parse(raw);

    if (!data || typeof data !== 'object') {
      throw new Error('registry is not an object');
    }

    if (!data.services || typeof data.services !== 'object') {
      throw new Error('registry.services is missing');
    }

    return data.services;
  } catch (error) {
    fail('Invalid service registry JSON', error);
  }
}

async function searchCommons(query) {
  const url =
    'https://commons.wikimedia.org/w/api.php?' +
    new URLSearchParams({
      action: 'query',
      generator: 'search',
      gsrsearch: `${query} photograph`,
      gsrnamespace: '6',
      gsrlimit: '10',
      prop: 'imageinfo',
      iiprop: 'url|mime|size',
      iiurlwidth: String(WIDTH),
      format: 'json',
      formatversion: '2'
    }).toString();

  const response = await fetchWithTimeout(url);

  if (!response.ok) {
    throw new Error(`Commons API HTTP ${response.status}`);
  }

  const data = await response.json();

  if (data.error) {
    throw new Error(
      `Commons API: ${data.error.code || 'unknown'}`
    );
  }

  const pages = Array.isArray(data?.query?.pages)
    ? data.query.pages
    : [];

  return pages
    .map(page => {
      const info = page?.imageinfo?.[0];
      return {
        title: page?.title || '',
        url: info?.thumburl || info?.url || '',
        mime: info?.mime || ''
      };
    })
    .filter(item =>
      item.url &&
      isImageContentType(item.mime)
    );
}

async function downloadImage(url) {
  const response = await fetchWithTimeout(url, {
    headers: {
      Accept: 'image/avif,image/webp,image/jpeg,image/png,image/*;q=0.9'
    }
  });

  if (!response.ok) {
    throw new Error(`image HTTP ${response.status}`);
  }

  const contentType =
    response.headers.get('content-type') || '';

  if (!isImageContentType(contentType)) {
    throw new Error(
      `not an accepted image content-type: ${contentType}`
    );
  }

  const buffer = Buffer.from(await response.arrayBuffer());

  if (buffer.length < 5000) {
    throw new Error(
      `image is suspiciously small: ${buffer.length} bytes`
    );
  }

  return {
    buffer,
    contentType
  };
}

function extension(contentType) {
  if (/png/i.test(contentType)) return 'png';
  if (/webp/i.test(contentType)) return 'webp';
  return 'jpg';
}

async function writeManifest(entries) {
  const lines = [
    'window.ONE_WORLD_SERVICE_IMAGES = ',
    JSON.stringify(entries, null, 2),
    ';'
  ];

  await fs.writeFile(
    MANIFEST,
    lines.join(''),
    'utf8'
  );
}

async function main() {
  log('=== ONE WORLD MATRIX REAL DEMO IMAGES ===');

  await fs.mkdir(IMAGE_DIR, { recursive: true });

  const registry = await readRegistry();

  const manifest = {};
  let success = 0;
  let failed = 0;

  for (const id of SERVICES) {
    const service = registry[id];

    if (!service) {
      log(`FAIL ${id}: service not found in registry`);
      failed++;
      continue;
    }

    const query = [
      service.name || id,
      service.domain || '',
      service.imageQuery || ''
    ]
      .filter(Boolean)
      .join(' ');

    log(`SEARCH ${id}: ${query}`);

    try {
      const candidates = await searchCommons(query);

      if (!candidates.length) {
        throw new Error('no suitable Commons image found');
      }

      let selected = null;

      for (const candidate of candidates) {
        try {
          const image = await downloadImage(candidate.url);

          selected = {
            ...candidate,
            image
          };

          break;
        } catch {
          // Try the next candidate.
        }
      }

      if (!selected) {
        throw new Error(
          'Commons returned candidates but none could be downloaded'
        );
      }

      const filename =
        `${safeFilename(id)}.${extension(selected.image.contentType)}`;

      const destination =
        path.join(IMAGE_DIR, filename);

      await fs.writeFile(
        destination,
        selected.image.buffer
      );

      manifest[id] = {
        path: `/assets/service-images/${filename}`,
        source: 'Wikimedia Commons',
        title: selected.title,
        query
      };

      success++;

      log(
        `OK   ${id} -> ${filename} (${selected.image.buffer.length} bytes)`
      );
    } catch (error) {
      failed++;

      log(
        `FAIL ${id}: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  if (success === 0) {
    throw new Error(
      'NO_IMAGES_DOWNLOADED: network/source access failed or Commons returned no usable images'
    );
  }

  await writeManifest(manifest);

  log('');
  log(`IMAGES_OK=${success}`);
  log(`IMAGES_FAILED=${failed}`);
  log(`MANIFEST=${MANIFEST}`);
  log('REAL_DEMO_IMAGES=READY');
}

main().catch(error => {
  console.error('');
  console.error('IMAGE_INSTALL_FAILED');
  console.error(error.message);
  process.exitCode = 1;
});
