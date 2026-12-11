-- v2.1 evidence snapshots are additive. Legacy evidence tables remain readable.
BEGIN;

ALTER TABLE analysis_runs ADD CONSTRAINT uq_analysis_run_graph_scope
  UNIQUE (organization_id, repository_id, id, candidate_contract_version_id, commit_sha);
ALTER TABLE contract_versions ADD CONSTRAINT uq_contract_version_graph_digest
  UNIQUE (organization_id, id, canonical_sha256);

CREATE TABLE graph_snapshots (
  organization_id UUID NOT NULL,
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  repository_id UUID NOT NULL,
  analysis_run_id UUID NOT NULL,
  contract_version_id UUID NOT NULL,
  commit_sha CHAR(40) NOT NULL CHECK (commit_sha ~ '^[a-f0-9]{40}$'),
  contract_digest CHAR(64) NOT NULL CHECK (contract_digest ~ '^[a-f0-9]{64}$'),
  graph_digest TEXT NOT NULL CHECK (graph_digest ~ '^sha256:[a-f0-9]{64}$'),
  schema_version INTEGER NOT NULL CHECK (schema_version = 1),
  builder_version VARCHAR(160) NOT NULL,
  state TEXT NOT NULL DEFAULT 'building' CHECK (state IN ('building','finalized','rejected')),
  node_count INTEGER NOT NULL CHECK (node_count BETWEEN 0 AND 10000),
  edge_count INTEGER NOT NULL CHECK (edge_count BETWEEN 0 AND 25000),
  provenance_count INTEGER NOT NULL CHECK (provenance_count BETWEEN 0 AND 35000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, analysis_run_id, graph_digest),
  FOREIGN KEY (organization_id, repository_id, analysis_run_id, contract_version_id, commit_sha)
    REFERENCES analysis_runs (organization_id, repository_id, id, candidate_contract_version_id, commit_sha) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, contract_version_id, contract_digest)
    REFERENCES contract_versions (organization_id, id, canonical_sha256) ON DELETE CASCADE
);

CREATE TABLE evidence_provenance (
  organization_id UUID NOT NULL,
  snapshot_id UUID NOT NULL,
  provenance_id TEXT NOT NULL CHECK (provenance_id ~ '^sha256:[a-f0-9]{64}$'),
  evidence_class TEXT NOT NULL CHECK (evidence_class IN
    ('compiler_symbol','adapter_rule','contract_parser','source_location','test_reference','user_assertion','heuristic')),
  metadata JSONB NOT NULL CHECK (jsonb_typeof(metadata) = 'object' AND octet_length(metadata::text) <= 16384),
  PRIMARY KEY (organization_id, snapshot_id, provenance_id),
  FOREIGN KEY (organization_id, snapshot_id) REFERENCES graph_snapshots (organization_id, id) ON DELETE CASCADE
);

CREATE TABLE graph_nodes (
  organization_id UUID NOT NULL,
  snapshot_id UUID NOT NULL,
  node_id TEXT NOT NULL CHECK (node_id ~ '^sha256:[a-f0-9]{64}$'),
  node_type TEXT NOT NULL CHECK (node_type IN
    ('contract_version','contract_operation','contract_schema','contract_change','sdk_package','sdk_version',
     'sdk_operation','sdk_type','repository','commit','source_file','source_symbol','call_site','property_reference',
     'test_file','test_case','analysis_run','verification_check')),
  attributes JSONB NOT NULL CHECK (jsonb_typeof(attributes) = 'object' AND octet_length(attributes::text) <= 16384),
  PRIMARY KEY (organization_id, snapshot_id, node_id),
  FOREIGN KEY (organization_id, snapshot_id) REFERENCES graph_snapshots (organization_id, id) ON DELETE CASCADE
);

