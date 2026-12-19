'use strict';

const { id } = require('./security');
const { withContext } = require('./db');
const { requirePermission } = require('./access');

const DECLARATION_VERSION = 'OWM-BUSINESS-PROVIDER-VERIFICATION-1.0';
const CASE_STATUSES = Object.freeze(['submitted', 'in_review', 'needs_information', 'approved', 'rejected', 'withdrawn']);
const ACTIVE_STATUSES = Object.freeze(['submitted', 'in_review', 'needs_information']);
const ENTITY_TYPES = Object.freeze({
  business: ['company', 'partnership', 'sole_proprietor', 'nonprofit', 'public_body', 'other'],
  provider: ['individual_provider', 'service_company', 'other']
});
const REVIEW_METHODS = Object.freeze(['official_registry', 'secure_document_review']);
const FORBIDDEN_FIELDS = new Set([
  'documents', 'document', 'documenturl', 'document_url', 'fileurl', 'file_url',
  'passport', 'passportnumber', 'passport_number', 'ssn', 'socialsecuritynumber',
  'taxid', 'tax_id', 'nationalid', 'national_id', 'idnumber', 'id_number',
  'bankaccount', 'bank_account', 'routingnumber', 'routing_number', 'cardnumber', 'card_number'
]);

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

function cleanText(value, max, required = false, label = 'Value') {
  const text = String(value == null ? '' : value).trim();
  if (required && (text.length < 2 || text.length > max)) throw httpError(400, `${label} must contain 2–${max} characters.`);
  if (!required && text.length > max) throw httpError(400, `${label} must not exceed ${max} characters.`);
  return text || null;
}

function rejectSensitiveInputs(payload) {
  for (const key of Object.keys(payload || {})) {
    const normalized = key.replace(/[^a-z0-9]/gi, '').toLowerCase();
    if (FORBIDDEN_FIELDS.has(normalized)) {
      throw httpError(400, 'Raw identity numbers, financial details and document URLs are not accepted by this workflow.');
    }
  }
}

function normalizeWebsite(value) {
  const text = cleanText(value, 300, false, 'Website URL');
  if (!text) return null;
  let parsed;
  try { parsed = new URL(text); } catch (_) { throw httpError(400, 'Website URL must be a valid HTTPS URL.'); }
  if (parsed.protocol !== 'https:' || !parsed.hostname || parsed.username || parsed.password) {
    throw httpError(400, 'Website URL must use HTTPS and must not contain embedded credentials.');
  }
  return parsed.toString();
}

function normalizeSubmission(payload = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw httpError(400, 'A JSON object is required.');
  rejectSensitiveInputs(payload);
  const profileType = String(payload.profileType || '').trim().toLowerCase();
  if (!['business', 'provider'].includes(profileType)) throw httpError(400, 'Profile type must be business or provider.');
  const tenantId = String(payload.tenantId || '').trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(tenantId)) {
    throw httpError(400, 'A valid workspace tenant ID is required.');
  }
  const jurisdictionCode = String(payload.jurisdictionCode || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(jurisdictionCode)) throw httpError(400, 'Jurisdiction must be a two-letter country code.');
  const entityType = String(payload.entityType || '').trim().toLowerCase();
  if (!ENTITY_TYPES[profileType].includes(entityType)) throw httpError(400, 'Entity type is not valid for this profile.');
  const legalName = cleanText(payload.legalName, 180, true, 'Legal name');
  const registryAuthority = cleanText(payload.registryAuthority, 140, false, 'Registry authority');
  const websiteUrl = normalizeWebsite(payload.websiteUrl);
  if (payload.declarationAccepted !== true || payload.declarationVersion !== DECLARATION_VERSION) {
    throw httpError(400, 'The current verification declaration must be accepted.');
  }
  const applicantMessage = cleanText(payload.applicantMessage, 1000, false, 'Applicant message');
  return {
    tenantId,
    profileType,
    jurisdictionCode,
    entityType,
    legalName,
    registryAuthority,
    websiteUrl,
    applicantMessage,
    declarationVersion: DECLARATION_VERSION
  };
}

