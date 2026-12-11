BEGIN;
CREATE ROLE parallax_console_test NOLOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT;
GRANT USAGE ON SCHEMA public TO parallax_console_test;
INSERT INTO users (id, identity_provider, provider_subject, email) VALUES
  ('60000000-0000-4000-8000-000000000001', 'fixture', 'console', 'console@example.invalid');
INSERT INTO console_sessions (token_digest, user_id, expires_at) VALUES
  (repeat('a',64),'60000000-0000-4000-8000-000000000001', now() + interval '1 hour'),
  (repeat('b',64),'60000000-0000-4000-8000-000000000001', now() - interval '1 hour');
INSERT INTO console_sessions (token_digest, user_id, expires_at, revoked_at) VALUES
  (repeat('c',64),'60000000-0000-4000-8000-000000000001', now() + interval '1 hour', now());
SET LOCAL ROLE parallax_console_test;
DO $$
BEGIN
  IF has_function_privilege(current_user, 'lookup_console_session(character)', 'EXECUTE') OR
    has_table_privilege(current_user, 'console_sessions', 'SELECT') THEN
    RAISE EXCEPTION 'Console sessions exposed to a role without explicit grants';
  END IF;
END $$;
RESET ROLE;
GRANT EXECUTE ON FUNCTION lookup_console_session(CHAR(64)) TO parallax_console_test;
SET LOCAL ROLE parallax_console_test;
DO $$
BEGIN
  IF lookup_console_session(repeat('a',64)::char(64)) IS DISTINCT FROM
    '60000000-0000-4000-8000-000000000001'::uuid THEN
    RAISE EXCEPTION 'Unexpired session lookup failed';
  END IF;
  IF lookup_console_session(repeat('b',64)::char(64)) IS NOT NULL OR
    lookup_console_session(repeat('c',64)::char(64)) IS NOT NULL THEN
    RAISE EXCEPTION 'Expired or revoked sessions stayed active';
  END IF;
END $$;
ROLLBACK;
