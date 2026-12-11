-- Cross-tenant and same-run relational integrity guards.
-- Apply after 0001_core.sql on a clean staging database and run integration tests.
-- Every composite FK uses ON DELETE CASCADE to match the lifecycle of its base FK.

-- Unique keys required as composite FK targets.
ALTER TABLE github_installations ADD CONSTRAINT uq_github_installations_id_org UNIQUE (id, organization_id);
ALTER TABLE repositories ADD CONSTRAINT uq_repositories_id_org UNIQUE (id, organization_id);
ALTER TABLE integrations ADD CONSTRAINT uq_integrations_id_org UNIQUE (id, organization_id);
ALTER TABLE contract_sources ADD CONSTRAINT uq_contract_sources_id_org UNIQUE (id, organization_id);
ALTER TABLE contract_versions ADD CONSTRAINT uq_contract_versions_id_org UNIQUE (id, organization_id);
ALTER TABLE analysis_runs ADD CONSTRAINT uq_analysis_runs_id_org UNIQUE (id, organization_id);
ALTER TABLE analysis_reports ADD CONSTRAINT uq_analysis_reports_id_org UNIQUE (id, organization_id);
ALTER TABLE trusted_workflows ADD CONSTRAINT uq_trusted_workflows_id_org UNIQUE (id, organization_id);
ALTER TABLE evidence_nodes ADD CONSTRAINT uq_evidence_nodes_id_org UNIQUE (id, organization_id);
ALTER TABLE evidence_nodes ADD CONSTRAINT uq_evidence_nodes_id_run_org UNIQUE (id, analysis_run_id, organization_id);
ALTER TABLE evidence_edges ADD CONSTRAINT uq_evidence_edges_id_org UNIQUE (id, organization_id);
ALTER TABLE contract_changes ADD CONSTRAINT uq_contract_changes_id_org UNIQUE (id, organization_id);
ALTER TABLE migration_proposals ADD CONSTRAINT uq_migration_proposals_id_org UNIQUE (id, organization_id);
ALTER TABLE migration_patches ADD CONSTRAINT uq_migration_patches_id_org UNIQUE (id, organization_id);
ALTER TABLE pull_requests ADD CONSTRAINT uq_pull_requests_id_org UNIQUE (id, organization_id);
ALTER TABLE verification_runs ADD CONSTRAINT uq_verification_runs_id_org UNIQUE (id, organization_id);

-- Tenant ownership: child and parent must have the same organization_id.
ALTER TABLE repositories ADD CONSTRAINT fk_repositories_installation_org
  FOREIGN KEY (installation_id, organization_id)
  REFERENCES github_installations(id, organization_id) ON DELETE CASCADE;
ALTER TABLE repository_integration_mappings ADD CONSTRAINT fk_mapping_repository_org
  FOREIGN KEY (repository_id, organization_id)
  REFERENCES repositories(id, organization_id) ON DELETE CASCADE;
ALTER TABLE repository_integration_mappings ADD CONSTRAINT fk_mapping_integration_org
  FOREIGN KEY (integration_id, organization_id)
  REFERENCES integrations(id, organization_id) ON DELETE CASCADE;
ALTER TABLE contract_sources ADD CONSTRAINT fk_contract_source_integration_org
  FOREIGN KEY (integration_id, organization_id)
  REFERENCES integrations(id, organization_id) ON DELETE CASCADE;
ALTER TABLE contract_versions ADD CONSTRAINT fk_contract_version_source_org
  FOREIGN KEY (contract_source_id, organization_id)
  REFERENCES contract_sources(id, organization_id) ON DELETE CASCADE;
ALTER TABLE contract_changes ADD CONSTRAINT fk_change_source_org
  FOREIGN KEY (contract_source_id, organization_id)
  REFERENCES contract_sources(id, organization_id) ON DELETE CASCADE;
ALTER TABLE contract_changes ADD CONSTRAINT fk_change_base_version_org
  FOREIGN KEY (base_version_id, organization_id)
  REFERENCES contract_versions(id, organization_id) ON DELETE CASCADE;
ALTER TABLE contract_changes ADD CONSTRAINT fk_change_candidate_version_org
  FOREIGN KEY (candidate_version_id, organization_id)
  REFERENCES contract_versions(id, organization_id) ON DELETE CASCADE;
ALTER TABLE analysis_runs ADD CONSTRAINT fk_analysis_repository_org
  FOREIGN KEY (repository_id, organization_id)
  REFERENCES repositories(id, organization_id) ON DELETE CASCADE;
