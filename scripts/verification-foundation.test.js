'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const verification = require('../backend/platform/matrix/verification');
const { matrixPlatformRoute } = require('../backend/routes/matrix-platform');
const ROOT = path.resolve(__dirname, '..');
const TENANT = '123e4567-e89b-42d3-a456-426614174000';

function validSubmission(overrides = {}) {
  return {
    tenantId: TENANT,
    profileType: 'business',
    jurisdictionCode: 'US',
    entityType: 'company',
    legalName: 'Example Global LLC',
    registryAuthority: 'Secretary of State',
    websiteUrl: 'https://example.com/',
    applicantMessage: 'We are submitting our company profile for review.',
    declarationAccepted: true,
    declarationVersion: verification.DECLARATION_VERSION,
    ...overrides
  };
}

async function invoke(pathname) {
  const response = {
    writableEnded: false, destroyed: false, statusCode: 0, headers: {}, body: '',
    writeHead(status, headers) { this.statusCode = status; this.headers = headers; },
    end(body) { this.body = body || ''; this.writableEnded = true; }
  };
  await matrixPlatformRoute({ method: 'GET', url: pathname, headers: { host: 'localhost' } }, response);
  return { status: response.statusCode, payload: JSON.parse(response.body || '{}') };
}

test('business and provider verification submission is normalized with explicit declaration', () => {
  const result = verification.normalizeSubmission(validSubmission());
  assert.equal(result.profileType, 'business');
  assert.equal(result.jurisdictionCode, 'US');
  assert.equal(result.legalName, 'Example Global LLC');
  assert.equal(result.declarationVersion, verification.DECLARATION_VERSION);
  assert.equal(result.websiteUrl, 'https://example.com/');
  const provider = verification.normalizeSubmission(validSubmission({
    profileType: 'provider', entityType: 'individual_provider', jurisdictionCode: 'DE'
  }));
  assert.equal(provider.profileType, 'provider');
});

test('verification submission rejects unknown profile/entity types and malformed tenant or jurisdiction', () => {
  assert.throws(() => verification.normalizeSubmission(validSubmission({ profileType: 'customer' })), /Profile type/);
  assert.throws(() => verification.normalizeSubmission(validSubmission({ entityType: 'individual_provider' })), /Entity type/);
  assert.throws(() => verification.normalizeSubmission(validSubmission({ tenantId: 'not-a-uuid' })), /tenant ID/);
  assert.throws(() => verification.normalizeSubmission(validSubmission({ jurisdictionCode: 'USA' })), /two-letter/);
});

test('verification submission requires the current declaration', () => {
  assert.throws(() => verification.normalizeSubmission(validSubmission({ declarationAccepted: false })), /declaration/);
  assert.throws(() => verification.normalizeSubmission(validSubmission({ declarationVersion: 'old' })), /declaration/);
});

test('sensitive identity, financial and document-url fields are rejected rather than stored', () => {
  for (const field of ['passportNumber','national_id','tax_id','bankAccount','documentUrl','documents','card_number']) {
    assert.throws(() => verification.normalizeSubmission(validSubmission({ [field]: 'sensitive-value' })), /Raw identity numbers/);
  }
});

test('website references must be HTTPS and cannot embed credentials', () => {
  assert.throws(() => verification.normalizeSubmission(validSubmission({ websiteUrl: 'http://example.com' })), /HTTPS/);
  assert.throws(() => verification.normalizeSubmission(validSubmission({ websiteUrl: 'https://user:pass@example.com' })), /credentials/);
  assert.equal(verification.normalizeSubmission(validSubmission({ websiteUrl: '' })).websiteUrl, null);
});

test('review decision requires reviewer evidence attestation before approval', () => {
  assert.throws(() => verification.normalizeDecision({ action: 'approve', internalNote: 'Reviewed evidence' }), /evidenceReviewed/);
  assert.throws(() => verification.normalizeDecision({ action: 'approve', evidenceReviewed: true, evidenceReviewMethod: 'automatic_ai', internalNote: 'Reviewed evidence' }), /Evidence review method/);
  const result = verification.normalizeDecision({
    action: 'approve', evidenceReviewed: true, evidenceReviewMethod: 'official_registry',
    internalNote: 'Matched the official company register record.'
  });
  assert.equal(result.action, 'approve');
  assert.equal(result.evidenceReviewMethod, 'official_registry');
});

test('verification lifecycle enforces controlled transitions and profile status mapping', () => {
  assert.equal(verification.canTransition('submitted', 'start_review'), true);
  assert.equal(verification.canTransition('needs_information', 'approve'), false);
  assert.equal(verification.canTransition('approved', 'reject'), false);
  assert.equal(verification.profileStatusForCase('approved'), 'verified');
  assert.equal(verification.profileStatusForCase('rejected'), 'rejected');
  assert.equal(verification.profileStatusForCase('withdrawn'), 'unverified');
  assert.equal(verification.profileStatusForCase('needs_information'), 'pending');
});

test('public policy does not claim automatic KYC, document upload or provider connection', async () => {
  const response = await invoke('/api/platform/verification/policy');
  assert.equal(response.status, 200);
  assert.equal(response.payload.workflow, 'MANUAL_REVIEW_FOUNDATION');
  assert.equal(response.payload.identityProvider, 'NOT_CONFIGURED');
  assert.equal(response.payload.documentUpload, 'NOT_AVAILABLE_IN_THIS_RELEASE');
  assert.equal(response.payload.rawIdentityNumbersAccepted, false);
  assert.equal(response.payload.verificationPrinciple, 'RISK_AND_JURISDICTION_TRIGGERED');
});

test('verification API routes are authenticated and separate applicant and platform reviewer operations', () => {
  const route = fs.readFileSync(path.join(ROOT, 'backend/routes/matrix-platform.js'), 'utf8');
  for (const endpoint of [
    '/api/platform/verification/cases',
    '/api/platform/admin/verification/cases'
  ]) assert.ok(route.includes(endpoint), `route ${endpoint}`);
  assert.match(route, /requireAccount\(req\)[\s\S]{0,180}verification\.submitCase/);
  assert.match(route, /verification\.listAdminCases/);
  assert.match(route, /verification\.reviewCase/);
});

test('verification migration is additive, tenant-scoped and creates no default reviewer', () => {
  const sql = fs.readFileSync(path.join(ROOT, 'database/migrations/20261207_001_business_provider_verification.sql'), 'utf8');
  assert.match(sql, /CREATE TABLE IF NOT EXISTS matrix_platform_admins/i);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS matrix_verification_cases/i);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS matrix_verification_events/i);
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/i);
  assert.match(sql, /FORCE ROW LEVEL SECURITY/i);
  assert.match(sql, /verification:submit/i);
  assert.doesNotMatch(sql, /DROP TABLE|TRUNCATE|DELETE FROM/i);
  assert.doesNotMatch(sql, /INSERT INTO matrix_platform_admins/i);
});

test('migration manifest covers every numbered migration with exact SHA-256', () => {
  const dir = path.join(ROOT, 'database/migrations');
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  const files = fs.readdirSync(dir).filter(name => /^\d+_.+\.sql$/.test(name)).sort();
  const entries = [...manifest.migrations].sort((a,b) => a.file.localeCompare(b.file));
  assert.deepEqual(entries.map(x => x.file), files);
  for (const entry of entries) {
    assert.equal(entry.id, entry.file.replace(/\.sql$/, ''));
    assert.equal(entry.checksum, crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, entry.file))).digest('hex'));
  }
});
