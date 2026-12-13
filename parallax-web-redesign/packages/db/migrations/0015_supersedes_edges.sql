BEGIN;

ALTER TABLE graph_edges
  DROP CONSTRAINT graph_edges_edge_type_check,
  ADD CONSTRAINT graph_edges_edge_type_check
    CHECK (edge_type IN (
      'CONTAINS','CHANGED_IN','MAPS_TO','RETURNS_TYPE','USES','REFERENCES',
      'DERIVED_FROM','ANALYZED_AT','COVERED_BY','VERIFIED_BY','SUPERSEDES'
    ));

COMMIT;
