'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const integrations = require('../backend/platform/matrix/integrations');

test('extended taxonomy has 40 unique domains and rich service options', () => {
  const catalog = integrations.getCatalog();
  assert.equal(catalog.domains.length, 40);
  assert.equal(new Set(catalog.domains.map(d => d.id)).size, 40);
  assert.ok(catalog.domains.every(d => d.serviceOptions.length >= 10));
  assert.ok(catalog.domains.reduce((n, d) => n + d.serviceOptions.length, 0) >= 450);
  assert.ok(catalog.domains.every(d => d.description.ar && d.description.en && d.imageQuery));
});

test('integration disclosure does not pretend that payment or maps are enabled', () => {
  const rows = integrations.integrationsInfo();
  const payments = rows.find(x => x.id === 'payments');
  const maps = rows.find(x => x.id === 'maps');
  assert.equal(payments.status, 'not_configured');
  assert.equal(maps.status, 'planned');
});

test('safeText removes HTML fragments from upstream attribution metadata', () => {
  assert.equal(integrations._safeText('<a href="x">Artist</a> &amp; Co'), 'Artist & Co');
});


test('flight search is truthful when Amadeus credentials are absent', async () => {
  const oldId = process.env.AMADEUS_CLIENT_ID; const oldSecret = process.env.AMADEUS_CLIENT_SECRET;
  delete process.env.AMADEUS_CLIENT_ID; delete process.env.AMADEUS_CLIENT_SECRET;
  const result = await integrations.searchFlights({ origin: 'CAI', destination: 'LHR', departureDate: '2030-01-15', adults: 1, currencyCode: 'USD' });
  assert.equal(result.configured, false); assert.equal(result.data.length, 0); assert.equal(result.searchOnly, true);
  if (oldId !== undefined) process.env.AMADEUS_CLIENT_ID = oldId;
  if (oldSecret !== undefined) process.env.AMADEUS_CLIENT_SECRET = oldSecret;
});

test('flight search rejects invalid IATA codes and invalid date ranges', () => {
  assert.throws(() => integrations.validateFlightSearch({ origin: 'CAIRO', destination: 'LHR', departureDate: '2030-01-15' }));
  assert.throws(() => integrations.validateFlightSearch({ origin: 'CAI', destination: 'LHR', departureDate: '2030-01-15', returnDate: '2030-01-14' }));
});


test('flight search accepts real YYYY-MM-DD calendar dates', () => {
  assert.doesNotThrow(() => integrations.validateFlightSearch({ origin: 'CAI', destination: 'LHR', departureDate: '2030-01-15' }));
  assert.throws(() => integrations.validateFlightSearch({ origin: 'CAI', destination: 'LHR', departureDate: '2030-02-30' }));
  assert.throws(() => integrations.validateFlightSearch({ origin: 'CAI', destination: 'LHR', departureDate: '2030/01/15' }));
});