ALTER TABLE analysis_runs ADD CONSTRAINT fk_analysis_base_version_org
  FOREIGN KEY (base_contract_version_id, organization_id)
  REFERENCES contract_versions(id, organization_id) ON DELETE CASCADE;
ALTER TABLE analysis_runs ADD CONSTRAINT fk_analysis_candidate_version_org
  FOREIGN KEY (candidate_contract_version_id, organization_id)
  REFERENCES contract_versions(id, organization_id) ON DELETE CASCADE;
ALTER TABLE analysis_reports ADD CONSTRAINT fk_analysis_reports_run_org
  FOREIGN KEY (analysis_run_id, organization_id)
  REFERENCES analysis_runs(id, organization_id) ON DELETE CASCADE;
ALTER TABLE trusted_workflows ADD CONSTRAINT fk_trusted_workflow_repository_org
  FOREIGN KEY (repository_id, organization_id)
  REFERENCES repositories(id, organization_id) ON DELETE CASCADE;
ALTER TABLE evidence_nodes ADD CONSTRAINT fk_evidence_nodes_analysis_org
  FOREIGN KEY (analysis_run_id, organization_id)
  REFERENCES analysis_runs(id, organization_id) ON DELETE CASCADE;
ALTER TABLE evidence_edges ADD CONSTRAINT fk_evidence_edges_analysis_org
  FOREIGN KEY (analysis_run_id, organization_id)
  REFERENCES analysis_runs(id, organization_id) ON DELETE CASCADE;
ALTER TABLE impact_records ADD CONSTRAINT fk_impact_change_org
  FOREIGN KEY (change_id, organization_id)
  REFERENCES contract_changes(id, organization_id) ON DELETE CASCADE;
ALTER TABLE impact_records ADD CONSTRAINT fk_impact_analysis_org
  FOREIGN KEY (analysis_run_id, organization_id)
  REFERENCES analysis_runs(id, organization_id) ON DELETE CASCADE;
ALTER TABLE test_evidence ADD CONSTRAINT fk_test_evidence_analysis_org
  FOREIGN KEY (analysis_run_id, organization_id)
  REFERENCES analysis_runs(id, organization_id) ON DELETE CASCADE;
ALTER TABLE migration_proposals ADD CONSTRAINT fk_migration_change_org
  FOREIGN KEY (change_id, organization_id)
  REFERENCES contract_changes(id, organization_id) ON DELETE CASCADE;
ALTER TABLE migration_proposals ADD CONSTRAINT fk_migration_repository_org
  FOREIGN KEY (repository_id, organization_id)
  REFERENCES repositories(id, organization_id) ON DELETE CASCADE;
ALTER TABLE migration_proposals ADD CONSTRAINT fk_migration_analysis_org
  FOREIGN KEY (analysis_run_id, organization_id)
  REFERENCES analysis_runs(id, organization_id) ON DELETE CASCADE;
ALTER TABLE migration_patches ADD CONSTRAINT fk_patch_proposal_org
  FOREIGN KEY (migration_proposal_id, organization_id)
  REFERENCES migration_proposals(id, organization_id) ON DELETE CASCADE;
ALTER TABLE pull_requests ADD CONSTRAINT fk_pr_migration_org
  FOREIGN KEY (migration_proposal_id, organization_id)
  REFERENCES migration_proposals(id, organization_id) ON DELETE CASCADE;
ALTER TABLE verification_runs ADD CONSTRAINT fk_verification_pr_org
  FOREIGN KEY (pull_request_id, organization_id)
  REFERENCES pull_requests(id, organization_id) ON DELETE CASCADE;
ALTER TABLE verification_checks ADD CONSTRAINT fk_check_verification_org
  FOREIGN KEY (verification_run_id, organization_id)
  REFERENCES verification_runs(id, organization_id) ON DELETE CASCADE;

-- Stronger same-run constraints: graph edges cannot connect evidence from different
-- analysis runs even when both nodes belong to the same tenant.
ALTER TABLE evidence_edges ADD CONSTRAINT fk_evidence_edges_from_run_org
  FOREIGN KEY (from_node_id, analysis_run_id, organization_id)
  REFERENCES evidence_nodes(id, analysis_run_id, organization_id) ON DELETE CASCADE;
ALTER TABLE evidence_edges ADD CONSTRAINT fk_evidence_edges_to_run_org
  FOREIGN KEY (to_node_id, analysis_run_id, organization_id)
  REFERENCES evidence_nodes(id, analysis_run_id, organization_id) ON DELETE CASCADE;

