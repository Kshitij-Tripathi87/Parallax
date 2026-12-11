-- PARALLAX initial PostgreSQL schema proposal.
-- Review and test before applying. This migration creates the relational baseline only.
-- Composite tenant foreign keys are in 0002; reviewed RLS policies are in 0003.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  identity_provider TEXT NOT NULL,
  provider_subject TEXT NOT NULL,
  email TEXT NOT NULL,
  display_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (identity_provider, provider_subject),
  UNIQUE (email)
);

CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','deleting','deleted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner','admin','member','viewer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, user_id)
);

CREATE TABLE github_installations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  github_installation_id BIGINT NOT NULL UNIQUE,
  account_login TEXT NOT NULL,
  account_type TEXT NOT NULL CHECK (account_type IN ('User','Organization','Enterprise')),
  status TEXT NOT NULL CHECK (status IN ('active','suspended','revoked','deleted')),
  granted_permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
  installed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE repositories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  installation_id UUID NOT NULL REFERENCES github_installations(id) ON DELETE CASCADE,
  github_repository_id BIGINT NOT NULL,
  owner_login TEXT NOT NULL,
  name TEXT NOT NULL,
  full_name TEXT NOT NULL,
  default_branch TEXT,
  is_private BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled','access_revoked','deleted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, github_repository_id)
);

CREATE TABLE trusted_workflows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  workflow_path TEXT NOT NULL,
  allowed_ref_pattern TEXT,
  expected_audience TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (repository_id, workflow_path, expected_audience)
);

CREATE TABLE integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  provider_key TEXT NOT NULL,
  display_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled','unsupported')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE repository_integration_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  integration_id UUID NOT NULL REFERENCES integrations(id) ON DELETE CASCADE,
  adapter_id TEXT NOT NULL,
  adapter_version TEXT NOT NULL,
  mapping_state TEXT NOT NULL CHECK (mapping_state IN ('suggested','confirmed_by_user','rejected','unsupported')),
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (repository_id, integration_id, adapter_id)
);

CREATE TABLE contract_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  integration_id UUID NOT NULL REFERENCES integrations(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL CHECK (source_type IN ('upload','github_file','approved_https')),
  display_name TEXT NOT NULL,
  source_reference_redacted TEXT,
  source_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'configured' CHECK (status IN ('configured','syncing','current','stale','failed','unsupported','disabled')),
  last_attempt_at TIMESTAMPTZ,
  last_success_at TIMESTAMPTZ,
  last_error_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE contract_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  contract_source_id UUID NOT NULL REFERENCES contract_sources(id) ON DELETE CASCADE,
  source_revision TEXT,
  dialect TEXT NOT NULL,
  raw_sha256 CHAR(64) NOT NULL,
  canonical_sha256 CHAR(64) NOT NULL,
  canonicalizer_version TEXT NOT NULL,
  parser_version TEXT NOT NULL,
  validation_status TEXT NOT NULL CHECK (validation_status IN ('valid','invalid','unsupported')),
  object_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (contract_source_id, canonical_sha256)
);

CREATE TABLE contract_changes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  contract_source_id UUID NOT NULL REFERENCES contract_sources(id) ON DELETE CASCADE,
  base_version_id UUID NOT NULL REFERENCES contract_versions(id) ON DELETE CASCADE,
  candidate_version_id UUID NOT NULL REFERENCES contract_versions(id) ON DELETE CASCADE,
  stable_change_key TEXT NOT NULL,
  rule_id TEXT NOT NULL,
  rule_version TEXT NOT NULL,
  change_kind TEXT NOT NULL,
  structural_severity TEXT NOT NULL CHECK (structural_severity IN ('critical','high','medium','low','info')),
  operation_id TEXT,
  http_method TEXT,
  api_path TEXT,
  json_pointer TEXT NOT NULL,
  old_value JSONB,
  new_value JSONB,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, stable_change_key)
);

