BEGIN;

-- The earlier Git object migration widened the primary intake, workflow and
-- graph snapshot columns but left this legacy report metadata column at SHA-1.
ALTER TABLE analysis_reports
  ALTER COLUMN source_commit_sha TYPE VARCHAR(64) USING source_commit_sha::text;

ALTER TABLE analysis_reports
  ADD CONSTRAINT analysis_reports_source_commit_sha_check
  CHECK (source_commit_sha IS NULL OR source_commit_sha ~ '^([a-f0-9]{40}|[a-f0-9]{64})$');

COMMIT;