function canTransition(from, action) {
  const transitions = {
    submitted: ['start_review', 'request_information', 'approve', 'reject', 'withdraw'],
    in_review: ['request_information', 'approve', 'reject', 'withdraw'],
    needs_information: ['reject', 'withdraw'],
    approved: [],
    rejected: [],
    withdrawn: []
  };
  return Boolean(transitions[from] && transitions[from].includes(action));
}

function profileStatusForCase(status) {
  if (status === 'approved') return 'verified';
  if (status === 'rejected') return 'rejected';
  if (status === 'withdrawn') return 'unverified';
  return 'pending';
}

function publicPolicy() {
  return {
    version: '1.0',
    declarationVersion: DECLARATION_VERSION,
    workflow: 'MANUAL_REVIEW_FOUNDATION',
    identityProvider: 'NOT_CONFIGURED',
    documentUpload: 'NOT_AVAILABLE_IN_THIS_RELEASE',
    rawIdentityNumbersAccepted: false,
    verificationPrinciple: 'RISK_AND_JURISDICTION_TRIGGERED',
    supportedProfileTypes: ['business', 'provider'],
    caseStatuses: CASE_STATUSES,
    approvalRule: 'A platform reviewer must record an evidence-review method and explicitly attest that evidence was checked.',
    note: 'This workflow does not perform automated identity, sanctions, tax, licensing or registry checks. Country-specific requirements require separate review.'
  };
}

