-- One World Matrix: normalize repository V2 schema and add an auditable JSON import ledger.
-- Forward-only and additive. No existing collection records are deleted or rewritten.
ALTER TABLE one_world_collection_records_v2
  ALTER COLUMN position TYPE BIGINT USING position::BIGINT;

ALTER TABLE one_world_collection_records_v2
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE one_world_collection_state_v2
  ALTER COLUMN item_count TYPE BIGINT USING item_count::BIGINT;

ALTER TABLE one_world_collection_state_v2
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE TABLE IF NOT EXISTS one_world_json_import_ledger (
  collection TEXT PRIMARY KEY,
  source_sha256 CHAR(64) NOT NULL,
  item_count BIGINT NOT NULL CHECK (item_count >= 0),
  importer_version TEXT NOT NULL,
  imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