CREATE TABLE graph_node_provenance (
  organization_id UUID NOT NULL,
  snapshot_id UUID NOT NULL,
  node_id TEXT NOT NULL,
  provenance_id TEXT NOT NULL,
  PRIMARY KEY (organization_id, snapshot_id, node_id, provenance_id),
  FOREIGN KEY (organization_id, snapshot_id, node_id)
    REFERENCES graph_nodes (organization_id, snapshot_id, node_id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, snapshot_id, provenance_id)
    REFERENCES evidence_provenance (organization_id, snapshot_id, provenance_id) ON DELETE CASCADE
);

CREATE TABLE graph_edges (
  organization_id UUID NOT NULL,
  snapshot_id UUID NOT NULL,
  edge_id TEXT NOT NULL CHECK (edge_id ~ '^sha256:[a-f0-9]{64}$'),
  source_node_id TEXT NOT NULL,
  target_node_id TEXT NOT NULL,
  edge_type TEXT NOT NULL CHECK (edge_type IN
    ('CONTAINS','CHANGED_IN','MAPS_TO','RETURNS_TYPE','USES','REFERENCES','DERIVED_FROM','ANALYZED_AT','COVERED_BY','VERIFIED_BY')),
  confidence TEXT NOT NULL CHECK (confidence IN ('confirmed','probable','uncertain','unsupported','no_evidence')),
  provenance_id TEXT NOT NULL,
  PRIMARY KEY (organization_id, snapshot_id, edge_id),
  UNIQUE (organization_id, snapshot_id, source_node_id, edge_type, target_node_id),
  FOREIGN KEY (organization_id, snapshot_id, source_node_id)
    REFERENCES graph_nodes (organization_id, snapshot_id, node_id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, snapshot_id, target_node_id)
    REFERENCES graph_nodes (organization_id, snapshot_id, node_id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, snapshot_id, provenance_id)
    REFERENCES evidence_provenance (organization_id, snapshot_id, provenance_id) ON DELETE CASCADE
);

CREATE TABLE impact_assessments (
  organization_id UUID NOT NULL,
  snapshot_id UUID NOT NULL,
  assessment_id TEXT NOT NULL CHECK (assessment_id ~ '^sha256:[a-f0-9]{64}$'),
  change_id UUID NOT NULL,
  assessment_digest TEXT NOT NULL CHECK (assessment_digest ~ '^sha256:[a-f0-9]{64}$'),
  rule_set_version VARCHAR(160) NOT NULL,
  structural_severity TEXT NOT NULL CHECK (structural_severity IN ('breaking','potentially_breaking','non_breaking','informational','unknown')),
  source_impact_state TEXT NOT NULL CHECK (source_impact_state IN ('confirmed','probable','uncertain','unsupported','no_evidence')),
  runtime_state TEXT NOT NULL CHECK (runtime_state IN ('not_assessed','possible','observed','not_observed')),
  test_coverage_state TEXT NOT NULL CHECK (test_coverage_state IN ('not_observed','discovered','required','passed','failed','incomplete','stale','untrusted')),
  result JSONB NOT NULL CHECK (jsonb_typeof(result) = 'object' AND octet_length(result::text) <= 1048576),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, snapshot_id, assessment_id),
  UNIQUE (organization_id, snapshot_id, change_id, assessment_digest),
  FOREIGN KEY (organization_id, snapshot_id) REFERENCES graph_snapshots (organization_id, id) ON DELETE CASCADE,
  FOREIGN KEY (change_id, organization_id) REFERENCES contract_changes (id, organization_id) ON DELETE CASCADE
);

CREATE TABLE impact_evidence_links (
  organization_id UUID NOT NULL,
  snapshot_id UUID NOT NULL,
  assessment_id TEXT NOT NULL,
  provenance_id TEXT NOT NULL,
  relation_role VARCHAR(64) NOT NULL,
  PRIMARY KEY (organization_id, snapshot_id, assessment_id, provenance_id, relation_role),
  FOREIGN KEY (organization_id, snapshot_id, assessment_id)
    REFERENCES impact_assessments (organization_id, snapshot_id, assessment_id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, snapshot_id, provenance_id)
    REFERENCES evidence_provenance (organization_id, snapshot_id, provenance_id) ON DELETE CASCADE
);

