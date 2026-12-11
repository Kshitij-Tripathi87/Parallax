BEGIN;

CREATE ROLE parallax_graph_test NOLOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT;
GRANT USAGE ON SCHEMA public TO parallax_graph_test;
GRANT SELECT, INSERT ON graph_snapshots, graph_nodes, graph_edges, evidence_provenance TO parallax_graph_test;
GRANT UPDATE (state) ON graph_snapshots TO parallax_graph_test;
GRANT SELECT, INSERT ON graph_node_provenance TO parallax_graph_test;

INSERT INTO organizations (id, name, slug) VALUES
  ('10000000-0000-4000-8000-000000000001', 'Graph A', 'graph-a'),
  ('10000000-0000-4000-8000-000000000002', 'Graph B', 'graph-b');

DO $$
DECLARE
  tenant UUID;
  installation UUID;
  repo UUID;
  integration UUID;
  source UUID;
  version UUID;
  run UUID;
  snapshot UUID;
  provider_id BIGINT := 1;
BEGIN
  FOR tenant IN SELECT id FROM organizations WHERE slug IN ('graph-a', 'graph-b') ORDER BY slug LOOP
    INSERT INTO github_installations (organization_id, github_installation_id, account_login, account_type, status)
      VALUES (tenant, provider_id, 'graph', 'Organization', 'active') RETURNING id INTO installation;
    INSERT INTO repositories (organization_id, installation_id, github_repository_id, owner_login, name, full_name)
      VALUES (tenant, installation, provider_id, 'graph', 'fixture', 'graph/fixture') RETURNING id INTO repo;
    INSERT INTO integrations (organization_id, provider_key, display_name, status)
      VALUES (tenant, 'graph', 'Graph', 'active') RETURNING id INTO integration;
    INSERT INTO contract_sources (organization_id, integration_id, source_type, display_name, status)
      VALUES (tenant, integration, 'upload', 'Graph', 'current') RETURNING id INTO source;
    INSERT INTO contract_versions (organization_id, contract_source_id, dialect, raw_sha256, canonical_sha256,
      canonicalizer_version, parser_version, validation_status)
      VALUES (tenant, source, '3.0.3', repeat('a',64), repeat('b',64), '1', '1', 'valid') RETURNING id INTO version;
    INSERT INTO analysis_runs (organization_id, repository_id, base_contract_version_id, candidate_contract_version_id,
      commit_sha, analyzer_version, status)
      VALUES (tenant, repo, version, version, repeat('c',40), '1', 'succeeded') RETURNING id INTO run;
    INSERT INTO graph_snapshots (organization_id, repository_id, analysis_run_id, contract_version_id,
      commit_sha, contract_digest, graph_digest, schema_version, builder_version, node_count, edge_count, provenance_count)
      VALUES (tenant, repo, run, version, repeat('c',40), repeat('b',64), 'sha256:' || repeat('d',64),
        1, '1', 1, 0, 1) RETURNING id INTO snapshot;
    INSERT INTO graph_nodes (organization_id, snapshot_id, node_id, node_type, attributes)
      VALUES (tenant, snapshot, 'sha256:' || repeat(provider_id::text,64), 'contract_operation', '{}');
    INSERT INTO evidence_provenance (organization_id, snapshot_id, provenance_id, evidence_class, metadata)
      VALUES (tenant, snapshot, 'sha256:' || repeat('e',64), 'contract_parser', '{}');
    provider_id := provider_id + 1;
  END LOOP;
END
$$;

SET LOCAL ROLE parallax_graph_test;
DO $$
DECLARE own_snapshot graph_snapshots%ROWTYPE;
BEGIN
  IF EXISTS (SELECT FROM graph_snapshots) THEN
    RAISE EXCEPTION 'Graph snapshot is visible without tenant context';
  END IF;
  PERFORM set_config('app.current_organization_id', '10000000-0000-4000-8000-000000000001', true);
  SELECT * INTO STRICT own_snapshot FROM graph_snapshots;
  IF (SELECT count(*) FROM graph_nodes) <> 1 OR (SELECT count(*) FROM evidence_provenance) <> 1 THEN
    RAISE EXCEPTION 'Graph children are not isolated';
  END IF;
  BEGIN
    INSERT INTO graph_nodes (organization_id, snapshot_id, node_id, node_type, attributes)
      VALUES ('10000000-0000-4000-8000-000000000002', own_snapshot.id, 'sha256:' || repeat('a',64), 'contract_change', '{}');
    RAISE EXCEPTION 'Graph tenant write was accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO graph_edges (organization_id, snapshot_id, edge_id, source_node_id, target_node_id, edge_type, confidence, provenance_id)
      VALUES (own_snapshot.organization_id, own_snapshot.id, 'sha256:' || repeat('f',64),
        'sha256:' || repeat('1',64), 'sha256:' || repeat('2',64), 'CHANGED_IN', 'probable', 'sha256:' || repeat('e',64));
    RAISE EXCEPTION 'Graph edge crossed snapshot scope';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO graph_snapshots (organization_id, repository_id, analysis_run_id, contract_version_id,
      commit_sha, contract_digest, graph_digest, schema_version, builder_version, node_count, edge_count, provenance_count)
      VALUES (own_snapshot.organization_id, own_snapshot.repository_id, own_snapshot.analysis_run_id, own_snapshot.contract_version_id,
        repeat('f',40), own_snapshot.contract_digest, 'sha256:' || repeat('b',64), 1, '1', 0, 0, 0);
    RAISE EXCEPTION 'Graph accepted a different commit from its run';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    UPDATE graph_snapshots SET state = 'finalized' WHERE id = own_snapshot.id;
    RAISE EXCEPTION 'Graph finalized before its node had provenance';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  INSERT INTO graph_node_provenance (organization_id, snapshot_id, node_id, provenance_id)
    VALUES (own_snapshot.organization_id, own_snapshot.id, 'sha256:' || repeat('1',64), 'sha256:' || repeat('e',64));
  UPDATE graph_snapshots SET state = 'finalized' WHERE id = own_snapshot.id;
  IF NOT FOUND OR NOT EXISTS (SELECT FROM graph_snapshots WHERE state = 'finalized') THEN
    RAISE EXCEPTION 'Complete graph failed to finalize';
  END IF;
  BEGIN
    INSERT INTO graph_nodes (organization_id, snapshot_id, node_id, node_type, attributes)
      VALUES (own_snapshot.organization_id, own_snapshot.id, 'sha256:' || repeat('f',64), 'contract_change', '{}');
    RAISE EXCEPTION 'Finalized graph accepted a new node';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END
$$;
ROLLBACK;
