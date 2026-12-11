-- PARALLAX RLS baseline. Apply only after roles, transaction context, and clean-DB tests are ready.
-- Runtime roles must not own tables and must not have BYPASSRLS.
-- The API/worker sets app.current_user_id and app.current_organization_id transaction-locally.
-- RLS is defense-in-depth; service authorization and parameterized SQL remain mandatory.

-- Users are global identities but each user can read only their own identity row.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE users FORCE ROW LEVEL SECURITY;
CREATE POLICY user_self_scope ON users
  USING (id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
  WITH CHECK (id = NULLIF(current_setting('app.current_user_id', true), '')::uuid);

-- A user must be able to discover all organizations to which they belong, before one
-- organization is selected. Within the active organization, authorized services may
-- inspect its membership rows. Application service must still enforce role permissions.
ALTER TABLE memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE memberships FORCE ROW LEVEL SECURITY;
CREATE POLICY membership_self_or_tenant_scope ON memberships
  USING (
    user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
    OR organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  )
  WITH CHECK (
    organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

-- Organizations are visible only when selected as the active tenant or when the
-- current authenticated user has a membership. The membership subquery is itself
-- constrained by membership_self_or_tenant_scope.
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_member_scope ON organizations
  USING (
    id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    OR EXISTS (
      SELECT 1
      FROM public.memberships m
      WHERE m.organization_id = organizations.id
        AND m.user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
    )
  )
  WITH CHECK (
    id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

-- Tenant-owned tables. Memberships and organizations are handled above because
-- identity discovery has a different access pattern.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'github_installations','repositories','trusted_workflows','integrations',
    'repository_integration_mappings','contract_sources','contract_versions',
    'contract_changes','analysis_runs','analysis_reports','evidence_nodes','evidence_edges',
    'impact_records','test_evidence','migration_proposals','migration_patches',
    'pull_requests','verification_runs','verification_checks','policy_sets',
    'audit_events','idempotency_keys'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format(
      $policy$
        CREATE POLICY tenant_scope ON %I
        USING (organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
        WITH CHECK (organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
      $policy$,
      t
    );
  END LOOP;
END $$;

-- System tables are not exposed through ordinary tenant repositories.
-- webhook_deliveries is accessed only by the webhook receiver with narrow grants.
-- outbox_events is accessed through reviewed SECURITY DEFINER functions owned by a
-- dedicated dispatcher role. That role must not receive general BYPASSRLS.

CREATE OR REPLACE FUNCTION claim_parallax_outbox(batch_size INTEGER)
RETURNS TABLE (
  id UUID,
  organization_id UUID,
  event_type TEXT,
  schema_version INTEGER,
  payload JSONB,
  idempotency_key TEXT,
  correlation_id TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  RETURN QUERY
  WITH picked AS (
    SELECT o.id
    FROM public.outbox_events o
    WHERE o.published_at IS NULL
    ORDER BY o.created_at
    FOR UPDATE SKIP LOCKED
    LIMIT LEAST(GREATEST(batch_size, 1), 100)
  )
  UPDATE public.outbox_events o
     SET attempts = attempts + 1
    FROM picked
   WHERE o.id = picked.id
  RETURNING o.id, o.organization_id, o.event_type, o.schema_version,
            o.payload, o.idempotency_key, o.correlation_id;
END;
$$;

CREATE OR REPLACE FUNCTION acknowledge_parallax_outbox(event_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE updated_count INTEGER;
BEGIN
  UPDATE public.outbox_events
     SET published_at = now(), last_error_code = NULL
   WHERE id = event_id AND published_at IS NULL;
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count = 1;
END;
$$;

REVOKE ALL ON FUNCTION claim_parallax_outbox(INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION acknowledge_parallax_outbox(UUID) FROM PUBLIC;

-- Production role bootstrap must separately grant only required privileges:
-- * migrator: DDL in deployment pipeline only;
-- * api: CRUD on required tenant-scoped tables, no table ownership/BYPASSRLS;
-- * worker: tenant-scoped job operations, no table ownership/BYPASSRLS;
-- * outbox dispatcher: EXECUTE on claim/ack functions only.
-- Verify SECURITY DEFINER function ownership and grants in deployment migration tests.
