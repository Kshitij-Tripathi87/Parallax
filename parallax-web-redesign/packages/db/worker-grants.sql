-- Run as a migration administrator after 0009 with a separate non-owner login.
-- pg-boss's own schema and queue privileges are provisioned separately.
BEGIN;
GRANT USAGE ON SCHEMA public TO :"worker_role";
GRANT EXECUTE ON FUNCTION lease_evidence_outbox(INTEGER),complete_evidence_outbox(UUID,TEXT) TO :"worker_role";
GRANT SELECT ON ci_report_intake,ci_graph_reviews,ci_graph_promotions,trusted_workflows,repositories,github_installations,
  analysis_runs,contract_changes,graph_snapshots,graph_nodes,graph_node_provenance,graph_edges,evidence_provenance,
  impact_assessments,impact_evidence_links,policy_sets,repository_read_grants,ai_explanation_jobs TO :"worker_role";
GRANT INSERT ON ci_graph_promotions,graph_snapshots,graph_nodes,graph_node_provenance,graph_edges,
  evidence_provenance,impact_assessments,impact_evidence_links TO :"worker_role";
GRANT UPDATE (state) ON graph_snapshots TO :"worker_role";
GRANT UPDATE (state,reason_code,snapshot_id,updated_at) ON ci_graph_promotions TO :"worker_role";
GRANT UPDATE (state,started_at,finished_at,outcome) ON ai_explanation_jobs TO :"worker_role";
COMMIT;
