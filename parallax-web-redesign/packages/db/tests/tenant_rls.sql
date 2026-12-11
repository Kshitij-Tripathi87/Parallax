-- Run only on a disposable database after migrations 0001 through 0003.
BEGIN;

CREATE ROLE parallax_rls_test NOLOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT;
GRANT USAGE ON SCHEMA public TO parallax_rls_test;
GRANT SELECT, INSERT, UPDATE, DELETE ON integrations TO parallax_rls_test;
GRANT SELECT, INSERT ON repositories TO parallax_rls_test;
GRANT SELECT ON organizations, memberships, users TO parallax_rls_test;

INSERT INTO users (id, identity_provider, provider_subject, email) VALUES
  ('00000000-0000-4000-8000-000000000001', 'fixture', 'a', 'a@example.invalid'),
  ('00000000-0000-4000-8000-000000000002', 'fixture', 'b', 'b@example.invalid');
INSERT INTO organizations (id, name, slug) VALUES
  ('00000000-0000-4000-8000-000000000011', 'Tenant A', 'fixture-a'),
  ('00000000-0000-4000-8000-000000000012', 'Tenant B', 'fixture-b');
INSERT INTO memberships (organization_id, user_id, role) VALUES
  ('00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000001', 'owner'),
  ('00000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000002', 'owner');
INSERT INTO github_installations (id, organization_id, github_installation_id, account_login, account_type, status) VALUES
  ('00000000-0000-4000-8000-000000000022', '00000000-0000-4000-8000-000000000012', 2, 'fixture-b', 'Organization', 'active');
INSERT INTO integrations (id, organization_id, provider_key, display_name, status) VALUES
  ('00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000011', 'fixture', 'A', 'active'),
  ('00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000012', 'fixture', 'B', 'active');

SET LOCAL ROLE parallax_rls_test;
DO $$
BEGIN
  IF EXISTS (SELECT FROM integrations) THEN
    RAISE EXCEPTION 'Tenant rows visible without context';
  END IF;
  PERFORM set_config('app.current_user_id', '00000000-0000-4000-8000-000000000001', true);
  IF (SELECT count(*) FROM organizations) <> 1 OR (SELECT count(*) FROM users) <> 1 THEN
    RAISE EXCEPTION 'Identity discovery leaked rows or hid the current membership';
  END IF;
  PERFORM set_config('app.current_organization_id', '00000000-0000-4000-8000-000000000011', true);
  IF (SELECT count(*) FROM integrations) <> 1 OR EXISTS (SELECT FROM integrations WHERE display_name = 'B') THEN
    RAISE EXCEPTION 'Tenant list failed to isolate Tenant B';
  END IF;

  UPDATE integrations SET display_name = 'changed' WHERE id = '00000000-0000-4000-8000-000000000032';
  IF FOUND THEN RAISE EXCEPTION 'Cross-tenant update succeeded'; END IF;
  DELETE FROM integrations WHERE id = '00000000-0000-4000-8000-000000000032';
  IF FOUND THEN RAISE EXCEPTION 'Cross-tenant delete succeeded'; END IF;
  UPDATE integrations SET display_name = 'A updated' WHERE id = '00000000-0000-4000-8000-000000000031';
  IF NOT FOUND THEN RAISE EXCEPTION 'Own-tenant update failed'; END IF;

  BEGIN
    INSERT INTO integrations (organization_id, provider_key, display_name, status)
    VALUES ('00000000-0000-4000-8000-000000000012', 'cross', 'Cross', 'active');
    RAISE EXCEPTION 'Cross-tenant insert succeeded';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
  BEGIN
    INSERT INTO repositories (organization_id, installation_id, github_repository_id, owner_login, name, full_name)
    VALUES ('00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000022', 2, 'fixture-b', 'repo', 'fixture-b/repo');
    RAISE EXCEPTION 'Cross-tenant FK succeeded';
  EXCEPTION WHEN foreign_key_violation THEN
    NULL;
  END;
  IF has_function_privilege(current_user, 'claim_parallax_outbox(integer)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Tenant role can claim system outbox rows';
  END IF;
END
$$;
ROLLBACK;
