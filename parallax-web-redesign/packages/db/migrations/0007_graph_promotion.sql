BEGIN;

CREATE TABLE ci_graph_reviews (
  organization_id UUID NOT NULL,
  intake_id UUID NOT NULL,
  request_digest CHAR(64) NOT NULL CHECK (request_digest ~ '^[a-f0-9]{64}$'),
  graph_digest TEXT NOT NULL CHECK (graph_digest ~ '^sha256:[a-f0-9]{64}$'),
  reviewed_by UUID NOT NULL REFERENCES users(id),
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, intake_id),
  FOREIGN KEY (organization_id, intake_id) REFERENCES ci_report_intake (organization_id, id) ON DELETE CASCADE
);
CREATE TABLE ci_graph_promotions (
  organization_id UUID NOT NULL,
  intake_id UUID NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('awaiting_review','rejected','published')),
  reason_code VARCHAR(64),
  snapshot_id UUID,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, intake_id),
  FOREIGN KEY (organization_id, intake_id) REFERENCES ci_report_intake (organization_id, id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, snapshot_id) REFERENCES graph_snapshots (organization_id, id) ON DELETE CASCADE,
  CHECK ((state = 'published') = (snapshot_id IS NOT NULL))
);
DO $$
DECLARE relation TEXT;
BEGIN
  FOREACH relation IN ARRAY ARRAY['ci_graph_reviews','ci_graph_promotions'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', relation);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', relation);
    EXECUTE format($policy$
      CREATE POLICY tenant_scope ON %I
      USING (organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
      WITH CHECK (organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
    $policy$, relation);
  END LOOP;
END $$;

-- The dispatcher must use the same open transaction for consuming and enqueueing.
CREATE FUNCTION lease_evidence_outbox(batch_size INTEGER)
RETURNS TABLE (event_id UUID, organization_id UUID, event_type TEXT, aggregate_id TEXT)
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
  SELECT o.id, o.organization_id, o.event_type,
    CASE WHEN o.event_type = 'ai.explanation.requested' THEN o.payload->>'taskId'
      ELSE o.payload->>'intakeId' END
  FROM public.outbox_events o
  WHERE o.published_at IS NULL AND o.event_type IN
    ('analysis_report.received','analysis_report.reviewed','ai.explanation.requested')
  ORDER BY o.created_at, o.id
  LIMIT LEAST(GREATEST(COALESCE(batch_size, 1), 1), 32)
  FOR UPDATE SKIP LOCKED
$$;
CREATE FUNCTION complete_evidence_outbox(event_id UUID, safe_error TEXT DEFAULT NULL) RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
BEGIN
  IF safe_error IS NOT NULL AND safe_error <> 'INVALID_OUTBOX_ENVELOPE' THEN
    RAISE EXCEPTION 'invalid outbox disposition';
  END IF;
  UPDATE public.outbox_events SET published_at = statement_timestamp(), attempts = attempts + 1, last_error_code = safe_error
  WHERE id = event_id AND published_at IS NULL AND event_type IN
    ('analysis_report.received','analysis_report.reviewed','ai.explanation.requested');
  RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION lease_evidence_outbox(INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION complete_evidence_outbox(UUID, TEXT) FROM PUBLIC;

-- Grant only to the independent review service, never the API or worker role.
CREATE FUNCTION record_graph_review(intake UUID, request_hash CHAR(64), graph_hash TEXT) RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE
  org UUID := NULLIF(current_setting('app.current_organization_id', true),'')::uuid;
  reviewer UUID := NULLIF(current_setting('app.current_user_id', true),'')::uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.memberships m WHERE m.organization_id=org AND
    m.user_id=reviewer AND m.role IN ('owner','admin')) THEN RETURN false; END IF;
  INSERT INTO public.ci_graph_reviews(organization_id,intake_id,request_digest,graph_digest,reviewed_by)
  SELECT org,t.id,request_hash,graph_hash,reviewer FROM public.ci_report_intake t
  WHERE t.organization_id=org AND t.id=intake AND t.request_digest=request_hash AND t.report->>'digest'=graph_hash
  ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN RETURN false; END IF;
  INSERT INTO public.audit_events(organization_id,actor_user_id,actor_type,action,object_type,object_id,correlation_id)
    VALUES(org,reviewer,'user','analysis_report.reviewed','ci_report_intake',intake::text,intake::text);
  INSERT INTO public.outbox_events(organization_id,event_type,payload,idempotency_key,correlation_id)
    VALUES(org,'analysis_report.reviewed',jsonb_build_object('intakeId',intake),'graph-review:'||intake,intake::text);
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION record_graph_review(UUID,CHAR(64),TEXT) FROM PUBLIC;

COMMIT;
