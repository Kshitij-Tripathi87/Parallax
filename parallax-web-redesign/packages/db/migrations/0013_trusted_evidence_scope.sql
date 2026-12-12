BEGIN;

-- A trusted workflow owns the expected scan scope; the report cannot broaden it.
ALTER TABLE trusted_workflows
  ADD COLUMN expected_include_roots TEXT[],
  ADD COLUMN expected_exclude_roots TEXT[],
  ADD COLUMN allowed_languages TEXT[],
  ADD COLUMN required_limitations TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN expected_max_files INTEGER,
  ADD COLUMN expected_max_file_bytes INTEGER,
  ADD COLUMN expected_max_total_bytes INTEGER,
  ADD COLUMN expected_analyzer_name VARCHAR(160),
  ADD COLUMN expected_analyzer_version VARCHAR(160),
  ADD COLUMN expected_adapter_name VARCHAR(160),
  ADD COLUMN expected_adapter_version VARCHAR(160);

ALTER TABLE trusted_workflows
  ADD CONSTRAINT trusted_workflows_include_roots_valid CHECK (
    expected_include_roots IS NULL OR
    (cardinality(expected_include_roots) BETWEEN 1 AND 128 AND
      array_position(expected_include_roots, NULL::text) IS NULL AND
      array_position(expected_include_roots, '') IS NULL)
  ),
  ADD CONSTRAINT trusted_workflows_exclude_roots_valid CHECK (
    expected_exclude_roots IS NULL OR
    (cardinality(expected_exclude_roots) <= 128 AND
      array_position(expected_exclude_roots, NULL::text) IS NULL AND
      array_position(expected_exclude_roots, '') IS NULL)
  ),
  ADD CONSTRAINT trusted_workflows_languages_valid CHECK (
    allowed_languages IS NULL OR
    (cardinality(allowed_languages) BETWEEN 1 AND 16 AND
      array_position(allowed_languages, NULL::text) IS NULL AND
      array_position(allowed_languages, '') IS NULL)
  ),
  ADD CONSTRAINT trusted_workflows_required_limitations_valid CHECK (
    cardinality(required_limitations) <= 128 AND
    array_position(required_limitations, NULL::text) IS NULL AND
    array_position(required_limitations, '') IS NULL
  ),
  ADD CONSTRAINT trusted_workflows_max_files_valid CHECK (
    expected_max_files IS NULL OR expected_max_files BETWEEN 1 AND 200000
  ),
  ADD CONSTRAINT trusted_workflows_max_file_bytes_valid CHECK (
    expected_max_file_bytes IS NULL OR expected_max_file_bytes BETWEEN 1 AND 10485760
  ),
  ADD CONSTRAINT trusted_workflows_max_total_bytes_valid CHECK (
    expected_max_total_bytes IS NULL OR expected_max_total_bytes BETWEEN 1 AND 1073741824
  ),
  ADD CONSTRAINT trusted_workflows_analyzer_name_valid CHECK (
    expected_analyzer_name IS NULL OR expected_analyzer_name ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}
    expected_adapter_name IS NULL OR expected_adapter_name ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$'
  ),
  ADD CONSTRAINT trusted_workflows_adapter_version_valid CHECK (
    expected_adapter_version IS NULL OR expected_adapter_version ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$'
  );

COMMIT;

  ),
  ADD CONSTRAINT trusted_workflows_analyzer_version_valid CHECK (
    expected_analyzer_version IS NULL OR expected_analyzer_version ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}
    expected_adapter_name IS NULL OR expected_adapter_name ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$'
  ),
  ADD CONSTRAINT trusted_workflows_adapter_version_valid CHECK (
    expected_adapter_version IS NULL OR expected_adapter_version ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$'
  );

COMMIT;

  ),
  ADD CONSTRAINT trusted_workflows_adapter_name_valid CHECK (
    expected_adapter_name IS NULL OR expected_adapter_name ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$'
  ),
  ADD CONSTRAINT trusted_workflows_adapter_version_valid CHECK (
    expected_adapter_version IS NULL OR expected_adapter_version ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$'
  );

COMMIT;