CREATE TABLE analysis_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  base_contract_version_id UUID NOT NULL REFERENCES contract_versions(id) ON DELETE CASCADE,
  candidate_contract_version_id UUID NOT NULL REFERENCES contract_versions(id) ON DELETE CASCADE,
  commit_sha CHAR(40),
  analyzer_version TEXT NOT NULL,
  compiler_api_version TEXT,
  status TEXT NOT NULL CHECK (status IN ('queued','running','succeeded','failed','cancelled','timed_out')),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  error_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE analysis_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  analysis_run_id UUID NOT NULL REFERENCES analysis_runs(id) ON DELETE CASCADE,
  report_schema_version INTEGER NOT NULL,
  report_sha256 CHAR(64) NOT NULL,
  artifact_key TEXT,
  status TEXT NOT NULL CHECK (status IN ('received','validating','accepted','rejected')),
  source_workflow_path TEXT,
  source_commit_sha CHAR(40),
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  validated_at TIMESTAMPTZ,
  validation_error_code TEXT,
  UNIQUE (analysis_run_id, report_sha256)
);

CREATE TABLE evidence_nodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  analysis_run_id UUID NOT NULL REFERENCES analysis_runs(id) ON DELETE CASCADE,
  node_type TEXT NOT NULL,
  stable_key TEXT NOT NULL,
  attributes JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (analysis_run_id, stable_key)
);

CREATE TABLE evidence_edges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  analysis_run_id UUID NOT NULL REFERENCES analysis_runs(id) ON DELETE CASCADE,
  from_node_id UUID NOT NULL REFERENCES evidence_nodes(id) ON DELETE CASCADE,
  to_node_id UUID NOT NULL REFERENCES evidence_nodes(id) ON DELETE CASCADE,
  edge_type TEXT NOT NULL,
  confidence TEXT NOT NULL CHECK (confidence IN ('confirmed','probable','uncertain','unsupported')),
  evidence JSONB NOT NULL,
  stable_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (analysis_run_id, stable_key),
  CHECK (from_node_id <> to_node_id)
);

CREATE TABLE impact_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  change_id UUID NOT NULL REFERENCES contract_changes(id) ON DELETE CASCADE,
  analysis_run_id UUID NOT NULL REFERENCES analysis_runs(id) ON DELETE CASCADE,
  application_impact TEXT NOT NULL CHECK (application_impact IN ('confirmed','probable','uncertain','none_observed','unsupported')),
  confidence TEXT NOT NULL CHECK (confidence IN ('confirmed','probable','uncertain','unsupported')),
  evidence_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  limitations JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (change_id, analysis_run_id)
);

CREATE TABLE test_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  analysis_run_id UUID NOT NULL REFERENCES analysis_runs(id) ON DELETE CASCADE,
  source_path TEXT,
  source_line INTEGER,
  test_framework TEXT,
  test_name TEXT,
  linked_symbol_key TEXT,
  confidence TEXT NOT NULL CHECK (confidence IN ('confirmed','probable','uncertain','unsupported')),
  evidence JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE migration_proposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  change_id UUID NOT NULL REFERENCES contract_changes(id) ON DELETE CASCADE,
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  analysis_run_id UUID NOT NULL REFERENCES analysis_runs(id) ON DELETE CASCADE,
  base_commit_sha CHAR(40) NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('requested','generating','proposed','blocked','failed','approved_for_pr','rejected','expired')),
  provider TEXT,
  model_id TEXT,
  prompt_version TEXT,
  proposal JSONB,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE migration_patches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  migration_proposal_id UUID NOT NULL REFERENCES migration_proposals(id) ON DELETE CASCADE,
  patch_sha256 CHAR(64) NOT NULL,
  changed_paths JSONB NOT NULL,
  validation_status TEXT NOT NULL CHECK (validation_status IN ('pending','valid','rejected','failed')),
  artifact_key TEXT,
  preimage_hashes JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE pull_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  migration_proposal_id UUID NOT NULL REFERENCES migration_proposals(id) ON DELETE CASCADE,
  github_repository_id BIGINT NOT NULL,
  pr_number INTEGER NOT NULL,
  html_url TEXT NOT NULL,
  head_sha CHAR(40),
  base_sha CHAR(40),
  state TEXT NOT NULL CHECK (state IN ('open_draft','open_ready','merged','closed','creation_failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (github_repository_id, pr_number),
  UNIQUE (migration_proposal_id)
);

CREATE TABLE verification_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  pull_request_id UUID NOT NULL REFERENCES pull_requests(id) ON DELETE CASCADE,
  tested_commit_sha CHAR(40) NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('queued','running','passed','failed','incomplete','cancelled','timed_out','stale_commit')),
  workflow_run_id BIGINT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  source_event_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (pull_request_id, tested_commit_sha, workflow_run_id)
);

