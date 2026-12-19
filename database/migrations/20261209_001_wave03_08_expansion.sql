-- One World Matrix: additive Wave 03–08 platform expansion.
-- Existing OWM tables and records are intentionally preserved.

CREATE OR REPLACE FUNCTION matrix_current_account() RETURNS UUID
LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('matrix.account_id', true), '')::uuid $$;
CREATE OR REPLACE FUNCTION matrix_current_tenant() RETURNS UUID
LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('matrix.tenant_id', true), '')::uuid $$;

-- Wave 03: extended identity and account preferences.
CREATE TABLE IF NOT EXISTS matrix_account_profiles (
  account_id UUID PRIMARY KEY REFERENCES matrix_accounts(id) ON DELETE CASCADE,
  phone_e164 TEXT,
  headline TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  locale TEXT NOT NULL DEFAULT 'en' CHECK (locale IN ('en','ar','fr','es','de','pt','zh','hi')),
  timezone TEXT NOT NULL DEFAULT 'UTC',
  avatar_url TEXT,
  country_code CHAR(2),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS matrix_account_consents (
  id UUID PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES matrix_accounts(id) ON DELETE CASCADE,
  consent_type TEXT NOT NULL CHECK (consent_type IN ('terms','privacy','marketing','analytics')),
  version TEXT NOT NULL,
  granted BOOLEAN NOT NULL,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(account_id, consent_type, version)
);
CREATE INDEX IF NOT EXISTS matrix_account_consents_account_idx ON matrix_account_consents(account_id, captured_at DESC);

-- Wave 04: marketplace engagement, reputation and quote requests.
CREATE TABLE IF NOT EXISTS matrix_favorites (
  account_id UUID NOT NULL REFERENCES matrix_accounts(id) ON DELETE CASCADE,
  listing_id UUID NOT NULL REFERENCES matrix_listings(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY(account_id, listing_id)
);
CREATE INDEX IF NOT EXISTS matrix_favorites_account_idx ON matrix_favorites(account_id, created_at DESC);

CREATE TABLE IF NOT EXISTS matrix_reviews (
  id UUID PRIMARY KEY,
  listing_id UUID NOT NULL REFERENCES matrix_listings(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES matrix_bookings(id) ON DELETE SET NULL,
  customer_account_id UUID NOT NULL REFERENCES matrix_accounts(id),
  seller_tenant_id UUID NOT NULL REFERENCES matrix_tenants(id),
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','published','hidden','rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(booking_id, customer_account_id)
);
CREATE INDEX IF NOT EXISTS matrix_reviews_listing_idx ON matrix_reviews(listing_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS matrix_quote_requests (
  id UUID PRIMARY KEY,
  customer_account_id UUID NOT NULL REFERENCES matrix_accounts(id),
  seller_tenant_id UUID NOT NULL REFERENCES matrix_tenants(id),
  listing_id UUID NOT NULL REFERENCES matrix_listings(id),
  offer_id UUID NOT NULL REFERENCES matrix_offers(id),
  message TEXT NOT NULL,
  desired_at TIMESTAMPTZ,
  budget_minor BIGINT CHECK (budget_minor IS NULL OR budget_minor >= 0),
  currency CHAR(3),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','responded','accepted','declined','closed')),
  seller_response TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_quote_customer_idx ON matrix_quote_requests(customer_account_id, created_at DESC);
CREATE INDEX IF NOT EXISTS matrix_quote_seller_idx ON matrix_quote_requests(seller_tenant_id, status, created_at DESC);

-- Wave 05: order lifecycle and fulfillment orchestration.
CREATE TABLE IF NOT EXISTS matrix_orders (
  id UUID PRIMARY KEY,
  order_reference TEXT NOT NULL UNIQUE,
  customer_account_id UUID NOT NULL REFERENCES matrix_accounts(id),
  seller_tenant_id UUID NOT NULL REFERENCES matrix_tenants(id),
  listing_id UUID NOT NULL REFERENCES matrix_listings(id),
  offer_id UUID NOT NULL REFERENCES matrix_offers(id),
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity BETWEEN 1 AND 99),
  unit_amount_minor BIGINT NOT NULL CHECK (unit_amount_minor >= 0),
  total_minor BIGINT NOT NULL CHECK (total_minor >= 0),
  currency CHAR(3) NOT NULL,
  status TEXT NOT NULL DEFAULT 'placed' CHECK (status IN ('placed','accepted','processing','fulfilled','cancelled','closed')),
  payment_status TEXT NOT NULL DEFAULT 'not_started' CHECK (payment_status IN ('not_started','awaiting_provider','pending','paid','failed','refunded')),
  fulfillment_status TEXT NOT NULL DEFAULT 'pending' CHECK (fulfillment_status IN ('not_required','pending','processing','fulfilled','cancelled')),
  customer_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_orders_customer_idx ON matrix_orders(customer_account_id, created_at DESC);
CREATE INDEX IF NOT EXISTS matrix_orders_seller_idx ON matrix_orders(seller_tenant_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS matrix_order_events (
  id UUID PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES matrix_orders(id) ON DELETE CASCADE,
  actor_account_id UUID REFERENCES matrix_accounts(id),
  event_type TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_order_events_order_idx ON matrix_order_events(order_id, created_at ASC);

-- Wave 06: provider-neutral payment intent and accounting readiness.
-- No card data, bank credentials or provider secrets are stored in these tables.
CREATE TABLE IF NOT EXISTS matrix_payment_intents (
  id UUID PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES matrix_orders(id) ON DELETE CASCADE,
  provider_code TEXT,
  provider_reference TEXT,
  idempotency_key TEXT NOT NULL UNIQUE,
  amount_minor BIGINT NOT NULL CHECK (amount_minor >= 0),
  currency CHAR(3) NOT NULL,
  status TEXT NOT NULL DEFAULT 'awaiting_provider_activation' CHECK (status IN ('awaiting_provider_activation','requires_action','processing','succeeded','failed','cancelled')),
  safe_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_payment_intents_order_idx ON matrix_payment_intents(order_id, created_at DESC);

CREATE TABLE IF NOT EXISTS matrix_ledger_accounts (
  id UUID PRIMARY KEY,
  owner_type TEXT NOT NULL CHECK (owner_type IN ('platform','tenant','customer','provider')),
  owner_id TEXT NOT NULL,
  account_code TEXT NOT NULL,
  currency CHAR(3) NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','frozen','closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(owner_type, owner_id, account_code, currency)
);

CREATE TABLE IF NOT EXISTS matrix_ledger_transactions (
  id UUID PRIMARY KEY,
  idempotency_key TEXT NOT NULL UNIQUE,
  source_type TEXT NOT NULL,
  source_id TEXT NOT NULL,
  currency CHAR(3) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','posted','reversed')),
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  posted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS matrix_ledger_entries (
  id UUID PRIMARY KEY,
  transaction_id UUID NOT NULL REFERENCES matrix_ledger_transactions(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES matrix_ledger_accounts(id),
  direction TEXT NOT NULL CHECK (direction IN ('debit','credit')),
  amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
  currency CHAR(3) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_ledger_entries_txn_idx ON matrix_ledger_entries(transaction_id);

CREATE TABLE IF NOT EXISTS matrix_invoices (
  id UUID PRIMARY KEY,
  invoice_reference TEXT NOT NULL UNIQUE,
  account_id UUID NOT NULL REFERENCES matrix_accounts(id),
  tenant_id UUID REFERENCES matrix_tenants(id),
  order_id UUID REFERENCES matrix_orders(id),
  currency CHAR(3) NOT NULL,
  subtotal_minor BIGINT NOT NULL CHECK (subtotal_minor >= 0),
  tax_minor BIGINT NOT NULL DEFAULT 0 CHECK (tax_minor >= 0),
  total_minor BIGINT NOT NULL CHECK (total_minor >= 0),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','issued','paid','void','overdue')),
  issued_at TIMESTAMPTZ,
  due_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_invoices_account_idx ON matrix_invoices(account_id, created_at DESC);

CREATE TABLE IF NOT EXISTS matrix_subscriptions (
  id UUID PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES matrix_accounts(id),
  tenant_id UUID REFERENCES matrix_tenants(id),
  plan_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_activation' CHECK (status IN ('pending_activation','trialing','active','past_due','cancelled','expired')),
  billing_interval TEXT NOT NULL CHECK (billing_interval IN ('month','year')),
  currency CHAR(3),
  price_minor BIGINT CHECK (price_minor IS NULL OR price_minor >= 0),
  provider_subscription_ref TEXT,
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_subscriptions_account_idx ON matrix_subscriptions(account_id, status);

-- Wave 07: messaging, notifications, AI-task orchestration, support and trust.
CREATE TABLE IF NOT EXISTS matrix_conversations (
  id UUID PRIMARY KEY,
  customer_account_id UUID NOT NULL REFERENCES matrix_accounts(id),
  seller_tenant_id UUID NOT NULL REFERENCES matrix_tenants(id),
  listing_id UUID REFERENCES matrix_listings(id),
  subject TEXT NOT NULL DEFAULT '',
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_conversations_customer_idx ON matrix_conversations(customer_account_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS matrix_conversations_seller_idx ON matrix_conversations(seller_tenant_id, last_message_at DESC);

CREATE TABLE IF NOT EXISTS matrix_messages (
  id UUID PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES matrix_conversations(id) ON DELETE CASCADE,
  sender_account_id UUID NOT NULL REFERENCES matrix_accounts(id),
  body TEXT NOT NULL,
  safe_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_messages_conversation_idx ON matrix_messages(conversation_id, created_at ASC);

CREATE TABLE IF NOT EXISTS matrix_notifications (
  id UUID PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES matrix_accounts(id) ON DELETE CASCADE,
  notification_type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  action_url TEXT,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_notifications_account_idx ON matrix_notifications(account_id, read_at, created_at DESC);

CREATE TABLE IF NOT EXISTS matrix_ai_tasks (
  id UUID PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES matrix_accounts(id),
  tenant_id UUID REFERENCES matrix_tenants(id),
  task_type TEXT NOT NULL,
  prompt TEXT NOT NULL,
  context JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'awaiting_ai_provider_activation' CHECK (status IN ('awaiting_ai_provider_activation','queued','processing','completed','failed','cancelled')),
  result JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_ai_tasks_account_idx ON matrix_ai_tasks(account_id, created_at DESC);

CREATE TABLE IF NOT EXISTS matrix_support_tickets (
  id UUID PRIMARY KEY,
  ticket_reference TEXT NOT NULL UNIQUE,
  account_id UUID NOT NULL REFERENCES matrix_accounts(id),
  subject TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','waiting_for_user','resolved','closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_support_tickets_account_idx ON matrix_support_tickets(account_id, created_at DESC);

CREATE TABLE IF NOT EXISTS matrix_support_messages (
  id UUID PRIMARY KEY,
  ticket_id UUID NOT NULL REFERENCES matrix_support_tickets(id) ON DELETE CASCADE,
  sender_account_id UUID REFERENCES matrix_accounts(id),
  sender_type TEXT NOT NULL DEFAULT 'customer' CHECK (sender_type IN ('customer','support')),
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_support_messages_ticket_idx ON matrix_support_messages(ticket_id, created_at ASC);

CREATE TABLE IF NOT EXISTS matrix_trust_reports (
  id UUID PRIMARY KEY,
  reporter_account_id UUID NOT NULL REFERENCES matrix_accounts(id),
  target_type TEXT NOT NULL CHECK (target_type IN ('listing','business','provider','account','message','review')),
  target_id TEXT NOT NULL,
  reason_code TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','reviewing','actioned','dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_trust_reports_status_idx ON matrix_trust_reports(status, created_at ASC);

CREATE TABLE IF NOT EXISTS matrix_verification_cases (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES matrix_tenants(id),
  submitted_by UUID NOT NULL REFERENCES matrix_accounts(id),
  subject_type TEXT NOT NULL CHECK (subject_type IN ('business','provider')),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','under_review','needs_information','approved','rejected')),
  reviewer_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_verification_cases_tenant_idx ON matrix_verification_cases(tenant_id, created_at DESC);

-- Wave 08: provider registry, idempotent webhook intake and internal outbox.
CREATE TABLE IF NOT EXISTS matrix_integration_registry (
  provider_code TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  category TEXT NOT NULL,
  adapter_key TEXT NOT NULL,
  required_env TEXT,
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','credentials_ready','active','suspended','retired')),
  commercial_gate TEXT NOT NULL DEFAULT 'none' CHECK (commercial_gate IN ('none','review_required','contract_required','billing_required')),
  capabilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS matrix_integration_events (
  id UUID PRIMARY KEY,
  provider_code TEXT NOT NULL REFERENCES matrix_integration_registry(provider_code),
  provider_event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  payload_digest CHAR(64) NOT NULL,
  signature_valid BOOLEAN NOT NULL DEFAULT FALSE,
  processing_status TEXT NOT NULL DEFAULT 'received' CHECK (processing_status IN ('received','verified','queued','processed','rejected','failed')),
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(provider_code, provider_event_id)
);
CREATE INDEX IF NOT EXISTS matrix_integration_events_status_idx ON matrix_integration_events(processing_status, received_at ASC);

CREATE TABLE IF NOT EXISTS matrix_outbox_jobs (
  id UUID PRIMARY KEY,
  topic TEXT NOT NULL,
  aggregate_type TEXT NOT NULL,
  aggregate_id TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','completed','failed','dead_letter')),
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  available_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  locked_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  last_error_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_outbox_jobs_pending_idx ON matrix_outbox_jobs(status, available_at ASC) WHERE status IN ('pending','failed');

CREATE TABLE IF NOT EXISTS matrix_idempotency_keys (
  id UUID PRIMARY KEY,
  idempotency_key TEXT NOT NULL UNIQUE,
  account_id UUID NOT NULL REFERENCES matrix_accounts(id),
  request_digest CHAR(64) NOT NULL,
  response_status SMALLINT,
  response_body JSONB,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS matrix_idempotency_expiry_idx ON matrix_idempotency_keys(expires_at);

-- Seed a small provider-neutral registry. All entries remain planned until separately approved and activated.
INSERT INTO matrix_integration_registry(provider_code,display_name,category,adapter_key,required_env,status,commercial_gate,capabilities) VALUES
('maptiler','MapTiler','maps','maptiler','MAPTILER_API_KEY','planned','billing_required','["geocoding","maps"]'::jsonb),
('adzuna','Adzuna','jobs','adzuna','ADZUNA_APP_ID,ADZUNA_APP_KEY','planned','contract_required','["job_search"]'::jsonb),
('openalex','OpenAlex','research','openalex','OPENALEX_API_KEY','planned','none','["scholarly_search"]'::jsonb),
('eurostat','Eurostat','statistics','eurostat',NULL,'planned','none','["statistics"]'::jsonb),
('duffel','Duffel','travel','duffel','DUFFEL_API_TOKEN','planned','billing_required','["flight_offers"]'::jsonb),
('twilio','Twilio','communications','twilio','TWILIO_ACCOUNT_SID,TWILIO_AUTH_TOKEN','planned','billing_required','["sms","voice","verification"]'::jsonb),
('shippo','Shippo','shipping','shippo','SHIPPO_API_TOKEN','planned','billing_required','["shipping_rates","labels"]'::jsonb),
('open_meteo','Open-Meteo','weather','open_meteo','OPEN_METEO_API_KEY','planned','billing_required','["weather"]'::jsonb)
ON CONFLICT(provider_code) DO NOTHING;

-- RLS for all end-user data tables.
ALTER TABLE matrix_account_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_account_profiles FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_account_profiles_owner ON matrix_account_profiles;
CREATE POLICY matrix_account_profiles_owner ON matrix_account_profiles USING (account_id=matrix_current_account()) WITH CHECK (account_id=matrix_current_account());

ALTER TABLE matrix_account_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_account_consents FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_account_consents_owner ON matrix_account_consents;
CREATE POLICY matrix_account_consents_owner ON matrix_account_consents USING (account_id=matrix_current_account()) WITH CHECK (account_id=matrix_current_account());

ALTER TABLE matrix_favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_favorites FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_favorites_owner ON matrix_favorites;
CREATE POLICY matrix_favorites_owner ON matrix_favorites USING (account_id=matrix_current_account()) WITH CHECK (account_id=matrix_current_account());

ALTER TABLE matrix_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_reviews FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_reviews_read ON matrix_reviews;
DROP POLICY IF EXISTS matrix_reviews_write ON matrix_reviews;
DROP POLICY IF EXISTS matrix_reviews_insert ON matrix_reviews;
CREATE POLICY matrix_reviews_read ON matrix_reviews FOR SELECT USING (status='published' OR customer_account_id=matrix_current_account() OR seller_tenant_id=matrix_current_tenant());
CREATE POLICY matrix_reviews_insert ON matrix_reviews FOR INSERT WITH CHECK (customer_account_id=matrix_current_account());

ALTER TABLE matrix_quote_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_quote_requests FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_quote_scope ON matrix_quote_requests;
DROP POLICY IF EXISTS matrix_quote_read ON matrix_quote_requests;
DROP POLICY IF EXISTS matrix_quote_insert ON matrix_quote_requests;
DROP POLICY IF EXISTS matrix_quote_update ON matrix_quote_requests;
CREATE POLICY matrix_quote_read ON matrix_quote_requests FOR SELECT USING (customer_account_id=matrix_current_account() OR seller_tenant_id=matrix_current_tenant());
CREATE POLICY matrix_quote_insert ON matrix_quote_requests FOR INSERT WITH CHECK (customer_account_id=matrix_current_account());
CREATE POLICY matrix_quote_update ON matrix_quote_requests FOR UPDATE USING (seller_tenant_id=matrix_current_tenant()) WITH CHECK (seller_tenant_id=matrix_current_tenant());

ALTER TABLE matrix_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_orders FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_orders_scope ON matrix_orders;
DROP POLICY IF EXISTS matrix_orders_read ON matrix_orders;
DROP POLICY IF EXISTS matrix_orders_insert ON matrix_orders;
DROP POLICY IF EXISTS matrix_orders_update ON matrix_orders;
CREATE POLICY matrix_orders_read ON matrix_orders FOR SELECT USING (customer_account_id=matrix_current_account() OR seller_tenant_id=matrix_current_tenant());
CREATE POLICY matrix_orders_insert ON matrix_orders FOR INSERT WITH CHECK (customer_account_id=matrix_current_account());
CREATE POLICY matrix_orders_update ON matrix_orders FOR UPDATE USING (customer_account_id=matrix_current_account() OR seller_tenant_id=matrix_current_tenant()) WITH CHECK (customer_account_id=matrix_current_account() OR seller_tenant_id=matrix_current_tenant());

ALTER TABLE matrix_order_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_order_events FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_order_events_scope ON matrix_order_events;
DROP POLICY IF EXISTS matrix_order_events_read ON matrix_order_events;
DROP POLICY IF EXISTS matrix_order_events_insert ON matrix_order_events;
CREATE POLICY matrix_order_events_read ON matrix_order_events FOR SELECT USING (EXISTS (SELECT 1 FROM matrix_orders o WHERE o.id=order_id AND (o.customer_account_id=matrix_current_account() OR o.seller_tenant_id=matrix_current_tenant())));
CREATE POLICY matrix_order_events_insert ON matrix_order_events FOR INSERT WITH CHECK (actor_account_id=matrix_current_account() AND EXISTS (SELECT 1 FROM matrix_orders o WHERE o.id=order_id AND (o.customer_account_id=matrix_current_account() OR o.seller_tenant_id=matrix_current_tenant())));

ALTER TABLE matrix_payment_intents ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_payment_intents FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_payment_intents_scope ON matrix_payment_intents;
DROP POLICY IF EXISTS matrix_payment_intents_read ON matrix_payment_intents;
DROP POLICY IF EXISTS matrix_payment_intents_insert ON matrix_payment_intents;
CREATE POLICY matrix_payment_intents_read ON matrix_payment_intents FOR SELECT USING (EXISTS (SELECT 1 FROM matrix_orders o WHERE o.id=order_id AND (o.customer_account_id=matrix_current_account() OR o.seller_tenant_id=matrix_current_tenant())));
CREATE POLICY matrix_payment_intents_insert ON matrix_payment_intents FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM matrix_orders o WHERE o.id=order_id AND o.customer_account_id=matrix_current_account()));

ALTER TABLE matrix_ledger_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_ledger_accounts FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_ledger_accounts_scope ON matrix_ledger_accounts;
CREATE POLICY matrix_ledger_accounts_scope ON matrix_ledger_accounts FOR SELECT USING ((owner_type='customer' AND owner_id=matrix_current_account()::text) OR (owner_type IN ('tenant','provider') AND owner_id=matrix_current_tenant()::text));

ALTER TABLE matrix_ledger_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_ledger_transactions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_ledger_transactions_internal ON matrix_ledger_transactions;
CREATE POLICY matrix_ledger_transactions_internal ON matrix_ledger_transactions USING (FALSE) WITH CHECK (FALSE);
ALTER TABLE matrix_ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_ledger_entries FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_ledger_entries_internal ON matrix_ledger_entries;
CREATE POLICY matrix_ledger_entries_internal ON matrix_ledger_entries USING (FALSE) WITH CHECK (FALSE);

ALTER TABLE matrix_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_invoices FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_invoices_scope ON matrix_invoices;
CREATE POLICY matrix_invoices_scope ON matrix_invoices FOR SELECT USING (account_id=matrix_current_account() OR tenant_id=matrix_current_tenant());

ALTER TABLE matrix_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_subscriptions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_subscriptions_scope ON matrix_subscriptions;
CREATE POLICY matrix_subscriptions_scope ON matrix_subscriptions FOR SELECT USING (account_id=matrix_current_account() OR tenant_id=matrix_current_tenant());

ALTER TABLE matrix_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_conversations FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_conversations_scope ON matrix_conversations;
DROP POLICY IF EXISTS matrix_conversations_read ON matrix_conversations;
DROP POLICY IF EXISTS matrix_conversations_insert ON matrix_conversations;
DROP POLICY IF EXISTS matrix_conversations_update ON matrix_conversations;
CREATE POLICY matrix_conversations_read ON matrix_conversations FOR SELECT USING (customer_account_id=matrix_current_account() OR seller_tenant_id=matrix_current_tenant());
CREATE POLICY matrix_conversations_insert ON matrix_conversations FOR INSERT WITH CHECK (customer_account_id=matrix_current_account());
CREATE POLICY matrix_conversations_update ON matrix_conversations FOR UPDATE USING (customer_account_id=matrix_current_account() OR seller_tenant_id=matrix_current_tenant()) WITH CHECK (customer_account_id=matrix_current_account() OR seller_tenant_id=matrix_current_tenant());

ALTER TABLE matrix_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_messages FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_messages_scope ON matrix_messages;
DROP POLICY IF EXISTS matrix_messages_read ON matrix_messages;
DROP POLICY IF EXISTS matrix_messages_insert ON matrix_messages;
CREATE POLICY matrix_messages_read ON matrix_messages FOR SELECT USING (EXISTS (SELECT 1 FROM matrix_conversations c WHERE c.id=conversation_id AND (c.customer_account_id=matrix_current_account() OR c.seller_tenant_id=matrix_current_tenant())));
CREATE POLICY matrix_messages_insert ON matrix_messages FOR INSERT WITH CHECK (sender_account_id=matrix_current_account() AND EXISTS (SELECT 1 FROM matrix_conversations c WHERE c.id=conversation_id AND (c.customer_account_id=matrix_current_account() OR c.seller_tenant_id=matrix_current_tenant())));

ALTER TABLE matrix_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_notifications FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_notifications_owner ON matrix_notifications;
DROP POLICY IF EXISTS matrix_notifications_read ON matrix_notifications;
DROP POLICY IF EXISTS matrix_notifications_insert ON matrix_notifications;
DROP POLICY IF EXISTS matrix_notifications_update ON matrix_notifications;
CREATE POLICY matrix_notifications_read ON matrix_notifications FOR SELECT USING (account_id=matrix_current_account());
CREATE POLICY matrix_notifications_insert ON matrix_notifications FOR INSERT WITH CHECK (TRUE);
CREATE POLICY matrix_notifications_update ON matrix_notifications FOR UPDATE USING (account_id=matrix_current_account()) WITH CHECK (account_id=matrix_current_account());

ALTER TABLE matrix_ai_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_ai_tasks FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_ai_tasks_scope ON matrix_ai_tasks;
DROP POLICY IF EXISTS matrix_ai_tasks_read ON matrix_ai_tasks;
DROP POLICY IF EXISTS matrix_ai_tasks_insert ON matrix_ai_tasks;
CREATE POLICY matrix_ai_tasks_read ON matrix_ai_tasks FOR SELECT USING (account_id=matrix_current_account() OR tenant_id=matrix_current_tenant());
CREATE POLICY matrix_ai_tasks_insert ON matrix_ai_tasks FOR INSERT WITH CHECK (account_id=matrix_current_account());

ALTER TABLE matrix_support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_support_tickets FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_support_tickets_owner ON matrix_support_tickets;
DROP POLICY IF EXISTS matrix_support_tickets_read ON matrix_support_tickets;
DROP POLICY IF EXISTS matrix_support_tickets_insert ON matrix_support_tickets;
DROP POLICY IF EXISTS matrix_support_tickets_update ON matrix_support_tickets;
CREATE POLICY matrix_support_tickets_read ON matrix_support_tickets FOR SELECT USING (account_id=matrix_current_account());
CREATE POLICY matrix_support_tickets_insert ON matrix_support_tickets FOR INSERT WITH CHECK (account_id=matrix_current_account());
CREATE POLICY matrix_support_tickets_update ON matrix_support_tickets FOR UPDATE USING (account_id=matrix_current_account()) WITH CHECK (account_id=matrix_current_account());

ALTER TABLE matrix_support_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_support_messages FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_support_messages_owner ON matrix_support_messages;
DROP POLICY IF EXISTS matrix_support_messages_read ON matrix_support_messages;
DROP POLICY IF EXISTS matrix_support_messages_insert ON matrix_support_messages;
CREATE POLICY matrix_support_messages_read ON matrix_support_messages FOR SELECT USING (EXISTS (SELECT 1 FROM matrix_support_tickets t WHERE t.id=ticket_id AND t.account_id=matrix_current_account()));
CREATE POLICY matrix_support_messages_insert ON matrix_support_messages FOR INSERT WITH CHECK (sender_account_id=matrix_current_account() AND sender_type='customer' AND EXISTS (SELECT 1 FROM matrix_support_tickets t WHERE t.id=ticket_id AND t.account_id=matrix_current_account()));

ALTER TABLE matrix_trust_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_trust_reports FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_trust_reports_owner ON matrix_trust_reports;
DROP POLICY IF EXISTS matrix_trust_reports_read ON matrix_trust_reports;
DROP POLICY IF EXISTS matrix_trust_reports_insert ON matrix_trust_reports;
CREATE POLICY matrix_trust_reports_read ON matrix_trust_reports FOR SELECT USING (reporter_account_id=matrix_current_account());
CREATE POLICY matrix_trust_reports_insert ON matrix_trust_reports FOR INSERT WITH CHECK (reporter_account_id=matrix_current_account());

ALTER TABLE matrix_verification_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_verification_cases FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_verification_cases_scope ON matrix_verification_cases;
DROP POLICY IF EXISTS matrix_verification_cases_read ON matrix_verification_cases;
DROP POLICY IF EXISTS matrix_verification_cases_insert ON matrix_verification_cases;
CREATE POLICY matrix_verification_cases_read ON matrix_verification_cases FOR SELECT USING (submitted_by=matrix_current_account() OR tenant_id=matrix_current_tenant());
CREATE POLICY matrix_verification_cases_insert ON matrix_verification_cases FOR INSERT WITH CHECK (submitted_by=matrix_current_account() AND tenant_id=matrix_current_tenant());

ALTER TABLE matrix_integration_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_integration_registry FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_integration_registry_public_read ON matrix_integration_registry;
CREATE POLICY matrix_integration_registry_public_read ON matrix_integration_registry FOR SELECT USING (TRUE);

ALTER TABLE matrix_integration_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_integration_events FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_integration_events_internal ON matrix_integration_events;
CREATE POLICY matrix_integration_events_internal ON matrix_integration_events USING (FALSE) WITH CHECK (FALSE);
ALTER TABLE matrix_outbox_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_outbox_jobs FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_outbox_jobs_internal ON matrix_outbox_jobs;
DROP POLICY IF EXISTS matrix_outbox_jobs_insert ON matrix_outbox_jobs;
CREATE POLICY matrix_outbox_jobs_insert ON matrix_outbox_jobs FOR INSERT WITH CHECK (TRUE);

ALTER TABLE matrix_idempotency_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE matrix_idempotency_keys FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS matrix_idempotency_keys_owner ON matrix_idempotency_keys;
CREATE POLICY matrix_idempotency_keys_owner ON matrix_idempotency_keys USING (account_id=matrix_current_account()) WITH CHECK (account_id=matrix_current_account());
