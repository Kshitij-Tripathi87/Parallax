BEGIN;
GRANT USAGE ON SCHEMA public TO :"retention_role";
GRANT SELECT ON policy_sets,graph_snapshots,ci_report_intake,ci_graph_promotions TO :"retention_role";
GRANT DELETE ON graph_snapshots TO :"retention_role";
GRANT UPDATE (report) ON ci_report_intake TO :"retention_role";
GRANT UPDATE (state,reason_code,snapshot_id,updated_at) ON ci_graph_promotions TO :"retention_role";
GRANT INSERT ON audit_events TO :"retention_role";
GRANT EXECUTE ON FUNCTION expire_evidence_graphs(INTEGER) TO :"retention_role";
COMMIT;