function applicantCase(row) {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    profileType: row.profile_type,
    status: row.status,
    jurisdictionCode: row.jurisdiction_code,
    entityType: row.entity_type,
    legalName: row.legal_name,
    registryAuthority: row.registry_authority,
    websiteUrl: row.website_url,
    applicantMessage: row.applicant_message,
    declarationVersion: row.declaration_version,
    submittedAt: row.submitted_at,
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function adminCase(row) {
  return {
    ...applicantCase(row),
    submittedBy: row.submitted_by,
    reviewedBy: row.reviewed_by,
    reviewEvidenceMethod: row.review_evidence_method,
    reviewerInternalNote: row.reviewer_internal_note
  };
}

async function assertWorkspacePermission(accountId, tenantId, permission) {
  if (!await requirePermission(accountId, tenantId, permission)) {
    throw httpError(403, 'You do not have permission to manage verification for this workspace.');
  }
}

async function appendEvent(client, fields) {
  await client.query(
    `INSERT INTO matrix_verification_events
      (id,case_id,tenant_id,actor_account_id,actor_type,event_type,from_status,to_status,applicant_message,internal_note)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [id(), fields.caseId, fields.tenantId, fields.actorAccountId || null, fields.actorType,
      fields.eventType, fields.fromStatus || null, fields.toStatus || null,
      fields.applicantMessage || null, fields.internalNote || null]
  );
  await client.query(
    `INSERT INTO matrix_audit_events (id,tenant_id,account_id,event_type,entity_type,entity_id,details)
     VALUES ($1,$2,$3,$4,'verification_case',$5,$6::jsonb)`,
    [id(), fields.tenantId, fields.actorAccountId || null, `verification.${fields.eventType}`,
      fields.caseId, JSON.stringify({ fromStatus: fields.fromStatus || null, toStatus: fields.toStatus || null })]
  );
}

async function getCases(account, tenantId) {
  if (!tenantId) throw httpError(400, 'Workspace tenant ID is required.');
  await assertWorkspacePermission(account.id, tenantId, 'verification:view');
  return withContext({ accountId: account.id, tenantId }, async client => {
    const result = await client.query(
      `SELECT id,tenant_id,profile_type,status,jurisdiction_code,entity_type,legal_name,
              registry_authority,website_url,applicant_message,declaration_version,
              submitted_at,reviewed_at,created_at,updated_at
       FROM matrix_verification_cases WHERE tenant_id=$1 ORDER BY created_at DESC LIMIT 50`, [tenantId]
    );
    return result.rows.map(applicantCase);
  });
}

async function submitCase(account, payload) {
  const input = normalizeSubmission(payload);
  await assertWorkspacePermission(account.id, input.tenantId, 'verification:submit');
  const profileTable = input.profileType === 'business' ? 'matrix_business_profiles' : 'matrix_provider_profiles';
  return withContext({ accountId: account.id, tenantId: input.tenantId }, async client => {
    const profile = await client.query(
      `SELECT id,verification_status FROM ${profileTable} WHERE tenant_id=$1 LIMIT 1 FOR UPDATE`, [input.tenantId]
    );
    if (!profile.rowCount) throw httpError(404, 'Business or provider profile was not found in this workspace.');
    if (profile.rows[0].verification_status === 'verified') throw httpError(409, 'This profile is already verified. Use a separately approved re-verification process if its status must be reviewed again.');
    const active = await client.query(
      `SELECT id,status FROM matrix_verification_cases
       WHERE tenant_id=$1 AND profile_type=$2 AND status = ANY($3::text[])
       ORDER BY created_at DESC LIMIT 1`, [input.tenantId, input.profileType, ACTIVE_STATUSES]
    );
    if (active.rowCount) throw httpError(409, `An active verification case already exists (${active.rows[0].status}). Resubmit it if more information was requested.`);
    const caseId = id();
    const inserted = await client.query(
      `INSERT INTO matrix_verification_cases
       (id,tenant_id,profile_type,profile_id,submitted_by,status,jurisdiction_code,entity_type,legal_name,
        registry_authority,website_url,applicant_message,declaration_version,declaration_accepted_at,submitted_at)
       VALUES ($1,$2,$3,$4,$5,'submitted',$6,$7,$8,$9,$10,$11,$12,NOW(),NOW())
       RETURNING id,tenant_id,profile_type,status,jurisdiction_code,entity_type,legal_name,
                 registry_authority,website_url,applicant_message,declaration_version,submitted_at,reviewed_at,created_at,updated_at`,
      [caseId, input.tenantId, input.profileType, profile.rows[0].id, account.id,
        input.jurisdictionCode, input.entityType, input.legalName, input.registryAuthority,
        input.websiteUrl, input.applicantMessage, input.declarationVersion]
    );
    await client.query(`UPDATE ${profileTable} SET verification_status='pending',updated_at=NOW() WHERE tenant_id=$1`, [input.tenantId]);
    await appendEvent(client, {
      caseId, tenantId: input.tenantId, actorAccountId: account.id, actorType: 'applicant',
      eventType: 'submitted', fromStatus: null, toStatus: 'submitted', applicantMessage: input.applicantMessage
    });
    return applicantCase(inserted.rows[0]);
  });
}

async function resubmitCase(account, caseId, payload) {
  const input = normalizeSubmission({ ...payload, tenantId: payload.tenantId, declarationAccepted: payload.declarationAccepted, declarationVersion: payload.declarationVersion });
  await assertWorkspacePermission(account.id, input.tenantId, 'verification:submit');
  const profileTable = input.profileType === 'business' ? 'matrix_business_profiles' : 'matrix_provider_profiles';
  return withContext({ accountId: account.id, tenantId: input.tenantId }, async client => {
    const current = await client.query(
      `SELECT * FROM matrix_verification_cases WHERE id=$1 AND tenant_id=$2 FOR UPDATE`, [caseId, input.tenantId]
    );
    if (!current.rowCount) throw httpError(404, 'Verification case was not found.');
    if (current.rows[0].status !== 'needs_information') throw httpError(409, 'Only a case awaiting more information can be resubmitted.');
    if (current.rows[0].profile_type !== input.profileType) throw httpError(400, 'Profile type does not match the existing verification case.');
    const updated = await client.query(
      `UPDATE matrix_verification_cases SET jurisdiction_code=$1,entity_type=$2,legal_name=$3,
        registry_authority=$4,website_url=$5,applicant_message=$6,declaration_version=$7,
        declaration_accepted_at=NOW(),status='submitted',submitted_at=NOW(),reviewed_at=NULL,
        reviewed_by=NULL,review_evidence_method=NULL,reviewer_internal_note=NULL,updated_at=NOW()
       WHERE id=$8 AND tenant_id=$9
       RETURNING id,tenant_id,profile_type,status,jurisdiction_code,entity_type,legal_name,
         registry_authority,website_url,applicant_message,declaration_version,submitted_at,reviewed_at,created_at,updated_at`,
      [input.jurisdictionCode,input.entityType,input.legalName,input.registryAuthority,input.websiteUrl,
       input.applicantMessage,input.declarationVersion,caseId,input.tenantId]
    );
    await client.query(`UPDATE ${profileTable} SET verification_status='pending',updated_at=NOW() WHERE tenant_id=$1`, [input.tenantId]);
    await appendEvent(client, {
      caseId, tenantId: input.tenantId, actorAccountId: account.id, actorType: 'applicant',
      eventType: 'resubmitted', fromStatus: 'needs_information', toStatus: 'submitted', applicantMessage: input.applicantMessage
    });
    return applicantCase(updated.rows[0]);
  });
}

async function withdrawCase(account, caseId, payload) {
  const tenantId = String(payload.tenantId || '').trim();
  if (!tenantId) throw httpError(400, 'Workspace tenant ID is required.');
  await assertWorkspacePermission(account.id, tenantId, 'verification:submit');
  return withContext({ accountId: account.id, tenantId }, async client => {
    const result = await client.query(
      `SELECT id,tenant_id,profile_type,profile_id,status FROM matrix_verification_cases
       WHERE id=$1 AND tenant_id=$2 FOR UPDATE`, [caseId, tenantId]
    );
    if (!result.rowCount) throw httpError(404, 'Verification case was not found.');
    const current = result.rows[0];
    if (!canTransition(current.status, 'withdraw')) throw httpError(409, 'This verification case can no longer be withdrawn.');
    await client.query(
      `UPDATE matrix_verification_cases SET status='withdrawn',updated_at=NOW() WHERE id=$1 AND tenant_id=$2`, [caseId, tenantId]
    );
    const table = current.profile_type === 'business' ? 'matrix_business_profiles' : 'matrix_provider_profiles';
    await client.query(
      `UPDATE ${table} SET verification_status='unverified',updated_at=NOW()
       WHERE id=$1 AND tenant_id=$2 AND verification_status='pending'`, [current.profile_id, tenantId]
    );
    await appendEvent(client, {
      caseId, tenantId, actorAccountId: account.id, actorType: 'applicant',
      eventType: 'withdrawn', fromStatus: current.status, toStatus: 'withdrawn'
    });
    return { id: caseId, status: 'withdrawn' };
  });
}

async function requireReviewer(client, accountId) {
  const result = await client.query(
    `SELECT role_code FROM matrix_platform_admins
     WHERE account_id=$1 AND status='active' AND role_code IN ('verification_reviewer','platform_admin') LIMIT 1`, [accountId]
  );
  if (!result.rowCount) throw httpError(403, 'Platform verification reviewer access is required.');
  return result.rows[0].role_code;
}

function normalizeDecision(payload = {}) {
  const action = String(payload.action || '').trim().toLowerCase();
  if (!['start_review', 'request_information', 'approve', 'reject'].includes(action)) {
    throw httpError(400, 'Decision action must be start_review, request_information, approve or reject.');
  }
  const applicantMessage = cleanText(payload.applicantMessage, 1000, ['request_information','reject'].includes(action), 'Applicant message');
  const internalNote = cleanText(payload.internalNote, 1500, action === 'approve', 'Internal review note');
  let evidenceReviewMethod = null;
  if (action === 'approve') {
    if (payload.evidenceReviewed !== true) throw httpError(400, 'Approval requires an explicit evidenceReviewed=true attestation.');
    evidenceReviewMethod = String(payload.evidenceReviewMethod || '').trim();
    if (!REVIEW_METHODS.includes(evidenceReviewMethod)) throw httpError(400, 'Evidence review method must be official_registry or secure_document_review.');
  }
  return { action, applicantMessage, internalNote, evidenceReviewMethod };
}

async function listAdminCases(account, filters = {}) {
  const requested = String(filters.status || '').trim();
  if (requested && !CASE_STATUSES.includes(requested)) throw httpError(400, 'Unknown verification case status.');
  const limitRaw = Number(filters.limit || 50);
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.floor(limitRaw), 1), 100) : 50;
  return withContext({ accountId: account.id }, async client => {
    await requireReviewer(client, account.id);
    const result = await client.query(
      `SELECT id,tenant_id,profile_type,submitted_by,status,jurisdiction_code,entity_type,legal_name,
        registry_authority,website_url,applicant_message,declaration_version,reviewed_by,
        review_evidence_method,reviewer_internal_note,submitted_at,reviewed_at,created_at,updated_at
       FROM matrix_verification_cases
       WHERE ($1::text IS NULL OR status=$1)
       ORDER BY submitted_at ASC NULLS LAST,created_at ASC LIMIT $2`, [requested || null, limit]
    );
    return result.rows.map(adminCase);
  });
}

async function reviewCase(account, caseId, payload) {
  const decision = normalizeDecision(payload);
  return withContext({ accountId: account.id }, async client => {
    await requireReviewer(client, account.id);
    const result = await client.query('SELECT * FROM matrix_verification_cases WHERE id=$1 FOR UPDATE', [caseId]);
    if (!result.rowCount) throw httpError(404, 'Verification case was not found.');
    const current = result.rows[0];
    if (!canTransition(current.status, decision.action)) throw httpError(409, `Action ${decision.action} is not allowed from status ${current.status}.`);
    const nextStatus = ({ start_review: 'in_review', request_information: 'needs_information', approve: 'approved', reject: 'rejected' })[decision.action];
    const updated = await client.query(
      `UPDATE matrix_verification_cases SET status=$1,reviewed_by=$2,reviewed_at=CASE WHEN $1 IN ('approved','rejected') THEN NOW() ELSE reviewed_at END,
        applicant_message=$3,review_evidence_method=$4,reviewer_internal_note=$5,updated_at=NOW()
       WHERE id=$6 RETURNING id,tenant_id,profile_type,submitted_by,status,jurisdiction_code,entity_type,legal_name,
         registry_authority,website_url,applicant_message,declaration_version,reviewed_by,
         review_evidence_method,reviewer_internal_note,submitted_at,reviewed_at,created_at,updated_at`,
      [nextStatus, account.id, decision.applicantMessage, decision.evidenceReviewMethod,
       decision.internalNote, caseId]
    );
    const table = current.profile_type === 'business' ? 'matrix_business_profiles' : 'matrix_provider_profiles';
    // Switch tenant context only after reviewer authentication and target-case lookup under admin RLS.
    await client.query("SELECT set_config('matrix.tenant_id', $1, true)", [current.tenant_id]);
    await client.query(`UPDATE ${table} SET verification_status=$1,updated_at=NOW() WHERE id=$2 AND tenant_id=$3`,
      [profileStatusForCase(nextStatus), current.profile_id, current.tenant_id]);
    await appendEvent(client, {
      caseId, tenantId: current.tenant_id, actorAccountId: account.id, actorType: 'platform_reviewer',
      eventType: decision.action, fromStatus: current.status, toStatus: nextStatus,
      applicantMessage: decision.applicantMessage, internalNote: decision.internalNote
    });
    return adminCase(updated.rows[0]);
  });
}

async function getCaseEvents(account, caseId, tenantId) {
  if (!tenantId) throw httpError(400, 'Workspace tenant ID is required.');
  await assertWorkspacePermission(account.id, tenantId, 'verification:view');
  return withContext({ accountId: account.id, tenantId }, async client => {
    const exists = await client.query('SELECT 1 FROM matrix_verification_cases WHERE id=$1 AND tenant_id=$2', [caseId, tenantId]);
    if (!exists.rowCount) throw httpError(404, 'Verification case was not found.');
    const events = await client.query(
      `SELECT event_type,from_status,to_status,applicant_message,created_at
       FROM matrix_verification_events WHERE case_id=$1 AND tenant_id=$2 ORDER BY created_at ASC`, [caseId, tenantId]
    );
    return events.rows.map(row => ({
      eventType: row.event_type, fromStatus: row.from_status, toStatus: row.to_status,
      message: row.applicant_message, createdAt: row.created_at
    }));
  });
}

module.exports = {
  DECLARATION_VERSION, CASE_STATUSES, ACTIVE_STATUSES, ENTITY_TYPES, REVIEW_METHODS,
  normalizeSubmission, normalizeDecision, canTransition, profileStatusForCase, publicPolicy,
  submitCase, getCases, getCaseEvents, resubmitCase, withdrawCase,
  listAdminCases, reviewCase
};
