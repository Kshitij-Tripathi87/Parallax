BEGIN;

-- Use unpadded values so exact comparisons work for both Git object formats.
-- PostgreSQL rebuilds the existing composite foreign keys when their types change.
ALTER TABLE analysis_runs
  ALTER COLUMN commit_sha TYPE VARCHAR(64) USING commit_sha::text;

ALTER TABLE trusted_workflows
  DROP CONSTRAINT trusted_workflows_expected_workflow_sha_check,
  ALTER COLUMN expected_workflow_sha TYPE VARCHAR(64) USING expected_workflow_sha::text,
  ADD CONSTRAINT trusted_workflows_expected_workflow_sha_check
    CHECK (expected_workflow_sha ~ '^([a-f0-9]{40}|[a-f0-9]{64})$');

ALTER TABLE ci_report_intake
  DROP CONSTRAINT ci_report_intake_commit_sha_check,
  ALTER COLUMN commit_sha TYPE VARCHAR(64) USING commit_sha::text,
  ADD CONSTRAINT ci_report_intake_commit_sha_check
    CHECK (commit_sha ~ '^([a-f0-9]{40}|[a-f0-9]{64})$');

ALTER TABLE graph_snapshots
  DROP CONSTRAINT graph_snapshots_commit_sha_check,
  ALTER COLUMN commit_sha TYPE VARCHAR(64) USING commit_sha::text,
  ADD CONSTRAINT graph_snapshots_commit_sha_check
    CHECK (commit_sha ~ '^([a-f0-9]{40}|[a-f0-9]{64})$');

COMMIT;
