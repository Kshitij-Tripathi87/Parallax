BEGIN;
CREATE TABLE ai_explanation_jobs (
  organization_id UUID NOT NULL,
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  snapshot_id UUID NOT NULL,
  assessment_id TEXT NOT NULL,
  requester_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  policy_id UUID NOT NULL REFERENCES policy_sets(id) ON DELETE CASCADE,
  provider_key VARCHAR(64) NOT NULL,
  state TEXT NOT NULL DEFAULT 'queued' CHECK (state IN ('queued','running','completed','blocked','failed')),
  outcome JSONB CHECK (outcome IS NULL OR (jsonb_typeof(outcome)='object' AND octet_length(outcome::text)<=16384)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  PRIMARY KEY (organization_id,id),
  UNIQUE (organization_id,snapshot_id,assessment_id,policy_id,requester_id),
  FOREIGN KEY (organization_id,snapshot_id,assessment_id)
    REFERENCES impact_assessments(organization_id,snapshot_id,assessment_id) ON DELETE CASCADE
);
ALTER TABLE ai_explanation_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_explanation_jobs FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_scope ON ai_explanation_jobs
  USING (organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid);
COMMIT;