CREATE INDEX graph_snapshots_repository_idx ON graph_snapshots (organization_id, repository_id, created_at DESC);
CREATE INDEX graph_nodes_type_idx ON graph_nodes (organization_id, snapshot_id, node_type);
CREATE INDEX graph_edges_target_idx ON graph_edges (organization_id, snapshot_id, target_node_id);
CREATE INDEX graph_edges_type_idx ON graph_edges (organization_id, snapshot_id, edge_type);
CREATE INDEX impact_assessments_change_idx ON impact_assessments (organization_id, change_id, created_at DESC);

CREATE FUNCTION guard_graph_snapshot_state() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.state <> 'building' THEN
      RAISE EXCEPTION 'Graph snapshots must start in building state' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF OLD.state <> 'building' OR NEW.state NOT IN ('finalized','rejected') OR
    (to_jsonb(OLD) - 'state') IS DISTINCT FROM (to_jsonb(NEW) - 'state') THEN
    RAISE EXCEPTION 'Graph snapshot transition is invalid' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.state = 'finalized' AND (
    (SELECT count(*) FROM public.graph_nodes WHERE organization_id = NEW.organization_id AND snapshot_id = NEW.id) <> NEW.node_count OR
    (SELECT count(*) FROM public.graph_edges WHERE organization_id = NEW.organization_id AND snapshot_id = NEW.id) <> NEW.edge_count OR
    (SELECT count(*) FROM public.evidence_provenance WHERE organization_id = NEW.organization_id AND snapshot_id = NEW.id) <> NEW.provenance_count OR
    EXISTS (
      SELECT 1 FROM public.graph_nodes n
      WHERE n.organization_id = NEW.organization_id AND n.snapshot_id = NEW.id
        AND NOT EXISTS (
          SELECT 1 FROM public.graph_node_provenance p
          WHERE p.organization_id = n.organization_id AND p.snapshot_id = n.snapshot_id AND p.node_id = n.node_id
        )
    )
  ) THEN
    RAISE EXCEPTION 'Graph snapshot is incomplete' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER graph_snapshot_state_guard BEFORE INSERT OR UPDATE ON graph_snapshots
  FOR EACH ROW EXECUTE FUNCTION guard_graph_snapshot_state();

CREATE FUNCTION guard_graph_member_write() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE current_state TEXT;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    RAISE EXCEPTION 'Graph members are append-only' USING ERRCODE = 'check_violation';
  ELSIF TG_OP = 'DELETE' THEN
    SELECT state INTO current_state FROM public.graph_snapshots
      WHERE organization_id = OLD.organization_id AND id = OLD.snapshot_id FOR UPDATE;
    IF NOT FOUND OR current_state = 'building' THEN RETURN OLD; END IF;
  ELSE
    SELECT state INTO current_state FROM public.graph_snapshots
      WHERE organization_id = NEW.organization_id AND id = NEW.snapshot_id FOR UPDATE;
    -- Missing or invisible snapshots are rejected by RLS and the foreign key.
    IF NOT FOUND OR current_state = 'building' THEN RETURN NEW; END IF;
  END IF;
  RAISE EXCEPTION 'Graph snapshot members are immutable after finalization' USING ERRCODE = 'check_violation';
END $$;

DO $$
DECLARE table_name TEXT;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['graph_snapshots','evidence_provenance','graph_nodes',
    'graph_node_provenance','graph_edges','impact_assessments','impact_evidence_links'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', table_name);
    EXECUTE format($policy$
      CREATE POLICY tenant_scope ON %I
      USING (organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
      WITH CHECK (organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
    $policy$, table_name);
  END LOOP;
END $$;

DO $$
DECLARE table_name TEXT;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['evidence_provenance','graph_nodes','graph_node_provenance','graph_edges'] LOOP
    EXECUTE format('CREATE TRIGGER graph_member_write_guard BEFORE INSERT OR UPDATE OR DELETE ON %I
      FOR EACH ROW EXECUTE FUNCTION guard_graph_member_write()', table_name);
  END LOOP;
END $$;

COMMIT;
