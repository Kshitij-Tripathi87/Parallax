BEGIN;

-- No default deletion window. Only the approved current tenant policy can enable the job.
CREATE FUNCTION expire_evidence_graphs(batch_size INTEGER) RETURNS INTEGER
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE
  org UUID := NULLIF(current_setting('app.current_organization_id', true), '')::uuid;
  days TEXT;
  item RECORD;
  expired INTEGER := 0;
BEGIN
  IF org IS NULL THEN RETURN 0; END IF;
  SELECT config->>'graphRetentionDays' INTO days FROM public.policy_sets
    WHERE organization_id=org AND active ORDER BY version DESC,created_at DESC,id LIMIT 1;
  IF days IS NULL OR days !~ '^[1-9][0-9]{0,3}$' THEN RETURN 0; END IF;
  IF days::int > 3650 THEN RETURN 0; END IF;
  FOR item IN SELECT id,analysis_run_id FROM public.graph_snapshots WHERE organization_id=org AND state='finalized'
    AND created_at < statement_timestamp()-make_interval(days=>days::int)
    ORDER BY created_at,id LIMIT LEAST(GREATEST(COALESCE(batch_size,1),1),32)
  LOOP
    IF NOT pg_try_advisory_xact_lock(hashtextextended('graph:'||org||':'||item.analysis_run_id,0)) THEN CONTINUE; END IF;
    -- Preserve the receipt and deduplication keys while removing the expired evidence.
    UPDATE public.ci_report_intake t SET report='{}'::jsonb FROM public.ci_graph_promotions p
      WHERE t.organization_id=org AND (p.organization_id,p.intake_id)=(t.organization_id,t.id) AND p.snapshot_id=item.id;
    UPDATE public.ci_graph_promotions SET state='rejected',reason_code='GRAPH_RETENTION_EXPIRED',
      snapshot_id=NULL,updated_at=statement_timestamp() WHERE organization_id=org AND snapshot_id=item.id;
    DELETE FROM public.graph_snapshots WHERE organization_id=org AND id=item.id;
    IF FOUND THEN
      INSERT INTO public.audit_events (organization_id,actor_type,action,object_type,object_id,correlation_id,details_redacted)
      VALUES (org,'system','graph.retention_expired','graph_snapshot',item.id::text,item.id::text,
        jsonb_build_object('retentionDays',days::int));
      expired := expired+1;
    END IF;
  END LOOP;
  RETURN expired;
END $$;
REVOKE ALL ON FUNCTION expire_evidence_graphs(INTEGER) FROM PUBLIC;
COMMIT;
