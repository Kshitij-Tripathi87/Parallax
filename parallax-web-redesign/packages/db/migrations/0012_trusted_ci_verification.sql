BEGIN;

-- Required CI checks are configured by the trusted workflow owner, not by the
-- submitted graph. An empty list preserves discovery-only behavior.
ALTER TABLE trusted_workflows
  ADD COLUMN required_checks TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD CONSTRAINT trusted_workflows_required_checks_limit
    CHECK (cardinality(required_checks) <= 100);

ALTER TABLE evidence_provenance
  DROP CONSTRAINT evidence_provenance_evidence_class_check,
  ADD CONSTRAINT evidence_provenance_evidence_class_check
    CHECK (evidence_class IN
      ('compiler_symbol','adapter_rule','contract_parser','source_location','test_reference',
       'user_assertion','heuristic','fixture','ci_verification'));

COMMIT;
