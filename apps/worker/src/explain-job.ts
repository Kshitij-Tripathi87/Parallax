import type { Pool, PoolClient } from 'pg';
import { explainImpact, type ExplanationAssessment, type ExplanationEvidence, type ExplanationProvider } from '../../api/src/explanation.ts';
import { uuid, type QueueScope } from './outbox.ts';

export type ConfiguredProvider = { key: string; provider: ExplanationProvider };
const allowed = `
  EXISTS (
    SELECT 1 FROM policy_sets p
    WHERE p.organization_id=j.organization_id AND p.id=j.policy_id AND p.active
      AND p.config->'aiEnabled'='true'::jsonb AND p.config->>'explanationProvider'=j.provider_key
      AND NOT EXISTS (SELECT 1 FROM policy_sets n WHERE n.organization_id=p.organization_id AND n.active
        AND (n.version,n.created_at,n.id) > (p.version,p.created_at,p.id))
  ) AND EXISTS (
    SELECT 1 FROM repository_read_grants g
    JOIN graph_snapshots s ON (s.organization_id,s.repository_id,s.id)=(g.organization_id,g.repository_id,j.snapshot_id)
    JOIN repositories r ON (r.organization_id,r.id)=(g.organization_id,g.repository_id)
    WHERE g.organization_id=j.organization_id AND g.user_id=j.requester_id AND r.status='active' AND s.state='finalized'
  ) AND NOT EXISTS (
    SELECT 1 FROM impact_assessments a
    JOIN graph_snapshots original ON (original.organization_id,original.id)=(a.organization_id,a.snapshot_id)
    JOIN impact_assessments newer ON (newer.organization_id,newer.change_id)=(a.organization_id,a.change_id)
    JOIN graph_snapshots latest ON (latest.organization_id,latest.id,latest.repository_id)=
      (newer.organization_id,newer.snapshot_id,original.repository_id)
    WHERE (a.organization_id,a.snapshot_id,a.assessment_id)=(j.organization_id,j.snapshot_id,j.assessment_id)
      AND latest.state='finalized' AND (newer.created_at,newer.assessment_id) > (a.created_at,a.assessment_id)
  )`;

async function tenantTx<T>(pool: Pool, org: string, fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT set_config('app.current_organization_id',$1,true)", [org]);
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function runExplanationJob(pool: Pool, scope: QueueScope, configured?: ConfiguredProvider) {
  if (!uuid.test(scope.organizationId) || !uuid.test(scope.aggregateId)) return 'missing';
  const ids = [scope.organizationId, scope.aggregateId];
  const input = await tenantTx(pool, scope.organizationId, async client => {
    const claimed = await client.query<{ snapshot_id: string; assessment_id: string }>(`
      UPDATE ai_explanation_jobs j SET state='running',started_at=now()
      WHERE j.organization_id=$1 AND j.id=$2 AND j.state='queued' AND j.provider_key=$3 AND (${allowed})
      RETURNING j.snapshot_id,j.assessment_id`, [...ids, configured?.key ?? null]);
    if (!claimed.rowCount) {
      await client.query(`
        UPDATE ai_explanation_jobs SET state='blocked',finished_at=now(),outcome='{"reason":"policy_or_provider_unavailable"}'
        WHERE organization_id=$1 AND id=$2 AND state='queued'`, ids);
      // A dead process could have spent the configured provider budget.
      // Preserve at-most-one model call rather than retrying an interrupted call.
      await client.query(`
        UPDATE ai_explanation_jobs SET state='failed',finished_at=now(),outcome='{"reason":"interrupted_provider_call"}'
        WHERE organization_id=$1 AND id=$2 AND state='running' AND started_at < now()-interval '65 seconds'`, ids);
      return null;
    }
    const item = claimed.rows[0];
    const identity = [scope.organizationId, item.snapshot_id, item.assessment_id];
    const assessment = await client.query<{ result: ExplanationAssessment }>(`
      SELECT result FROM impact_assessments WHERE organization_id=$1 AND snapshot_id=$2 AND assessment_id=$3`, identity);
    const records = await client.query<ExplanationEvidence>(`
      SELECT p.provenance_id AS id,p.evidence_class AS "evidenceClass",
       p.metadata->>'confidence' AS confidence,p.metadata->>'reasonCode' AS "reasonCode"
      FROM evidence_provenance p WHERE p.organization_id=$1 AND p.snapshot_id=$2 AND EXISTS (
        SELECT 1 FROM impact_evidence_links l WHERE
        (l.organization_id,l.snapshot_id,l.provenance_id)=(p.organization_id,p.snapshot_id,p.provenance_id)
        AND l.assessment_id=$3)
      ORDER BY p.provenance_id LIMIT 32`, identity);
    return { assessment: assessment.rows[0].result, records: records.rows };
  });
  if (!input || !configured) return 'no_call';
  const result = input.assessment.mode === 'customer_authorized'
    ? await explainImpact(input.assessment, input.records, configured.provider)
    : { state: 'unavailable' as const, reason: 'unsupported_assessment' };
  await tenantTx(pool, scope.organizationId, async client => {
    const saved = await client.query(`
      UPDATE ai_explanation_jobs j SET state=$3,finished_at=now(),outcome=$4
      WHERE j.organization_id=$1 AND j.id=$2 AND j.state='running' AND (${allowed})`,
    [...ids, result.state === 'ready' ? 'completed' : 'failed', result]);
    if (!saved.rowCount) await client.query(`
      UPDATE ai_explanation_jobs SET state='blocked',finished_at=now(),outcome='{"reason":"policy_changed"}'
      WHERE organization_id=$1 AND id=$2 AND state='running'`, ids);
  });
  return result.state;
}
