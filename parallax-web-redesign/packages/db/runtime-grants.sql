-- Run as migration administrator after 0006 with an existing non-owner,
-- NOBYPASSRLS login role: psql -v api_role=parallax_api -f runtime-grants.sql
-- Credential creation and rotation belong to the deployment identity system.
BEGIN;
GRANT USAGE ON SCHEMA public TO :"api_role";
GRANT SELECT ON organizations, github_installations, repositories, trusted_workflows,
  memberships, repository_read_grants, graph_snapshots, graph_nodes, graph_node_provenance,
  graph_edges, evidence_provenance, impact_assessments, impact_evidence_links,
  contract_changes, contract_sources, repository_integration_mappings TO :"api_role";
-- The API uses intake metadata for idempotency only. The worker alone reads report.
REVOKE SELECT ON ci_report_intake FROM :"api_role";
GRANT SELECT (organization_id, repository_id, trusted_workflow_id, id, analysis_run_id,
  contract_version_id, commit_sha, contract_digest, run_id, run_attempt, report_id,
  idempotency_key, request_digest) ON ci_report_intake TO :"api_role";
GRANT INSERT ON ci_report_intake, audit_events, outbox_events TO :"api_role";
GRANT EXECUTE ON FUNCTION lookup_console_session(CHAR(64)) TO :"api_role";
GRANT EXECUTE ON FUNCTION create_console_session(TEXT,TEXT,CHAR(64)) TO :"api_role";
GRANT SELECT ON policy_sets, ai_explanation_jobs TO :"api_role";
GRANT INSERT ON ai_explanation_jobs TO :"api_role";
COMMIT;
