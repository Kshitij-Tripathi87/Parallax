BEGIN;
CREATE FUNCTION create_console_session(issuer_input TEXT, subject_input TEXT, digest_input CHAR(64)) RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
BEGIN
  INSERT INTO public.console_sessions (token_digest,user_id,expires_at)
  SELECT digest_input,u.id,statement_timestamp()+interval '8 hours'
  FROM public.users u
  WHERE u.identity_provider = issuer_input AND u.provider_subject = subject_input
    AND EXISTS (SELECT 1 FROM public.memberships m WHERE m.user_id=u.id);
  RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION create_console_session(TEXT,TEXT,CHAR(64)) FROM PUBLIC;
COMMIT;
