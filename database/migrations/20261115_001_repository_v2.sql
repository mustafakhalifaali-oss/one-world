-- Additive compatibility schema. Existing table/data are intentionally untouched.
CREATE TABLE IF NOT EXISTS one_world_collection_state_v2 (
  collection TEXT PRIMARY KEY,
  item_count BIGINT NOT NULL CHECK (item_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS one_world_collection_records_v2 (
  collection TEXT NOT NULL,
  position BIGINT NOT NULL CHECK (position >= 0),
  record_id TEXT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (collection, position)
);

CREATE INDEX IF NOT EXISTS idx_ow_records_v2_collection_record_id
  ON one_world_collection_records_v2 (collection, record_id);

-- No automatic copy from legacy table: import must be performed by a separately
-- reviewed, resumable JSON/legacy-to-v2 migration after backup and dry-run.
