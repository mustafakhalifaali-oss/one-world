-- OWM V8: durable collection storage and provider/event idempotency guard.
-- Applied only by the controlled PostgreSQL migration runner.
-- This migration does not switch DATABASE_DRIVER or move JSON data.

CREATE TABLE IF NOT EXISTS one_world_collection_records_v2 (
  collection TEXT NOT NULL,
  position INTEGER NOT NULL CHECK (position >= 0),
  record_id TEXT,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (collection, position)
);

CREATE TABLE IF NOT EXISTS one_world_collection_state_v2 (
  collection TEXT PRIMARY KEY,
  item_count INTEGER NOT NULL DEFAULT 0 CHECK (item_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'one_world_collection_records_v2'
      AND column_name = 'payload'
      AND data_type = 'jsonb'
  ) THEN
    RAISE EXCEPTION 'one_world_collection_records_v2.payload must exist as JSONB';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM one_world_collection_records_v2
    WHERE collection = 'payment_webhook_events'
      AND NULLIF(payload->>'provider', '') IS NOT NULL
      AND NULLIF(payload->>'eventId', '') IS NOT NULL
    GROUP BY payload->>'provider', payload->>'eventId'
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate provider/eventId rows exist in payment_webhook_events; reconcile before applying V8';
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_owm_payment_webhook_provider_event_v8
ON one_world_collection_records_v2 ((payload->>'provider'), (payload->>'eventId'))
WHERE collection = 'payment_webhook_events'
  AND NULLIF(payload->>'provider', '') IS NOT NULL
  AND NULLIF(payload->>'eventId', '') IS NOT NULL;
