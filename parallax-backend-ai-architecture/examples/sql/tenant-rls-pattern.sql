-- Illustrative pattern only. Validate against the final schema and migration roles.
-- Runtime application role must not own tables and must not have BYPASSRLS.

CREATE TABLE organizations (
  id uuid PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE integrations (
  id uuid NOT NULL,
  organization_id uuid NOT NULL REFERENCES organizations(id),
  provider_id uuid NOT NULL,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id, organization_id)
);

ALTER TABLE integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE integrations FORCE ROW LEVEL SECURITY;

CREATE POLICY integrations_tenant_isolation
ON integrations
USING (organization_id = current_setting('app.organization_id', true)::uuid)
WITH CHECK (organization_id = current_setting('app.organization_id', true)::uuid);

-- Application opens a transaction and sets tenant context transaction-locally:
-- SELECT set_config('app.organization_id', $1, true);
-- Then executes tenant-scoped statements. Context resets automatically at commit/rollback.

-- Example same-tenant composite reference:
CREATE TABLE contract_sources (
  id uuid NOT NULL,
  organization_id uuid NOT NULL,
  integration_id uuid NOT NULL,
  PRIMARY KEY (id, organization_id),
  FOREIGN KEY (integration_id, organization_id)
    REFERENCES integrations(id, organization_id)
);

ALTER TABLE contract_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE contract_sources FORCE ROW LEVEL SECURITY;
CREATE POLICY contract_sources_tenant_isolation
ON contract_sources
USING (organization_id = current_setting('app.organization_id', true)::uuid)
WITH CHECK (organization_id = current_setting('app.organization_id', true)::uuid);

-- Do not run application traffic as the migration owner. Do not use a BYPASSRLS role.
-- Test cross-tenant reads/writes using the actual runtime role and pooled connections.
