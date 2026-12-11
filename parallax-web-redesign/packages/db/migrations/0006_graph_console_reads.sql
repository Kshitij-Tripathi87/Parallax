BEGIN;

CREATE TABLE console_sessions (
  token_digest CHAR(64) PRIMARY KEY CHECK (token_digest ~ '^[a-f0-9]{64}$'),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ
);

CREATE FUNCTION lookup_console_session(digest_input CHAR(64)) RETURNS UUID
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public AS $$
  SELECT user_id FROM public.console_sessions
  WHERE token_digest = digest_input AND revoked_at IS NULL AND expires_at > statement_timestamp()
$$;
REVOKE ALL ON FUNCTION lookup_console_session(CHAR(64)) FROM PUBLIC;

CREATE TABLE repository_read_grants (
  organization_id UUID NOT NULL,
  repository_id UUID NOT NULL,
  user_id UUID NOT NULL,
  PRIMARY KEY (organization_id, repository_id, user_id),
  FOREIGN KEY (repository_id, organization_id) REFERENCES repositories(id, organization_id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, user_id) REFERENCES memberships(organization_id, user_id) ON DELETE CASCADE
);
ALTER TABLE repository_read_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE repository_read_grants FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_scope ON repository_read_grants
  USING (organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid);

-- Existing rows remain readable as summaries. Detailed DTOs need a scope ID.
ALTER TABLE graph_snapshots ADD COLUMN scope_id TEXT CHECK (scope_id ~ '^sha256:[a-f0-9]{64}$');
COMMIT;
