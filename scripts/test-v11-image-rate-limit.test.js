#!/usr/bin/env node
/**
 * Regression test for the V11 285-service image loading bug.
 *
 * Root cause covered here:
 *   The old server applied the API rate limiter to every GET, including
 *   static HTML/CSS/JS/JSON/SVG files. 285 image requests then exceeded
 *   the 120-request web budget and returned JSON 429 responses.
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const production = require('../backend/core/production');

function req(ip = '127.0.0.1') {
  return {
    headers: {},
    socket: { remoteAddress: ip }
  };
}

test('static web assets do not consume the API rate-limit budget', () => {
  const r = req('10.0.0.10');
  const staticPaths = [
    '/',
    '/index.html',
    '/js/platform-v11.js',
    '/css/platform-v11.css',
    '/data/service-image-manifest.js',
    '/assets/service-images/community-community.test.svg'
  ];

  for (let i = 0; i < 285; i += 1) {
    const pathname = staticPaths[i % staticPaths.length];
    const result = production.rateLimit(r, pathname);
    assert.equal(result.allowed, true, `${pathname} must remain allowed`);
    assert.equal(result.skipped, true, `${pathname} must be marked skipped`);
    assert.equal(result.remaining, null, `${pathname} must not expose an API budget`);
  }
});

test('API requests remain rate limited', () => {
  const r = req('10.0.0.11');
  const first = production.rateLimit(r, '/api/health');
  assert.equal(first.allowed, true);
  assert.equal(first.skipped, undefined);
  assert.equal(first.remaining, 119);

  let last;
  for (let i = 1; i < 120; i += 1) {
    last = production.rateLimit(r, '/api/health');
  }
  assert.equal(last.allowed, true);
  assert.equal(last.remaining, 0);

  const limited = production.rateLimit(r, '/api/services');
  assert.equal(limited.allowed, false);
  assert.equal(limited.remaining, 0);
});
