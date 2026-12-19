'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const ROOT = path.resolve(__dirname, '..');
const directory = require('../backend/platform/matrix/market-directory');
const { matrixPlatformRoute } = require('../backend/routes/matrix-platform');

test('US and EU market directory is structurally valid and English-first', () => {
  const data = directory.getDirectory();
  assert.equal(data.defaultPlatformLocale, 'en');
  assert.equal(data.markets.length, 2);
  assert.equal(data.countries.length, 28);
  assert.equal(directory.getCountries('US').length, 1);
  assert.equal(directory.getCountries('EU').length, 27);
  assert.deepEqual(data.markets.map(x => x.code).sort(), ['EU','US']);
});

test('country codes are unique and each country has a supported currency and safe state', () => {
  const data = directory.getDirectory();
  const codes = data.countries.map(x => x.code);
  assert.equal(new Set(codes).size, codes.length);
  const currencyCodes = new Set(data.currencies.map(x => x.code));
  assert.ok(data.currencies.every(x => x.status === 'REFERENCE_ONLY'));
  assert.equal(directory.getCountry('DE').defaultLocale, 'en');
  assert.deepEqual(directory.getCountry('DE').nativeLocales, ['de-DE']);
  for (const country of data.countries) {
    assert.match(country.code, /^[A-Z]{2}$/);
    assert.ok(currencyCodes.has(country.currency), `${country.code} currency is registered`);
    assert.equal(country.availabilityState, 'FOUNDATION_ONLY');
    assert.equal(country.operationalControls.payments, 'NOT_CONFIGURED');
    assert.equal(country.operationalControls.sellerVerification, 'REQUIRES_PROVIDER_CONFIGURATION');
  }
});

test('EU currency assignment reflects the 21 euro-area members and six non-euro members', () => {
  const eu = directory.getCountries('EU');
  const euro = eu.filter(x => x.currency === 'EUR');
  const other = eu.filter(x => x.currency !== 'EUR');
  assert.equal(euro.length, 21);
  assert.deepEqual(other.map(x => x.code).sort(), ['CZ','DK','HU','PL','RO','SE']);
  assert.equal(directory.getCountry('BG').currency, 'EUR');
});

test('all numbered SQL migrations are covered by valid exact SHA-256 manifest entries', () => {
  const dir = path.join(ROOT, 'database/migrations');
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  const disk = fs.readdirSync(dir).filter(name => /^\d+_.+\.sql$/.test(name)).sort();
  const entries = [...manifest.migrations].sort((a,b) => a.file.localeCompare(b.file));
  assert.equal(manifest.engine, 'postgresql');
  assert.deepEqual(entries.map(x => x.file), disk);
  for (const entry of entries) {
    assert.equal(entry.id, entry.file.replace(/\.sql$/, ''));
    const actual = crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,entry.file))).digest('hex');
    assert.equal(entry.checksum, actual, `${entry.file} checksum`);
  }
});

test('market migration is additive and keeps payment and market activation disabled', () => {
  const sql = fs.readFileSync(path.join(ROOT,'database/migrations/20261206_001_us_eu_market_foundation.sql'),'utf8');
  assert.match(sql, /CREATE TABLE IF NOT EXISTS owm_market_registry/i);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS owm_market_countries/i);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS owm_currency_registry/i);
  assert.match(sql, /transactions_enabled BOOLEAN NOT NULL DEFAULT FALSE/i);
  assert.match(sql, /'NOT_CONFIGURED'/i);
  assert.doesNotMatch(sql, /DROP TABLE|TRUNCATE|DELETE FROM/i);
});

test('public market API is wired and the platform uses the English-first locale bundle', () => {
  const route = fs.readFileSync(path.join(ROOT,'backend/routes/matrix-platform.js'),'utf8');
  const html = fs.readFileSync(path.join(ROOT,'app/platform/index.html'),'utf8');
  const app = fs.readFileSync(path.join(ROOT,'app/platform/app.js'),'utf8');
  assert.match(route, /\/api\/platform\/markets/);
  assert.match(html, /<html lang="en" dir="ltr">/);
  assert.match(html, /\/platform\/i18n\.js/);
  assert.match(app, /loadMarketDirectory\(\)/);
  assert.match(app, /OWM_I18N\.setLocale/);
});


test('public market and country endpoints return the versioned directory without a database connection', async () => {
  async function request(pathname) {
    const response = {
      writableEnded: false,
      destroyed: false,
      statusCode: 0,
      headers: {},
      body: '',
      writeHead(status, headers) { this.statusCode = status; this.headers = headers; },
      end(body) { this.body = body || ''; this.writableEnded = true; }
    };
    const request = { method: 'GET', url: pathname, headers: { host: 'localhost' } };
    await matrixPlatformRoute(request, response);
    return { status: response.statusCode, payload: JSON.parse(response.body || '{}') };
  }
  const all = await request('/api/platform/markets');
  assert.equal(all.status, 200);
  assert.equal(all.payload.countries.length, 28);
  const eu = await request('/api/platform/markets/EU');
  assert.equal(eu.status, 200);
  assert.equal(eu.payload.countries.length, 27);
  const bulgaria = await request('/api/platform/countries/BG');
  assert.equal(bulgaria.status, 200);
  assert.equal(bulgaria.payload.data.currency, 'EUR');
  const unknown = await request('/api/platform/countries/ZZ');
  assert.equal(unknown.status, 404);
});
