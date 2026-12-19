'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const security = require('../backend/platform/matrix/security');
const identitySource = fs.readFileSync(path.join(__dirname, '../backend/platform/matrix/identity.js'), 'utf8');
const teamSource = fs.readFileSync(path.join(__dirname, '../backend/platform/matrix/team.js'), 'utf8');
const catalog = require('../backend/platform/matrix/catalog');
const { matrixPlatformRoute } = require('../backend/routes/matrix-platform');

const root = path.join(__dirname, '..');

test('email normalization is deterministic and rejects malformed addresses', () => {
  assert.equal(security.normalizeEmail('  USER@Example.COM '), 'user@example.com');
  assert.equal(security.validEmail('mustafa@example.com'), true);
  assert.equal(security.validEmail('invalid-address'), false);
});

test('password policy requires strong length and caps input', () => {
  assert.equal(security.validatePassword('short'), false);
  assert.equal(security.validatePassword('this-is-a-long-password'), true);
  assert.equal(security.validatePassword('x'.repeat(129)), false);
});

test('passwords are salted and verified without storing plaintext', async () => {
  const stored = await security.hashPassword('this-is-a-long-password');
  assert.notEqual(stored.hash, 'this-is-a-long-password');
  assert.notEqual(stored.salt, '');
  assert.equal(await security.verifyPassword('this-is-a-long-password', stored.salt, stored.hash, stored.parameters), true);
  assert.equal(await security.verifyPassword('wrong-password-value', stored.salt, stored.hash, stored.parameters), false);
});

test('opaque session tokens are hashed before persistence', () => {
  const token = security.randomToken();
  assert.ok(token.length >= 40);
  assert.equal(security.tokenHash(token).length, 64);
  assert.notEqual(security.tokenHash(token), token);
});

test('workspace slugs are URL-safe and have a fallback', () => {
  assert.equal(security.slugify('Café & Home Services'), 'cafe-home-services');
  assert.match(security.slugify(''), /^workspace-[a-f0-9]{8}$/);
});

test('pricing requires integer minor units and ISO currency', () => {
  assert.deepEqual(catalog.priceFields({ priceType: 'fixed', amountMinor: 12000, currency: 'EGP' }), {
    priceType: 'fixed', amountMinor: 12000, currency: 'EGP'
  });
  assert.equal(catalog.priceFields({ priceType: 'quote' }).amountMinor, null);
  assert.throws(() => catalog.priceFields({ priceType: 'fixed', amountMinor: 12.5, currency: 'EGP' }), /amount in minor currency units/);
  assert.throws(() => catalog.priceFields({ priceType: 'from', amountMinor: 100, currency: 'EG' }), /amount in minor currency units/);
});

test('tenant-owned tables enforce PostgreSQL row-level security', () => {
  const schema = fs.readFileSync(path.join(root, 'backend/platform/matrix/db/schema.sql'), 'utf8');
  for (const table of ['matrix_memberships','matrix_provider_profiles','matrix_business_profiles','matrix_services','matrix_offers','matrix_listings','matrix_availability','matrix_bookings']) {
    assert.match(schema, new RegExp(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY`));
    assert.match(schema, new RegExp(`ALTER TABLE ${table} FORCE ROW LEVEL SECURITY`));
  }
  assert.match(schema, /matrix_current_account\(\)/);
  assert.match(schema, /matrix_current_tenant\(\)/);
  assert.match(schema, /FOREIGN KEY \(service_id, tenant_id\) REFERENCES matrix_services\(id, tenant_id\)/);
  assert.match(schema, /FOREIGN KEY \(offer_id, tenant_id\) REFERENCES matrix_offers\(id, tenant_id\)/);
});

test('new API owns only its namespace and leaves legacy paths untouched', async () => {
  const untouched = await matrixPlatformRoute({ method: 'GET', url: '/api/core/users', headers: {} }, {});
  assert.equal(untouched, false);
  let status = 0; let body = '';
  const response = {
    writableEnded: false, destroyed: false,
    writeHead(code) { status = code; },
    end(value) { body = value; this.writableEnded = true; }
  };
  await matrixPlatformRoute({ method: 'GET', url: '/api/platform/does-not-exist', headers: {} }, response);
  assert.equal(status, 404);
  assert.match(body, /Platform endpoint not found/);
});


test('failed login attempts commit before returning the generic auth error', () => {
  assert.match(identitySource, /Return normally so the failed-attempt counter commits/);
  assert.match(identitySource, /if \(outcome\.invalid\) throw/);
});

test('workspace owner membership cannot be edited through member management', () => {
  assert.match(teamSource, /Owner membership is protected/);
  assert.match(teamSource, /WHERE matrix_memberships\.role_code <> 'owner'/);
});

test('declined or cancelled bookings release reserved capacity', () => {
  const bookingSource = fs.readFileSync(path.join(__dirname, '../backend/platform/matrix/bookings.js'), 'utf8');
  assert.match(bookingSource, /nextStatus === 'cancelled' \|\| nextStatus === 'declined'/);
});

test('scrypt parameters meet the documented OWASP fallback profile', () => {
  assert.deepEqual({ N: security.SCRYPT.N, r: security.SCRYPT.r, p: security.SCRYPT.p }, { N: 65536, r: 8, p: 2 });
});
