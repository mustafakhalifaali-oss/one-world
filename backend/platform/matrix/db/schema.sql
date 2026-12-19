-- Additive schema for the new One World Matrix identity, tenant and marketplace system.
-- Existing OWM tables are intentionally not altered or dropped.

CREATE TABLE IF NOT EXISTS matrix_accounts (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  country_code CHAR(2),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','locked','closed')),
  email_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS matrix_accounts_email_lower_uq ON matrix_accounts (LOWER(email));

CREATE TABLE IF NOT EXISTS matrix_credentials (
  account_id UUID PRIMARY KEY REFERENCES matrix_accounts(id) ON DELETE CASCADE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_algorithm TEXT NOT NULL DEFAULT 'scrypt',
  password_parameters JSONB NOT NULL DEFAULT '{"N":65536,"r":8,"p":2,"keyLength":64}'::jsonb,
  password_changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  failed_attempts INTEGER NOT NULL DEFAULT 0 CHECK (failed_attempts >= 0),
  locked_until TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS matrix_sessions (
  id UUID PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES matrix_accounts(id) ON DELETE CASCADE,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  last_seen_at TIMESTAMPTZ,
  user_agent TEXT,
  ip_digest CHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_sessions_account_idx ON matrix_sessions(account_id, expires_at DESC);

CREATE TABLE IF NOT EXISTS matrix_tenants (
  id UUID PRIMARY KEY,
  tenant_type TEXT NOT NULL CHECK (tenant_type IN ('personal','provider','business')),
  display_name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','closed')),
  created_by UUID NOT NULL REFERENCES matrix_accounts(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_tenants_creator_idx ON matrix_tenants(created_by);

CREATE TABLE IF NOT EXISTS matrix_roles (
  code TEXT PRIMARY KEY,
  label TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS matrix_permissions (
  code TEXT PRIMARY KEY,
  label TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS matrix_role_permissions (
  role_code TEXT NOT NULL REFERENCES matrix_roles(code) ON DELETE CASCADE,
  permission_code TEXT NOT NULL REFERENCES matrix_permissions(code) ON DELETE CASCADE,
  PRIMARY KEY(role_code, permission_code)
);

CREATE TABLE IF NOT EXISTS matrix_memberships (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES matrix_tenants(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES matrix_accounts(id) ON DELETE CASCADE,
  role_code TEXT NOT NULL REFERENCES matrix_roles(code),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','invited','suspended','removed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(tenant_id, account_id)
);
CREATE INDEX IF NOT EXISTS matrix_memberships_account_idx ON matrix_memberships(account_id, status);
CREATE INDEX IF NOT EXISTS matrix_memberships_tenant_idx ON matrix_memberships(tenant_id, status);

CREATE TABLE IF NOT EXISTS matrix_provider_profiles (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL UNIQUE REFERENCES matrix_tenants(id) ON DELETE CASCADE,
  owner_account_id UUID NOT NULL REFERENCES matrix_accounts(id),
  display_name TEXT NOT NULL,
  public_slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  country_code CHAR(2),
  city TEXT,
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified','pending','verified','rejected')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS matrix_business_profiles (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL UNIQUE REFERENCES matrix_tenants(id) ON DELETE CASCADE,
  owner_account_id UUID NOT NULL REFERENCES matrix_accounts(id),
  business_name TEXT NOT NULL,
  legal_name TEXT,
  public_slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  website_url TEXT,
  country_code CHAR(2),
  city TEXT,
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified','pending','verified','rejected')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS matrix_categories (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS matrix_services (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES matrix_tenants(id),
  category_id TEXT NOT NULL REFERENCES matrix_categories(id),
  created_by UUID NOT NULL REFERENCES matrix_accounts(id),
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  service_type TEXT NOT NULL DEFAULT 'service' CHECK (service_type IN ('service','product','opportunity','event')),
  country_code CHAR(2),
  city TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','paused','archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(tenant_id, slug),
  UNIQUE(id, tenant_id)
);
CREATE INDEX IF NOT EXISTS matrix_services_category_status_idx ON matrix_services(category_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS matrix_services_tenant_idx ON matrix_services(tenant_id, status);

CREATE TABLE IF NOT EXISTS matrix_offers (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES matrix_tenants(id),
  service_id UUID NOT NULL,
  created_by UUID NOT NULL REFERENCES matrix_accounts(id),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price_type TEXT NOT NULL DEFAULT 'quote' CHECK (price_type IN ('fixed','from','quote','free')),
  amount_minor BIGINT,
  currency CHAR(3),
  duration_minutes INTEGER CHECK (duration_minutes IS NULL OR duration_minutes > 0),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','active','paused','archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(id, tenant_id),
  FOREIGN KEY (service_id, tenant_id) REFERENCES matrix_services(id, tenant_id) ON DELETE CASCADE,
  CHECK ((price_type IN ('fixed','from') AND amount_minor IS NOT NULL AND amount_minor >= 0 AND currency IS NOT NULL)
      OR (price_type IN ('quote','free') AND amount_minor IS NULL))
);
CREATE INDEX IF NOT EXISTS matrix_offers_service_idx ON matrix_offers(service_id, status);
CREATE INDEX IF NOT EXISTS matrix_offers_tenant_idx ON matrix_offers(tenant_id, status);

CREATE TABLE IF NOT EXISTS matrix_listings (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES matrix_tenants(id),
  service_id UUID NOT NULL,
  offer_id UUID NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','paused','archived')),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(id, tenant_id),
  FOREIGN KEY (service_id, tenant_id) REFERENCES matrix_services(id, tenant_id) ON DELETE CASCADE,
  FOREIGN KEY (offer_id, tenant_id) REFERENCES matrix_offers(id, tenant_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS matrix_listings_public_idx ON matrix_listings(status, published_at DESC);

CREATE TABLE IF NOT EXISTS matrix_availability (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES matrix_tenants(id),
  listing_id UUID NOT NULL,
  timezone TEXT NOT NULL,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 1 CHECK (capacity > 0),
  booked_count INTEGER NOT NULL DEFAULT 0 CHECK (booked_count >= 0 AND booked_count <= capacity),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(id, tenant_id),
  FOREIGN KEY (listing_id, tenant_id) REFERENCES matrix_listings(id, tenant_id) ON DELETE CASCADE,
  CHECK (ends_at > starts_at)
);
CREATE INDEX IF NOT EXISTS matrix_availability_listing_idx ON matrix_availability(listing_id, starts_at) WHERE status='open';

CREATE TABLE IF NOT EXISTS matrix_bookings (
  id UUID PRIMARY KEY,
  booking_reference TEXT NOT NULL UNIQUE,
  listing_id UUID NOT NULL,
  offer_id UUID NOT NULL,
  seller_tenant_id UUID NOT NULL REFERENCES matrix_tenants(id),
  customer_account_id UUID NOT NULL REFERENCES matrix_accounts(id),
  availability_id UUID,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','confirmed','declined','cancelled','completed')),
  payment_status TEXT NOT NULL DEFAULT 'not_requested' CHECK (payment_status IN ('not_requested','pending','paid','refunded','failed')),
  total_minor BIGINT,
  currency CHAR(3),
  customer_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((starts_at IS NULL AND ends_at IS NULL) OR (starts_at IS NOT NULL AND ends_at > starts_at)),
  CHECK (total_minor IS NULL OR total_minor >= 0),
  FOREIGN KEY (listing_id, seller_tenant_id) REFERENCES matrix_listings(id, tenant_id),
  FOREIGN KEY (offer_id, seller_tenant_id) REFERENCES matrix_offers(id, tenant_id),
  FOREIGN KEY (availability_id, seller_tenant_id) REFERENCES matrix_availability(id, tenant_id)
);
CREATE INDEX IF NOT EXISTS matrix_bookings_customer_idx ON matrix_bookings(customer_account_id, created_at DESC);
CREATE INDEX IF NOT EXISTS matrix_bookings_seller_idx ON matrix_bookings(seller_tenant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS matrix_audit_events (
  id UUID PRIMARY KEY,
  tenant_id UUID,
  account_id UUID,
  event_type TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_audit_events_tenant_idx ON matrix_audit_events(tenant_id, created_at DESC);

-- Context helpers: application transactions set these values with SET LOCAL semantics.
CREATE OR REPLACE FUNCTION matrix_current_account() RETURNS UUID
LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('matrix.account_id', true), '')::uuid $$;
CREATE OR REPLACE FUNCTION matrix_current_tenant() RETURNS UUID
LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('matrix.tenant_id', true), '')::uuid $$;

-- Tenant-owned rows are protected by RLS as a second guard behind scoped repository queries.
ALTER TABLE matrix_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_memberships FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_memberships_scope ON matrix_memberships;
CREATE POLICY matrix_memberships_scope ON matrix_memberships
  USING (account_id = matrix_current_account() OR tenant_id = matrix_current_tenant())
  WITH CHECK (account_id = matrix_current_account() OR tenant_id = matrix_current_tenant());

ALTER TABLE matrix_provider_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_provider_profiles FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_provider_profiles_read ON matrix_provider_profiles;
DROP POLICY IF EXISTS matrix_provider_profiles_write ON matrix_provider_profiles;
CREATE POLICY matrix_provider_profiles_read ON matrix_provider_profiles FOR SELECT
  USING (status = 'active' OR tenant_id = matrix_current_tenant());
CREATE POLICY matrix_provider_profiles_write ON matrix_provider_profiles FOR ALL
  USING (tenant_id = matrix_current_tenant()) WITH CHECK (tenant_id = matrix_current_tenant());

ALTER TABLE matrix_business_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_business_profiles FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_business_profiles_read ON matrix_business_profiles;
DROP POLICY IF EXISTS matrix_business_profiles_write ON matrix_business_profiles;
CREATE POLICY matrix_business_profiles_read ON matrix_business_profiles FOR SELECT
  USING (status = 'active' OR tenant_id = matrix_current_tenant());
CREATE POLICY matrix_business_profiles_write ON matrix_business_profiles FOR ALL
  USING (tenant_id = matrix_current_tenant()) WITH CHECK (tenant_id = matrix_current_tenant());

ALTER TABLE matrix_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_services FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_services_read ON matrix_services;
DROP POLICY IF EXISTS matrix_services_write ON matrix_services;
CREATE POLICY matrix_services_read ON matrix_services FOR SELECT
  USING (status = 'published' OR tenant_id = matrix_current_tenant());
CREATE POLICY matrix_services_write ON matrix_services FOR ALL
  USING (tenant_id = matrix_current_tenant()) WITH CHECK (tenant_id = matrix_current_tenant());

ALTER TABLE matrix_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_offers FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_offers_read ON matrix_offers;
DROP POLICY IF EXISTS matrix_offers_write ON matrix_offers;
CREATE POLICY matrix_offers_read ON matrix_offers FOR SELECT
  USING (status = 'active' OR tenant_id = matrix_current_tenant());
CREATE POLICY matrix_offers_write ON matrix_offers FOR ALL
  USING (tenant_id = matrix_current_tenant()) WITH CHECK (tenant_id = matrix_current_tenant());

ALTER TABLE matrix_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_listings FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_listings_read ON matrix_listings;
DROP POLICY IF EXISTS matrix_listings_write ON matrix_listings;
CREATE POLICY matrix_listings_read ON matrix_listings FOR SELECT
  USING (status = 'published' OR tenant_id = matrix_current_tenant());
CREATE POLICY matrix_listings_write ON matrix_listings FOR ALL
  USING (tenant_id = matrix_current_tenant()) WITH CHECK (tenant_id = matrix_current_tenant());

ALTER TABLE matrix_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_availability FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_availability_scope ON matrix_availability;
CREATE POLICY matrix_availability_scope ON matrix_availability
  USING (tenant_id = matrix_current_tenant()) WITH CHECK (tenant_id = matrix_current_tenant());

ALTER TABLE matrix_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_bookings FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_bookings_scope ON matrix_bookings;
CREATE POLICY matrix_bookings_scope ON matrix_bookings
  USING (customer_account_id = matrix_current_account() OR seller_tenant_id = matrix_current_tenant())
  WITH CHECK (customer_account_id = matrix_current_account() OR seller_tenant_id = matrix_current_tenant());

ALTER TABLE matrix_audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_audit_events FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_audit_events_scope ON matrix_audit_events;
CREATE POLICY matrix_audit_events_scope ON matrix_audit_events
  USING (account_id = matrix_current_account() OR tenant_id = matrix_current_tenant())
  WITH CHECK (account_id = matrix_current_account() OR tenant_id = matrix_current_tenant());

INSERT INTO matrix_roles(code,label) VALUES
  ('owner','Workspace Owner'),('admin','Workspace Administrator'),('publisher','Catalog Publisher'),
  ('provider','Service Provider'),('member','Workspace Member')
ON CONFLICT (code) DO NOTHING;
INSERT INTO matrix_permissions(code,label) VALUES
  ('workspace:manage','Manage workspace'),('profile:manage','Manage public profile'),
  ('service:create','Create services'),('service:manage','Manage services'),
  ('offer:manage','Manage offers and availability'),('listing:publish','Publish listings'),
  ('booking:view','View workspace bookings'),('booking:manage','Manage workspace bookings'),
  ('booking:create','Create customer bookings'),('team:manage','Manage workspace members')
ON CONFLICT (code) DO NOTHING;
INSERT INTO matrix_role_permissions(role_code,permission_code)
SELECT 'owner',code FROM matrix_permissions ON CONFLICT DO NOTHING;
INSERT INTO matrix_role_permissions(role_code,permission_code)
SELECT 'admin',code FROM matrix_permissions WHERE code <> 'workspace:manage' ON CONFLICT DO NOTHING;
INSERT INTO matrix_role_permissions(role_code,permission_code)
VALUES ('publisher','service:create'),('publisher','service:manage'),('publisher','offer:manage'),('publisher','listing:publish'),('publisher','booking:view'),('publisher','booking:manage'),
       ('provider','service:create'),('provider','service:manage'),('provider','offer:manage'),('provider','booking:view'),('provider','booking:manage'),
       ('member','booking:create') ON CONFLICT DO NOTHING;

DROP POLICY IF EXISTS matrix_availability_public_read ON matrix_availability;
CREATE POLICY matrix_availability_public_read ON matrix_availability FOR SELECT
  USING (status='open' AND starts_at>NOW() AND booked_count<capacity AND EXISTS (
    SELECT 1 FROM matrix_listings l WHERE l.id=matrix_availability.listing_id AND l.status='published'
  ));
