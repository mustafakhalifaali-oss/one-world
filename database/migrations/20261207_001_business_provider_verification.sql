-- Additive business/provider verification workflow foundation.
-- Does not collect raw government IDs, passports, financial information or document URLs.
-- Automated identity checks, file uploads, payments and jurisdiction-specific legal determinations are not enabled.

CREATE TABLE IF NOT EXISTS matrix_platform_admins (
  account_id UUID PRIMARY KEY REFERENCES matrix_accounts(id) ON DELETE CASCADE,
  role_code TEXT NOT NULL CHECK (role_code IN ('verification_reviewer','platform_admin')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),
  created_by_account_id UUID REFERENCES matrix_accounts(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_platform_admins_status_role_idx
  ON matrix_platform_admins(status, role_code);

CREATE TABLE IF NOT EXISTS matrix_verification_cases (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES matrix_tenants(id) ON DELETE CASCADE,
  profile_type TEXT NOT NULL CHECK (profile_type IN ('business','provider')),
  profile_id UUID NOT NULL,
  submitted_by UUID NOT NULL REFERENCES matrix_accounts(id),
  status TEXT NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('submitted','in_review','needs_information','approved','rejected','withdrawn')),
  jurisdiction_code CHAR(2) NOT NULL CHECK (jurisdiction_code ~ '^[A-Z]{2}$'),
  entity_type TEXT NOT NULL CHECK (entity_type IN (
    'company','partnership','sole_proprietor','nonprofit','public_body',
    'individual_provider','licensed_professional','service_company','other'
  )),
  legal_name TEXT NOT NULL CHECK (char_length(legal_name) BETWEEN 2 AND 180),
  registry_authority TEXT CHECK (registry_authority IS NULL OR char_length(registry_authority) <= 140),
  website_url TEXT CHECK (website_url IS NULL OR char_length(website_url) <= 300),
  applicant_message TEXT CHECK (applicant_message IS NULL OR char_length(applicant_message) <= 1000),
  declaration_version TEXT NOT NULL,
  declaration_accepted_at TIMESTAMPTZ NOT NULL,
  review_evidence_method TEXT CHECK (review_evidence_method IS NULL OR review_evidence_method IN ('official_registry','secure_document_review')),
  reviewer_internal_note TEXT CHECK (reviewer_internal_note IS NULL OR char_length(reviewer_internal_note) <= 1500),
  reviewed_by UUID REFERENCES matrix_accounts(id),
  submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(id, tenant_id)
);
CREATE INDEX IF NOT EXISTS matrix_verification_cases_tenant_created_idx
  ON matrix_verification_cases(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS matrix_verification_cases_review_queue_idx
  ON matrix_verification_cases(status, submitted_at ASC)
  WHERE status IN ('submitted','in_review','needs_information');
CREATE UNIQUE INDEX IF NOT EXISTS matrix_verification_cases_one_active_profile_idx
  ON matrix_verification_cases(tenant_id, profile_type)
  WHERE status IN ('submitted','in_review','needs_information');

CREATE TABLE IF NOT EXISTS matrix_verification_events (
  id UUID PRIMARY KEY,
  case_id UUID NOT NULL,
  tenant_id UUID NOT NULL REFERENCES matrix_tenants(id) ON DELETE CASCADE,
  actor_account_id UUID REFERENCES matrix_accounts(id),
  actor_type TEXT NOT NULL CHECK (actor_type IN ('applicant','platform_reviewer','system')),
  event_type TEXT NOT NULL CHECK (event_type IN (
    'submitted','resubmitted','withdrawn','start_review','request_information','approve','reject'
  )),
  from_status TEXT,
  to_status TEXT,
  applicant_message TEXT CHECK (applicant_message IS NULL OR char_length(applicant_message) <= 1000),
  internal_note TEXT CHECK (internal_note IS NULL OR char_length(internal_note) <= 1500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (case_id, tenant_id) REFERENCES matrix_verification_cases(id, tenant_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS matrix_verification_events_case_idx
  ON matrix_verification_events(case_id, created_at ASC);

-- Tenant data remains private; only explicitly provisioned platform reviewers can see cross-tenant cases.
ALTER TABLE matrix_verification_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_verification_cases FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_verification_cases_scope ON matrix_verification_cases;
CREATE POLICY matrix_verification_cases_scope ON matrix_verification_cases
  USING (
    tenant_id = matrix_current_tenant()
    OR EXISTS (
      SELECT 1 FROM matrix_platform_admins pa
      WHERE pa.account_id = matrix_current_account()
        AND pa.status = 'active'
        AND pa.role_code IN ('verification_reviewer','platform_admin')
    )
  )
  WITH CHECK (
    tenant_id = matrix_current_tenant()
    OR EXISTS (
      SELECT 1 FROM matrix_platform_admins pa
      WHERE pa.account_id = matrix_current_account()
        AND pa.status = 'active'
        AND pa.role_code IN ('verification_reviewer','platform_admin')
    )
  );

ALTER TABLE matrix_verification_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_verification_events FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_verification_events_scope ON matrix_verification_events;
CREATE POLICY matrix_verification_events_scope ON matrix_verification_events
  USING (
    tenant_id = matrix_current_tenant()
    OR EXISTS (
      SELECT 1 FROM matrix_platform_admins pa
      WHERE pa.account_id = matrix_current_account()
        AND pa.status = 'active'
        AND pa.role_code IN ('verification_reviewer','platform_admin')
    )
  )
  WITH CHECK (
    tenant_id = matrix_current_tenant()
    OR EXISTS (
      SELECT 1 FROM matrix_platform_admins pa
      WHERE pa.account_id = matrix_current_account()
        AND pa.status = 'active'
        AND pa.role_code IN ('verification_reviewer','platform_admin')
    )
  );

INSERT INTO matrix_permissions(code,label) VALUES
  ('verification:view','View business and provider verification cases'),
  ('verification:submit','Submit and manage business and provider verification cases')
ON CONFLICT (code) DO NOTHING;

INSERT INTO matrix_role_permissions(role_code,permission_code)
VALUES
  ('owner','verification:view'),('owner','verification:submit'),
  ('admin','verification:view'),('admin','verification:submit'),
  ('provider','verification:view'),('provider','verification:submit')
ON CONFLICT DO NOTHING;

-- Deliberately do not create a default platform administrator.
-- Provision reviewer accounts only through a trusted database administrator.
