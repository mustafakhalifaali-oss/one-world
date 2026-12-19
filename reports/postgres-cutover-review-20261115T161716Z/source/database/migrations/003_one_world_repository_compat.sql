-- Async Repository compatibility storage for the first PostgreSQL cutover.
-- Domain tables remain authoritative targets for future typed migrations; this table
-- provides lossless application semantics while route families are migrated.
CREATE TABLE IF NOT EXISTS one_world_collection_records (
  collection TEXT NOT NULL,
  id TEXT NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (collection, id)
);
CREATE INDEX IF NOT EXISTS idx_ow_records_collection ON one_world_collection_records(collection);
