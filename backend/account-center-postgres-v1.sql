-- One World Matrix Global Account Foundation V1
-- PostgreSQL / Supabase-compatible starting point.
-- Review with counsel/security engineer before production use.

create extension if not exists pgcrypto;

create table if not exists owm_profiles (
  user_id uuid primary key,
  first_name text,
  last_name text,
  display_name text,
  phone_e164 text,
  date_of_birth date,
  avatar_object_ref text,
  residence_country text,
  citizenship_country text,
  entity_status text not null default 'active' check (entity_status in ('active','suspended','pending_deletion','deleted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists owm_role_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references owm_profiles(user_id) on delete cascade,
  role_key text not null,
  scope_type text not null default 'personal',
  scope_id text,
  created_at timestamptz not null default now(),
  unique(user_id, role_key, scope_type, scope_id)
);

create table if not exists owm_preferences (
  user_id uuid primary key references owm_profiles(user_id) on delete cascade,
  current_country text,
  language text not null default 'en',
  fallback_language text not null default 'en',
  currency char(3) not null default 'USD',
  time_zone text,
  locale text,
  theme text not null default 'system' check(theme in ('system','dark','light')),
  updated_at timestamptz not null default now()
);

create table if not exists owm_kyc_cases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references owm_profiles(user_id) on delete cascade,
  provider text,
  provider_case_ref text,
  status text not null default 'not_started',
  document_type text,
  verified_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists owm_payment_methods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references owm_profiles(user_id) on delete cascade,
  provider text not null,
  method_ref text not null,
  brand text,
  last4 text,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists owm_wallet_refs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references owm_profiles(user_id) on delete cascade,
  provider text,
  wallet_ref text not null,
  currency char(3) not null,
  created_at timestamptz not null default now(),
  unique(user_id, provider, wallet_ref)
);

create table if not exists owm_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references owm_profiles(user_id) on delete cascade,
  purpose_key text not null,
  decision text not null check(decision in ('granted','denied','withdrawn')),
  source text not null,
  policy_version text not null,
  jurisdiction text,
  recorded_at timestamptz not null default now()
);

create table if not exists owm_privacy_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references owm_profiles(user_id) on delete cascade,
  request_type text not null check(request_type in ('access','correct','export','delete','restrict','object','opt_out')),
  status text not null default 'received',
  jurisdiction text,
  submitted_at timestamptz not null default now(),
  completed_at timestamptz,
  legal_hold boolean not null default false,
  retention_note text
);

create table if not exists owm_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references owm_profiles(user_id) on delete cascade,
  device_label text,
  user_agent_hash text,
  ip_prefix text,
  last_seen_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists owm_notification_preferences (
  user_id uuid primary key references owm_profiles(user_id) on delete cascade,
  push_enabled boolean not null default true,
  email_enabled boolean not null default true,
  sms_enabled boolean not null default false,
  whatsapp_enabled boolean not null default false,
  quiet_hours_enabled boolean not null default false,
  quiet_start time,
  quiet_end time,
  quiet_time_zone text,
  updated_at timestamptz not null default now()
);

create table if not exists owm_legal_acceptances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references owm_profiles(user_id) on delete cascade,
  document_key text not null,
  document_version text not null,
  jurisdiction text,
  accepted_at timestamptz not null default now(),
  source text not null
);

create table if not exists owm_audit_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references owm_profiles(user_id) on delete set null,
  actor_type text not null,
  action_key text not null,
  target_type text,
  target_ref text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- RLS: enable and restrict user-owned tables.
alter table owm_profiles enable row level security;
alter table owm_role_assignments enable row level security;
alter table owm_preferences enable row level security;
alter table owm_kyc_cases enable row level security;
alter table owm_payment_methods enable row level security;
alter table owm_wallet_refs enable row level security;
alter table owm_consents enable row level security;
alter table owm_privacy_requests enable row level security;
alter table owm_sessions enable row level security;
alter table owm_notification_preferences enable row level security;
alter table owm_legal_acceptances enable row level security;
alter table owm_audit_events enable row level security;

-- Example read policies. Mutations should be server-mediated for high-risk operations.
drop policy if exists "owm profiles self read" on owm_profiles;
create policy "owm profiles self read" on owm_profiles for select to authenticated using (user_id = auth.uid());
drop policy if exists "owm prefs self read" on owm_preferences;
create policy "owm prefs self read" on owm_preferences for select to authenticated using (user_id = auth.uid());
drop policy if exists "owm consent self read" on owm_consents;
create policy "owm consent self read" on owm_consents for select to authenticated using (user_id = auth.uid());
drop policy if exists "owm privacy self read" on owm_privacy_requests;
create policy "owm privacy self read" on owm_privacy_requests for select to authenticated using (user_id = auth.uid());
