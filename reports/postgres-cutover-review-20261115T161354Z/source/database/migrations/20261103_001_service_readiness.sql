-- One World Matrix Phase 1: additive service-readiness metadata.
-- Safe additive migration: creates new OWM tables/indexes only. No existing table is altered or dropped.
CREATE TABLE IF NOT EXISTS owm_service_readiness (
  service_id TEXT PRIMARY KEY,
  lifecycle_stage TEXT NOT NULL DEFAULT 'CATALOG_ONLY'
    CHECK (lifecycle_stage IN ('CATALOG_ONLY','DISCOVERABLE','EXTERNAL_LINK','VERIFIED_PROVIDER','CONTACTABLE','REQUEST_ENABLED','BOOKABLE','TRANSACTABLE','COMPLETED')),
  global_availability_state TEXT NOT NULL DEFAULT 'UNVERIFIED'
    CHECK (global_availability_state IN ('UNVERIFIED','PARTIALLY_VERIFIED','VERIFIED','NOT_AVAILABLE')),
  provenance JSONB NOT NULL DEFAULT '{}'::jsonb,
  country_readiness JSONB NOT NULL DEFAULT '[]'::jsonb,
  verification_state TEXT NOT NULL DEFAULT 'UNVERIFIED'
    CHECK (verification_state IN ('UNVERIFIED','PENDING_REVIEW','VERIFIED','EXPIRED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_owm_service_readiness_lifecycle
  ON owm_service_readiness (lifecycle_stage);
CREATE INDEX IF NOT EXISTS idx_owm_service_readiness_global_state
  ON owm_service_readiness (global_availability_state);
