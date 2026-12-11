BEGIN;

-- Exact-match additions are nullable so previously configured workflows must
-- be reviewed explicitly before they can authorize a report under v2.1.
ALTER TABLE trusted_workflows ADD COLUMN expected_subject VARCHAR(512);
ALTER TABLE trusted_workflows ADD COLUMN expected_owner_id VARCHAR(20);
ALTER TABLE trusted_workflows ADD COLUMN expected_repository VARCHAR(256);
ALTER TABLE trusted_workflows ADD COLUMN expected_workflow_ref VARCHAR(512);
ALTER TABLE trusted_workflows ADD COLUMN expected_workflow_sha CHAR(40)
  CHECK (expected_workflow_sha ~ '^[a-f0-9]{40}$');
ALTER TABLE trusted_workflows ADD COLUMN expected_job_workflow_ref VARCHAR(512);

CREATE TABLE ci_report_intake (
  organization_id UUID NOT NULL,
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  repository_id UUID NOT NULL,
  trusted_workflow_id UUID NOT NULL,
  analysis_run_id UUID NOT NULL,
  contract_version_id UUID NOT NULL,
  commit_sha CHAR(40) NOT NULL CHECK (commit_sha ~ '^[a-f0-9]{40}$'),
  contract_digest CHAR(64) NOT NULL CHECK (contract_digest ~ '^[a-f0-9]{64}$'),
  run_id VARCHAR(20) NOT NULL CHECK (run_id ~ '^[1-9][0-9]{0,19}$'),
  run_attempt INTEGER NOT NULL CHECK (run_attempt > 0),
  report_id VARCHAR(128) NOT NULL,
  idempotency_key VARCHAR(128) NOT NULL,
  request_digest CHAR(64) NOT NULL CHECK (request_digest ~ '^[a-f0-9]{64}$'),
  report JSONB NOT NULL CHECK (jsonb_typeof(report) = 'object' AND octet_length(report::text) <= 1048576),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, repository_id, trusted_workflow_id, run_id, run_attempt),
  UNIQUE (organization_id, repository_id, report_id),
  UNIQUE (organization_id, repository_id, idempotency_key),
  FOREIGN KEY (trusted_workflow_id, organization_id)
    REFERENCES trusted_workflows (id, organization_id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, repository_id, analysis_run_id, contract_version_id, commit_sha)
    REFERENCES analysis_runs (organization_id, repository_id, id, candidate_contract_version_id, commit_sha) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, contract_version_id, contract_digest)
    REFERENCES contract_versions (organization_id, id, canonical_sha256) ON DELETE CASCADE
);

ALTER TABLE ci_report_intake ENABLE ROW LEVEL SECURITY;
ALTER TABLE ci_report_intake FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_scope ON ci_report_intake
  USING (organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid);

COMMIT;
