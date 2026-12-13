import type { Pool } from 'pg';
import { IntakeError } from './intake.ts';
import { authorizeGraphRead } from './reads.ts';

type Scope = { organizationId: string; repositoryId: string; cookie: string | undefined; changeId: string };
type ExplanationJob = { id: string; state: string };

export function requireExplanationJob(job: ExplanationJob | undefined): ExplanationJob {
  if (!job) throw new IntakeError(503, 'EXPLANATION_JOB_UNAVAILABLE');
  return job;
}

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u;

export function postgresExplanationJobs(pool: Pool, allowedOrigin: string, enabled: boolean) {
  const expected = new URL(allowedOrigin);
  if (expected.protocol !== 'https:' || expected.username || expected.password) throw new Error('INVALID_EXPLANATION_ORIGIN');
  return {
    async request(scope: Scope, origin: string | undefined, correlationId: string) {
      if (expected.origin !== origin) throw new IntakeError(403, 'ACCESS_DENIED');
      if (!uuid.test(scope.changeId)) throw new IntakeError(404, 'ACCESS_DENIED');
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const user = await authorizeGraphRead(client, scope);
        if (!enabled) throw new IntakeError(403, 'AI_DISABLED');
        const policy = await client.query<{ id: string; enabled: boolean; provider: string | null }>(`
          SELECT id,config->'aiEnabled'='true'::jsonb AS enabled,config->>'explanationProvider' AS provider
          FROM policy_sets WHERE organization_id=$1 AND active ORDER BY version DESC,created_at DESC,id LIMIT 1`,
        [scope.organizationId]);
        const active = policy.rows[0];
        if (!active?.enabled || !active.provider || !/^[a-zA-Z0-9._-]{1,64}$/u.test(active.provider)) {
          throw new IntakeError(403, 'AI_DISABLED');
        }
        const assessment = await client.query<{ snapshot_id: string; assessment_id: string }>(`
          SELECT i.snapshot_id,i.assessment_id FROM impact_assessments i
          JOIN graph_snapshots s ON (s.organization_id,s.id)=(i.organization_id,i.snapshot_id)
          JOIN contract_changes c ON (c.organization_id,c.id,c.candidate_version_id)=(i.organization_id,i.change_id,s.contract_version_id)
          WHERE i.organization_id=$1 AND s.repository_id=$2 AND i.change_id=$3 AND s.state='finalized'
            AND i.result->>'mode'='customer_authorized'
          ORDER BY i.created_at DESC,i.assessment_id DESC LIMIT 1`, [scope.organizationId, scope.repositoryId, scope.changeId]);
        if (!assessment.rowCount) throw new IntakeError(404, 'ACCESS_DENIED');
        const { snapshot_id, assessment_id } = assessment.rows[0];
        const existingKey = [scope.organizationId, snapshot_id, assessment_id, user, active.id];
        const inserted = await client.query<{ id: string; state: string }>(`
          INSERT INTO ai_explanation_jobs(organization_id,snapshot_id,assessment_id,requester_id,policy_id,provider_key)
          VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING RETURNING id,state`, [...existingKey, active.provider]);
        if (inserted.rowCount) {
          await client.query(`
            INSERT INTO outbox_events(organization_id,event_type,payload,idempotency_key,correlation_id)
            VALUES($1,'ai.explanation.requested',jsonb_build_object('taskId',$2::text),$3,$4)`,
          [scope.organizationId, inserted.rows[0].id, `explanation:${inserted.rows[0].id}`, correlationId]);
        }
        const result = requireExplanationJob(inserted.rows[0] ?? (await client.query<ExplanationJob>(`
          SELECT id,state FROM ai_explanation_jobs WHERE organization_id=$1 AND snapshot_id=$2
          AND assessment_id=$3 AND requester_id=$4 AND policy_id=$5`, existingKey)).rows[0]);
        await client.query('COMMIT');
        return { taskId: result.id, state: result.state };
      } catch (error) {
        await client.query('ROLLBACK').catch(() => undefined);
        throw error;
      } finally { client.release(); }
    },
    async read(scope: Scope, taskId: string) {
      if (!uuid.test(scope.changeId) || !uuid.test(taskId)) throw new IntakeError(404, 'ACCESS_DENIED');
      const client = await pool.connect();
      try {
        await client.query('BEGIN READ ONLY');
        const user = await authorizeGraphRead(client, scope);
        const result = await client.query(`
          SELECT j.id AS "taskId",j.state,j.outcome
          FROM ai_explanation_jobs j
          JOIN impact_assessments i USING (organization_id,snapshot_id,assessment_id)
          JOIN graph_snapshots s ON (s.organization_id,s.id)=(j.organization_id,j.snapshot_id)
          WHERE j.organization_id=$1 AND s.repository_id=$2 AND i.change_id=$3 AND j.id=$4 AND j.requester_id=$5`,
        [scope.organizationId, scope.repositoryId, scope.changeId, taskId, user]);
        if (!result.rowCount) throw new IntakeError(404, 'ACCESS_DENIED');
        await client.query('COMMIT');
        return result.rows[0];
      } catch (error) {
        await client.query('ROLLBACK').catch(() => undefined);
        throw error;
      } finally { client.release(); }
    },
  };
}
