-- Additive global ecosystem schema for One World Matrix.
-- Does not alter or delete existing OWM tables or records.

CREATE TABLE IF NOT EXISTS matrix_global_sources (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK (source_type IN ('official_api','public_api','data_standard','partner_feed','licensed_provider','manual_verified')),
  base_url TEXT NOT NULL,
  license_name TEXT,
  license_url TEXT,
  access_state TEXT NOT NULL DEFAULT 'catalog_only' CHECK (access_state IN ('catalog_only','reference_only','standard_only','access_review_required','credentials_required','partner_contract_required','connected','paused')),
  attribution_required BOOLEAN NOT NULL DEFAULT FALSE,
  redistribution_allowed BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (base_url LIKE 'https://%')
);

CREATE TABLE IF NOT EXISTS matrix_service_provenance (
  id UUID PRIMARY KEY,
  service_id UUID NOT NULL REFERENCES matrix_services(id) ON DELETE CASCADE,
  source_id TEXT NOT NULL REFERENCES matrix_global_sources(id),
  external_record_id TEXT,
  source_url TEXT NOT NULL,
  collected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  source_updated_at TIMESTAMPTZ,
  valid_until TIMESTAMPTZ,
  verification_state TEXT NOT NULL DEFAULT 'source_linked' CHECK (verification_state IN ('source_linked','verified','expired','revoked')),
  confidence NUMERIC(4,3) CHECK (confidence IS NULL OR (confidence >= 0 AND confidence <= 1)),
  license_name TEXT,
  license_url TEXT,
  created_by UUID REFERENCES matrix_accounts(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(source_id, external_record_id),
  CHECK (source_url LIKE 'https://%')
);
CREATE INDEX IF NOT EXISTS matrix_service_provenance_service_idx ON matrix_service_provenance(service_id, collected_at DESC);

ALTER TABLE matrix_service_provenance ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_service_provenance FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_service_provenance_read ON matrix_service_provenance;
CREATE POLICY matrix_service_provenance_read ON matrix_service_provenance FOR SELECT
USING (
  EXISTS (SELECT 1 FROM matrix_listings l WHERE l.service_id=matrix_service_provenance.service_id AND l.status='published')
  OR EXISTS (SELECT 1 FROM matrix_services s WHERE s.id=matrix_service_provenance.service_id AND s.tenant_id=matrix_current_tenant()
    AND EXISTS (SELECT 1 FROM matrix_memberships m WHERE m.tenant_id=s.tenant_id AND m.account_id=matrix_current_account() AND m.status='active'))
);
DROP POLICY IF EXISTS matrix_service_provenance_insert ON matrix_service_provenance;
CREATE POLICY matrix_service_provenance_insert ON matrix_service_provenance FOR INSERT
WITH CHECK (
  EXISTS (SELECT 1 FROM matrix_services s WHERE s.id=matrix_service_provenance.service_id AND s.tenant_id=matrix_current_tenant())
  AND created_by=matrix_current_account()
  AND EXISTS (SELECT 1 FROM matrix_memberships m JOIN matrix_role_permissions rp ON rp.role_code=m.role_code
    WHERE m.tenant_id=matrix_current_tenant() AND m.account_id=matrix_current_account() AND m.status='active'
      AND rp.permission_code='service:manage')
);

CREATE TABLE IF NOT EXISTS matrix_country_readiness (
  country_code CHAR(2) NOT NULL,
  taxonomy_id TEXT NOT NULL,
  readiness_state TEXT NOT NULL DEFAULT 'not_assessed' CHECK (readiness_state IN ('not_assessed','catalog_only','source_available','provider_available','operational','restricted','unavailable')),
  legal_review_state TEXT NOT NULL DEFAULT 'not_assessed' CHECK (legal_review_state IN ('not_assessed','pending','approved','restricted')),
  data_sources JSONB NOT NULL DEFAULT '[]'::jsonb,
  languages JSONB NOT NULL DEFAULT '[]'::jsonb,
  payment_methods JSONB NOT NULL DEFAULT '[]'::jsonb,
  shipping_methods JSONB NOT NULL DEFAULT '[]'::jsonb,
  provider_count INTEGER NOT NULL DEFAULT 0 CHECK (provider_count >= 0),
  verified_provider_count INTEGER NOT NULL DEFAULT 0 CHECK (verified_provider_count >= 0 AND verified_provider_count <= provider_count),
  readiness_notes TEXT NOT NULL DEFAULT '',
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  reviewed_by UUID REFERENCES matrix_accounts(id),
  reviewed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY(country_code, taxonomy_id)
);
CREATE INDEX IF NOT EXISTS matrix_country_readiness_public_idx ON matrix_country_readiness(country_code, readiness_state) WHERE is_public = TRUE;

CREATE TABLE IF NOT EXISTS matrix_service_requests (
  id UUID PRIMARY KEY,
  request_reference TEXT NOT NULL UNIQUE,
  customer_account_id UUID NOT NULL REFERENCES matrix_accounts(id),
  client_request_id UUID NOT NULL,
  taxonomy_id TEXT NOT NULL,
  service_id UUID REFERENCES matrix_services(id),
  seller_tenant_id UUID REFERENCES matrix_tenants(id),
  country_code CHAR(2),
  city TEXT,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  requested_start_at TIMESTAMPTZ,
  budget_min_minor BIGINT,
  budget_max_minor BIGINT,
  currency CHAR(3),
  urgency TEXT NOT NULL DEFAULT 'normal' CHECK (urgency IN ('low','normal','high','urgent')),
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','quoting','accepted','in_progress','completed','cancelled','disputed','closed')),
  privacy_level TEXT NOT NULL DEFAULT 'private' CHECK (privacy_level IN ('private','provider_opportunity')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(customer_account_id, client_request_id),
  CHECK (budget_min_minor IS NULL OR budget_min_minor >= 0),
  CHECK (budget_max_minor IS NULL OR budget_max_minor >= 0),
  CHECK (budget_min_minor IS NULL OR budget_max_minor IS NULL OR budget_max_minor >= budget_min_minor),
  CHECK (currency IS NULL OR currency ~ '^[A-Z]{3}$'),
  CHECK (country_code IS NULL OR country_code ~ '^[A-Z]{2}$')
);
CREATE INDEX IF NOT EXISTS matrix_service_requests_customer_idx ON matrix_service_requests(customer_account_id, created_at DESC);
CREATE INDEX IF NOT EXISTS matrix_service_requests_opportunity_idx ON matrix_service_requests(taxonomy_id, country_code, status, created_at DESC) WHERE status IN ('submitted','quoting') AND privacy_level='provider_opportunity';
CREATE INDEX IF NOT EXISTS matrix_service_requests_seller_idx ON matrix_service_requests(seller_tenant_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS matrix_request_events (
  id UUID PRIMARY KEY,
  request_id UUID NOT NULL REFERENCES matrix_service_requests(id) ON DELETE CASCADE,
  actor_account_id UUID REFERENCES matrix_accounts(id),
  actor_tenant_id UUID REFERENCES matrix_tenants(id),
  event_type TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_request_events_request_idx ON matrix_request_events(request_id, created_at);

CREATE TABLE IF NOT EXISTS matrix_request_quotes (
  id UUID PRIMARY KEY,
  request_id UUID NOT NULL REFERENCES matrix_service_requests(id) ON DELETE CASCADE,
  seller_tenant_id UUID NOT NULL REFERENCES matrix_tenants(id),
  offer_id UUID REFERENCES matrix_offers(id),
  quote_type TEXT NOT NULL DEFAULT 'fixed' CHECK (quote_type IN ('fixed','estimate','consultation')),
  amount_minor BIGINT,
  currency CHAR(3),
  message TEXT NOT NULL DEFAULT '',
  valid_until TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent','accepted','rejected','withdrawn','expired')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (amount_minor IS NULL OR amount_minor >= 0),
  CHECK (currency IS NULL OR currency ~ '^[A-Z]{3}$'),
  CHECK ((quote_type='consultation' AND amount_minor IS NULL) OR (quote_type IN ('fixed','estimate') AND amount_minor IS NOT NULL AND currency IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS matrix_request_quotes_request_idx ON matrix_request_quotes(request_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS matrix_request_quotes_one_per_provider ON matrix_request_quotes(request_id, seller_tenant_id);
CREATE INDEX IF NOT EXISTS matrix_request_quotes_seller_idx ON matrix_request_quotes(seller_tenant_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS matrix_global_orders (
  id UUID PRIMARY KEY,
  order_reference TEXT NOT NULL UNIQUE,
  request_id UUID NOT NULL UNIQUE REFERENCES matrix_service_requests(id),
  quote_id UUID NOT NULL UNIQUE REFERENCES matrix_request_quotes(id),
  customer_account_id UUID NOT NULL REFERENCES matrix_accounts(id),
  seller_tenant_id UUID NOT NULL REFERENCES matrix_tenants(id),
  total_minor BIGINT,
  currency CHAR(3),
  status TEXT NOT NULL DEFAULT 'awaiting_payment' CHECK (status IN ('awaiting_payment','confirmed','in_progress','completed','cancelled','disputed','refunded')),
  payment_status TEXT NOT NULL DEFAULT 'not_paid' CHECK (payment_status IN ('not_required','not_paid','pending','paid','failed','refunded')),
  payment_provider TEXT,
  payment_reference TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (total_minor IS NULL OR total_minor >= 0),
  CHECK (currency IS NULL OR currency ~ '^[A-Z]{3}$')
);
CREATE INDEX IF NOT EXISTS matrix_global_orders_customer_idx ON matrix_global_orders(customer_account_id, created_at DESC);
CREATE INDEX IF NOT EXISTS matrix_global_orders_seller_idx ON matrix_global_orders(seller_tenant_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS matrix_global_order_events (
  id UUID PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES matrix_global_orders(id) ON DELETE CASCADE,
  actor_account_id UUID REFERENCES matrix_accounts(id),
  actor_tenant_id UUID REFERENCES matrix_tenants(id),
  event_type TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_global_order_events_order_idx ON matrix_global_order_events(order_id, created_at);

CREATE TABLE IF NOT EXISTS matrix_request_messages (
  id UUID PRIMARY KEY,
  request_id UUID NOT NULL REFERENCES matrix_service_requests(id) ON DELETE CASCADE,
  sender_account_id UUID NOT NULL REFERENCES matrix_accounts(id),
  sender_tenant_id UUID REFERENCES matrix_tenants(id),
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (length(body) BETWEEN 1 AND 5000)
);
CREATE INDEX IF NOT EXISTS matrix_request_messages_request_idx ON matrix_request_messages(request_id, created_at);

CREATE TABLE IF NOT EXISTS matrix_verification_records (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES matrix_tenants(id) ON DELETE CASCADE,
  submitted_by UUID NOT NULL REFERENCES matrix_accounts(id),
  verification_type TEXT NOT NULL CHECK (verification_type IN ('person_identity','business_registration','professional_license','service_credential','address')),
  evidence_reference TEXT,
  issuing_country CHAR(2),
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','under_review','verified','rejected','expired')),
  reviewer_account_id UUID REFERENCES matrix_accounts(id),
  reviewer_note TEXT NOT NULL DEFAULT '',
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_verification_records_tenant_idx ON matrix_verification_records(tenant_id, status, created_at DESC);
ALTER TABLE matrix_verification_records DROP CONSTRAINT IF EXISTS matrix_verification_evidence_vault_ref_check;
ALTER TABLE matrix_verification_records ADD CONSTRAINT matrix_verification_evidence_vault_ref_check
  CHECK (evidence_reference IS NULL OR evidence_reference LIKE 'vault://%');

-- Seed reference directories. These entries describe source capabilities, not live OWM integrations.
INSERT INTO matrix_global_sources(id,name,source_type,base_url,license_name,license_url,access_state,attribution_required,redistribution_allowed,notes) VALUES
 ('frankfurter','Frankfurter reference exchange rates','public_api','https://api.frankfurter.dev/','Frankfurter source policy','https://frankfurter.dev/','reference_only',FALSE,FALSE,'Reference exchange rates only. Not executable FX, banking, remittance or payment pricing.'),
 ('reso-web-api','RESO Web API and Data Dictionary','data_standard','https://www.reso.org/reso-web-api/','RESO EULA','https://www.reso.org/specs/','standard_only',FALSE,FALSE,'RESO defines data standards; it does not provide MLS inventory or access credentials.'),
 ('whed','World Higher Education Database','official_api','https://www.whed.net/','Access terms require review','https://www.whed.net/','access_review_required',TRUE,FALSE,'Institution reference source. Confirm access, API availability and redistribution terms before integration.'),
 ('who','World Health Organization data and publications','official_api','https://www.who.int/data','WHO data terms','https://www.who.int/about/policies/publishing/data-policy','catalog_only',TRUE,FALSE,'Official reference material; clinical services require licensed local providers.'),
 ('unesco-uis','UNESCO Institute for Statistics','official_api','https://uis.unesco.org/','UNESCO UIS terms','https://uis.unesco.org/','catalog_only',TRUE,FALSE,'Official education/statistics source; verify API and redistribution permissions for each dataset.'),
 ('world-bank','World Bank indicators','public_api','https://api.worldbank.org/','World Bank terms','https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets','catalog_only',TRUE,FALSE,'Public indicator data; not a source of commercial service availability.'),
 ('openstreetmap','OpenStreetMap data','official_api','https://www.openstreetmap.org/','ODbL','https://www.openstreetmap.org/copyright','access_review_required',TRUE,FALSE,'Use an approved tile/geocoding provider and observe attribution and usage policies.'),
 ('amadeus-flight-search','Amadeus Flight Offers Search','licensed_provider','https://developers.amadeus.com/','Amadeus API terms','https://developers.amadeus.com/','credentials_required',FALSE,FALSE,'Existing adapter requires private credentials. Search does not issue tickets or process payments.')
ON CONFLICT (id) DO NOTHING;

-- Request authorization: customer, assigned seller, or a tenant member viewing explicit provider opportunities.
ALTER TABLE matrix_service_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_service_requests FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_service_requests_scope ON matrix_service_requests;
CREATE POLICY matrix_service_requests_scope ON matrix_service_requests FOR SELECT
USING (
  customer_account_id = matrix_current_account()
  OR seller_tenant_id = matrix_current_tenant()
  OR (
    seller_tenant_id IS NULL AND status IN ('submitted','quoting') AND privacy_level='provider_opportunity'
    AND EXISTS (
      SELECT 1 FROM matrix_memberships m
      WHERE m.account_id=matrix_current_account() AND m.tenant_id=matrix_current_tenant()
        AND m.status='active' AND m.role_code IN ('owner','admin','provider','publisher')
    )
  )
);
DROP POLICY IF EXISTS matrix_service_requests_insert ON matrix_service_requests;
CREATE POLICY matrix_service_requests_insert ON matrix_service_requests FOR INSERT
WITH CHECK (customer_account_id = matrix_current_account());
DROP POLICY IF EXISTS matrix_service_requests_update ON matrix_service_requests;
CREATE POLICY matrix_service_requests_update ON matrix_service_requests FOR UPDATE
USING (customer_account_id = matrix_current_account() OR seller_tenant_id = matrix_current_tenant())
WITH CHECK (customer_account_id = matrix_current_account() OR seller_tenant_id = matrix_current_tenant());

ALTER TABLE matrix_request_quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_request_quotes FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_request_quotes_scope ON matrix_request_quotes;
CREATE POLICY matrix_request_quotes_scope ON matrix_request_quotes FOR SELECT
USING (
  seller_tenant_id = matrix_current_tenant()
  OR EXISTS (SELECT 1 FROM matrix_service_requests r WHERE r.id=request_id AND r.customer_account_id=matrix_current_account())
);
DROP POLICY IF EXISTS matrix_request_quotes_insert ON matrix_request_quotes;
CREATE POLICY matrix_request_quotes_insert ON matrix_request_quotes FOR INSERT
WITH CHECK (
  seller_tenant_id = matrix_current_tenant()
  AND EXISTS (SELECT 1 FROM matrix_memberships m WHERE m.tenant_id=matrix_current_tenant() AND m.account_id=matrix_current_account() AND m.status='active' AND m.role_code IN ('owner','admin','provider','publisher'))
);
DROP POLICY IF EXISTS matrix_request_quotes_update ON matrix_request_quotes;
CREATE POLICY matrix_request_quotes_update ON matrix_request_quotes FOR UPDATE
USING (
  seller_tenant_id = matrix_current_tenant()
  OR EXISTS (SELECT 1 FROM matrix_service_requests r WHERE r.id=request_id AND r.customer_account_id=matrix_current_account())
)
WITH CHECK (
  seller_tenant_id = matrix_current_tenant()
  OR EXISTS (SELECT 1 FROM matrix_service_requests r WHERE r.id=request_id AND r.customer_account_id=matrix_current_account())
);

ALTER TABLE matrix_global_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_global_orders FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_global_orders_scope ON matrix_global_orders;
CREATE POLICY matrix_global_orders_scope ON matrix_global_orders FOR SELECT
USING (customer_account_id=matrix_current_account() OR seller_tenant_id=matrix_current_tenant());
DROP POLICY IF EXISTS matrix_global_orders_insert ON matrix_global_orders;
CREATE POLICY matrix_global_orders_insert ON matrix_global_orders FOR INSERT
WITH CHECK (
  customer_account_id=matrix_current_account()
  AND EXISTS (SELECT 1 FROM matrix_service_requests r WHERE r.id=request_id AND r.customer_account_id=matrix_current_account() AND r.status IN ('submitted','quoting'))
  AND EXISTS (SELECT 1 FROM matrix_request_quotes q WHERE q.id=quote_id AND q.request_id=matrix_global_orders.request_id AND q.status='sent')
);
DROP POLICY IF EXISTS matrix_global_orders_update ON matrix_global_orders;
CREATE POLICY matrix_global_orders_update ON matrix_global_orders FOR UPDATE
USING (customer_account_id=matrix_current_account() OR seller_tenant_id=matrix_current_tenant())
WITH CHECK (customer_account_id=matrix_current_account() OR seller_tenant_id=matrix_current_tenant());

ALTER TABLE matrix_request_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_request_messages FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_request_messages_scope ON matrix_request_messages;
CREATE POLICY matrix_request_messages_scope ON matrix_request_messages FOR SELECT
USING (
  sender_account_id=matrix_current_account()
  OR EXISTS (
    SELECT 1 FROM matrix_service_requests r
    WHERE r.id=request_id AND (r.customer_account_id=matrix_current_account() OR r.seller_tenant_id=matrix_current_tenant())
  )
);
DROP POLICY IF EXISTS matrix_request_messages_insert ON matrix_request_messages;
CREATE POLICY matrix_request_messages_insert ON matrix_request_messages FOR INSERT
WITH CHECK (
  sender_account_id=matrix_current_account()
  AND EXISTS (
    SELECT 1 FROM matrix_service_requests r
    WHERE r.id=request_id AND (r.customer_account_id=matrix_current_account() OR r.seller_tenant_id=matrix_current_tenant())
      AND r.seller_tenant_id IS NOT NULL
  )
);

INSERT INTO matrix_permissions(code,label) VALUES
 ('request:respond','Respond to global service requests'),
 ('request:manage','Manage workspace service requests'),
 ('order:view','View workspace orders'),
 ('order:manage','Manage workspace orders'),
 ('verification:submit','Submit verification evidence')
ON CONFLICT (code) DO NOTHING;
INSERT INTO matrix_role_permissions(role_code,permission_code) VALUES
 ('owner','request:respond'),('owner','request:manage'),('owner','order:view'),('owner','order:manage'),('owner','verification:submit'),
 ('admin','request:respond'),('admin','request:manage'),('admin','order:view'),('admin','order:manage'),('admin','verification:submit'),
 ('provider','request:respond'),('provider','request:manage'),('provider','order:view'),('provider','order:manage'),('provider','verification:submit'),
 ('publisher','request:respond'),('publisher','request:manage'),('publisher','order:view')
ON CONFLICT DO NOTHING;

-- Verification evidence references are private to the relevant provider/business workspace.
-- evidence_reference must be an opaque vault/document reference, never a raw government ID or document URL.
ALTER TABLE matrix_verification_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_verification_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_verification_records_scope ON matrix_verification_records;
CREATE POLICY matrix_verification_records_scope ON matrix_verification_records FOR SELECT
USING (
  (tenant_id=matrix_current_tenant()
   AND EXISTS (SELECT 1 FROM matrix_memberships m WHERE m.tenant_id=matrix_current_tenant() AND m.account_id=matrix_current_account() AND m.status='active'))
  OR current_setting('matrix.platform_admin', true)='true'
);
DROP POLICY IF EXISTS matrix_verification_records_insert ON matrix_verification_records;
CREATE POLICY matrix_verification_records_insert ON matrix_verification_records FOR INSERT
WITH CHECK (
  tenant_id=matrix_current_tenant()
  AND submitted_by=matrix_current_account()
  AND EXISTS (
    SELECT 1 FROM matrix_memberships m JOIN matrix_tenants t ON t.id=m.tenant_id
    WHERE m.tenant_id=matrix_current_tenant() AND m.account_id=matrix_current_account()
      AND m.status='active' AND t.tenant_type IN ('provider','business')
  )
);
DROP POLICY IF EXISTS matrix_verification_records_admin_update ON matrix_verification_records;
CREATE POLICY matrix_verification_records_admin_update ON matrix_verification_records FOR UPDATE
USING (current_setting('matrix.platform_admin', true)='true')
WITH CHECK (current_setting('matrix.platform_admin', true)='true');

-- Real-estate vertical extension: OWM service/listing remains the public storefront.
CREATE TABLE IF NOT EXISTS matrix_property_records (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES matrix_tenants(id) ON DELETE CASCADE,
  service_id UUID NOT NULL UNIQUE REFERENCES matrix_services(id) ON DELETE CASCADE,
  property_type TEXT NOT NULL CHECK (property_type IN ('residential','commercial','office','land','agricultural','warehouse','industrial','hospitality','mixed_use','other')),
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('sale','long_rent','short_stay','commercial_lease')),
  country_code CHAR(2) NOT NULL,
  city TEXT NOT NULL,
  district TEXT,
  price_minor BIGINT,
  currency CHAR(3),
  rent_period TEXT CHECK (rent_period IS NULL OR rent_period IN ('day','week','month','year')),
  area_value NUMERIC(14,2),
  area_unit TEXT CHECK (area_unit IS NULL OR area_unit IN ('sqm','sqft','acre','hectare')),
  bedrooms SMALLINT CHECK (bedrooms IS NULL OR bedrooms BETWEEN 0 AND 100),
  bathrooms SMALLINT CHECK (bathrooms IS NULL OR bathrooms BETWEEN 0 AND 100),
  furnished BOOLEAN,
  property_features JSONB NOT NULL DEFAULT '{}'::jsonb,
  latitude NUMERIC(10,7),
  longitude NUMERIC(10,7),
  source_id TEXT REFERENCES matrix_global_sources(id),
  source_record_url TEXT,
  source_updated_at TIMESTAMPTZ,
  ownership_claim_state TEXT NOT NULL DEFAULT 'not_asserted' CHECK (ownership_claim_state IN ('not_asserted','supporting_evidence_submitted','reviewed_not_verified','officially_verified')),
  ownership_evidence_reference TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (price_minor IS NULL OR price_minor >= 0),
  CHECK (currency IS NULL OR currency ~ '^[A-Z]{3}$'),
  CHECK (country_code ~ '^[A-Z]{2}$'),
  CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
  CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180),
  CHECK ((source_record_url IS NULL) OR source_record_url LIKE 'https://%'),
  CHECK (ownership_claim_state <> 'officially_verified' OR ownership_evidence_reference IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS matrix_property_records_geo_idx ON matrix_property_records(country_code,city,property_type,transaction_type);
CREATE INDEX IF NOT EXISTS matrix_property_records_source_idx ON matrix_property_records(source_id,source_updated_at DESC);

ALTER TABLE matrix_property_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_property_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_property_records_read ON matrix_property_records;
CREATE POLICY matrix_property_records_read ON matrix_property_records FOR SELECT
USING (
  tenant_id=matrix_current_tenant()
  OR EXISTS (SELECT 1 FROM matrix_listings l WHERE l.service_id=matrix_property_records.service_id AND l.tenant_id=matrix_property_records.tenant_id AND l.status='published')
);
DROP POLICY IF EXISTS matrix_property_records_insert ON matrix_property_records;
CREATE POLICY matrix_property_records_insert ON matrix_property_records FOR INSERT
WITH CHECK (
  tenant_id=matrix_current_tenant()
  AND EXISTS (SELECT 1 FROM matrix_memberships m JOIN matrix_role_permissions rp ON rp.role_code=m.role_code WHERE m.tenant_id=matrix_current_tenant() AND m.account_id=matrix_current_account() AND m.status='active' AND rp.permission_code='service:manage')
);
DROP POLICY IF EXISTS matrix_property_records_update ON matrix_property_records;
CREATE POLICY matrix_property_records_update ON matrix_property_records FOR UPDATE
USING (tenant_id=matrix_current_tenant())
WITH CHECK (
  tenant_id=matrix_current_tenant()
  AND EXISTS (SELECT 1 FROM matrix_memberships m JOIN matrix_role_permissions rp ON rp.role_code=m.role_code WHERE m.tenant_id=matrix_current_tenant() AND m.account_id=matrix_current_account() AND m.status='active' AND rp.permission_code='service:manage')
);

-- Education vertical extension. Institutional confirmation is intentionally separate from a listed source.
CREATE TABLE IF NOT EXISTS matrix_education_programs (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES matrix_tenants(id) ON DELETE CASCADE,
  service_id UUID NOT NULL UNIQUE REFERENCES matrix_services(id) ON DELETE CASCADE,
  institution_name TEXT NOT NULL,
  institution_country CHAR(2) NOT NULL,
  program_name TEXT NOT NULL,
  degree_level TEXT NOT NULL CHECK (degree_level IN ('certificate','diploma','associate','bachelor','master','doctorate','short_course','vocational','other')),
  subject_area TEXT,
  delivery_mode TEXT NOT NULL CHECK (delivery_mode IN ('on_campus','online','hybrid','distance','work_based')),
  language_code TEXT,
  duration_months INTEGER CHECK (duration_months IS NULL OR duration_months BETWEEN 1 AND 240),
  tuition_minor BIGINT,
  currency CHAR(3),
  fee_period TEXT CHECK (fee_period IS NULL OR fee_period IN ('total','year','semester','month','course')),
  intake_label TEXT,
  application_deadline DATE,
  official_program_url TEXT,
  source_id TEXT REFERENCES matrix_global_sources(id),
  source_record_url TEXT,
  source_updated_at TIMESTAMPTZ,
  institution_confirmation_state TEXT NOT NULL DEFAULT 'not_confirmed' CHECK (institution_confirmation_state IN ('not_confirmed','source_listed','institution_confirmed','expired','revoked')),
  qualification_recognition_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (tuition_minor IS NULL OR tuition_minor >= 0),
  CHECK (currency IS NULL OR currency ~ '^[A-Z]{3}$'),
  CHECK (institution_country ~ '^[A-Z]{2}$'),
  CHECK (official_program_url IS NULL OR official_program_url LIKE 'https://%'),
  CHECK (source_record_url IS NULL OR source_record_url LIKE 'https://%')
);
CREATE INDEX IF NOT EXISTS matrix_education_programs_search_idx ON matrix_education_programs(institution_country,degree_level,delivery_mode);
CREATE INDEX IF NOT EXISTS matrix_education_programs_source_idx ON matrix_education_programs(source_id,source_updated_at DESC);

ALTER TABLE matrix_education_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_education_programs FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_education_programs_read ON matrix_education_programs;
CREATE POLICY matrix_education_programs_read ON matrix_education_programs FOR SELECT
USING (
  tenant_id=matrix_current_tenant()
  OR EXISTS (SELECT 1 FROM matrix_listings l WHERE l.service_id=matrix_education_programs.service_id AND l.tenant_id=matrix_education_programs.tenant_id AND l.status='published')
);
DROP POLICY IF EXISTS matrix_education_programs_insert ON matrix_education_programs;
CREATE POLICY matrix_education_programs_insert ON matrix_education_programs FOR INSERT
WITH CHECK (
  tenant_id=matrix_current_tenant()
  AND EXISTS (SELECT 1 FROM matrix_memberships m JOIN matrix_role_permissions rp ON rp.role_code=m.role_code WHERE m.tenant_id=matrix_current_tenant() AND m.account_id=matrix_current_account() AND m.status='active' AND rp.permission_code='service:manage')
);
DROP POLICY IF EXISTS matrix_education_programs_update ON matrix_education_programs;
CREATE POLICY matrix_education_programs_update ON matrix_education_programs FOR UPDATE
USING (tenant_id=matrix_current_tenant())
WITH CHECK (
  tenant_id=matrix_current_tenant()
  AND EXISTS (SELECT 1 FROM matrix_memberships m JOIN matrix_role_permissions rp ON rp.role_code=m.role_code WHERE m.tenant_id=matrix_current_tenant() AND m.account_id=matrix_current_account() AND m.status='active' AND rp.permission_code='service:manage')
);

CREATE TABLE IF NOT EXISTS matrix_global_admin_events (
  id UUID PRIMARY KEY,
  admin_account_id UUID NOT NULL REFERENCES matrix_accounts(id),
  event_type TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_global_admin_events_target_idx ON matrix_global_admin_events(target_type,target_id,created_at DESC);