CREATE TABLE verification_checks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  verification_run_id UUID NOT NULL REFERENCES verification_runs(id) ON DELETE CASCADE,
  external_check_id TEXT NOT NULL,
  name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('queued','in_progress','completed','skipped','cancelled')),
  conclusion TEXT CHECK (conclusion IN ('success','failure','neutral','cancelled','skipped','timed_out','action_required','stale')),
  details_url TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  UNIQUE (verification_run_id, external_check_id)
);

CREATE TABLE policy_sets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  config JSONB NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, name, version)
);

CREATE TABLE webhook_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  github_delivery_id TEXT NOT NULL UNIQUE,
  event_name TEXT NOT NULL,
  installation_id BIGINT,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  signature_valid BOOLEAN NOT NULL,
  processing_status TEXT NOT NULL CHECK (processing_status IN ('received','queued','processed','duplicate','failed')),
  payload_sha256 CHAR(64) NOT NULL,
  error_code TEXT
);

CREATE TABLE outbox_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  schema_version INTEGER NOT NULL DEFAULT 1,
  payload JSONB NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  correlation_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at TIMESTAMPTZ,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error_code TEXT
);

CREATE TABLE audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  actor_type TEXT NOT NULL CHECK (actor_type IN ('user','system','github_app','machine')),
  action TEXT NOT NULL,
  object_type TEXT NOT NULL,
  object_id TEXT NOT NULL,
  correlation_id TEXT NOT NULL,
  details_redacted JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE idempotency_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  scope TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  request_hash CHAR(64) NOT NULL,
  response_status INTEGER,
  response_body JSONB,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, scope, idempotency_key)
);

CREATE INDEX idx_memberships_user ON memberships(user_id);
CREATE INDEX idx_repositories_org_status ON repositories(organization_id, status);
CREATE INDEX idx_integrations_org ON integrations(organization_id, created_at DESC);
CREATE INDEX idx_sources_org_status ON contract_sources(organization_id, status);
CREATE INDEX idx_contract_versions_source_created ON contract_versions(contract_source_id, created_at DESC);
CREATE INDEX idx_changes_org_detected ON contract_changes(organization_id, detected_at DESC);
CREATE INDEX idx_changes_org_severity ON contract_changes(organization_id, structural_severity, detected_at DESC);
CREATE INDEX idx_analysis_repo_created ON analysis_runs(repository_id, created_at DESC);
CREATE INDEX idx_analysis_reports_run ON analysis_reports(analysis_run_id, received_at DESC);
CREATE INDEX idx_trusted_workflows_org_repo ON trusted_workflows(organization_id, repository_id, active);
CREATE INDEX idx_evidence_nodes_run_type ON evidence_nodes(analysis_run_id, node_type);
CREATE INDEX idx_evidence_edges_from ON evidence_edges(analysis_run_id, from_node_id);
CREATE INDEX idx_evidence_edges_to ON evidence_edges(analysis_run_id, to_node_id);
CREATE INDEX idx_impacts_org_confidence ON impact_records(organization_id, confidence, created_at DESC);
CREATE INDEX idx_migrations_org_status ON migration_proposals(organization_id, status, created_at DESC);
CREATE INDEX idx_verification_pr_sha ON verification_runs(pull_request_id, tested_commit_sha);
CREATE INDEX idx_outbox_pending ON outbox_events(created_at) WHERE published_at IS NULL;
CREATE INDEX idx_audit_org_created ON audit_events(organization_id, created_at DESC);
CREATE INDEX idx_idempotency_expiry ON idempotency_keys(expires_at);
