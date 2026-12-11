import type { Pool, PoolClient } from 'pg';
import { assertGraphShape, type GraphSnapshot } from '@parallax/evidence-contracts';
import { assertFinalizedGraph, digest } from '@parallax/evidence-graph';
import type { CiIdentity } from './oidc.ts';

export class IntakeError extends Error {
  readonly status: number;
  constructor(status: number, code: string) { super(code); this.status = status; }
}
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u;
const key = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/u;
const bodyFields = new Set(['reportId', 'repositoryId', 'ref', 'workflowRef', 'runId', 'runAttempt', 'snapshot']);
export type Submission = Pick<CiIdentity, 'repositoryId' | 'ref' | 'workflowRef' | 'runId' | 'runAttempt'> & {
  reportId: string;
  snapshot: GraphSnapshot;
};
export type Receipt = { reportId: string; status: 'accepted' | 'duplicate'; analysisRunId: string };

export function validateSubmission(value: unknown, identity: CiIdentity, organizationId: string, idempotencyKey: string): Submission {
  if (!uuid.test(organizationId) || !key.test(idempotencyKey) || !value || typeof value !== 'object' || Array.isArray(value)) {
    throw new IntakeError(422, 'VALIDATION_FAILED');
  }
  const body = value as Partial<Submission>;
  if (Object.keys(body).length !== bodyFields.size || Object.keys(body).some(name => !bodyFields.has(name)) ||
    typeof body.reportId !== 'string' || !key.test(body.reportId)) throw new IntakeError(422, 'VALIDATION_FAILED');
  if (body.repositoryId !== identity.repositoryId || body.ref !== identity.ref || body.workflowRef !== identity.workflowRef ||
    body.runId !== identity.runId || body.runAttempt !== identity.runAttempt) throw new IntakeError(422, 'REPORT_PROVENANCE_MISMATCH');
  try {
    assertGraphShape(body.snapshot);
    assertFinalizedGraph(body.snapshot, body.snapshot.context);
  } catch {
    throw new IntakeError(422, 'VALIDATION_FAILED');
  }
  const { context } = body.snapshot;
  if (context.mode !== 'customer_authorized' || context.organizationId !== organizationId ||
    context.commitSha !== identity.commitSha || context.repositoryLocator.toLowerCase() !== identity.repository.toLowerCase() ||
    !uuid.test(context.analysisRunId) || !uuid.test(context.repositoryId) || !uuid.test(context.contractVersionId ?? '')) {
    throw new IntakeError(422, 'REPORT_PROVENANCE_MISMATCH');
  }
  return body as Submission;
}

export type IntakeStore = {
  persist(organizationId: string, identity: CiIdentity, submission: Submission, idempotencyKey: string, requestId: string): Promise<Receipt>;
};

async function findTrust(client: PoolClient, organizationId: string, identity: CiIdentity, submission: Submission): Promise<string> {
  const { context } = submission.snapshot;
  const workflowPath = identity.workflowRef.slice(identity.repository.length + 1, -(identity.ref.length + 1));
  if (identity.workflowRef !== `${identity.repository}/${workflowPath}@${identity.ref}` ||
    !/^\.github\/workflows\/[A-Za-z0-9_.-]+\.ya?ml$/u.test(workflowPath)) throw new IntakeError(403, 'ACCESS_DENIED');
  const trust = await client.query<{ id: string }>(`
    SELECT w.id
    FROM trusted_workflows w
    JOIN repositories r ON (r.id, r.organization_id) = (w.repository_id, w.organization_id)
    JOIN github_installations i ON (i.id, i.organization_id) = (r.installation_id, r.organization_id)
    WHERE w.organization_id = $1 AND w.repository_id = $2
      AND r.github_repository_id::text = $3 AND r.status = 'active' AND i.status = 'active'
      AND w.active AND w.expected_audience = $4 AND w.expected_subject = $5
      AND w.expected_owner_id = $6 AND lower(w.expected_repository) = lower($7)
      AND w.expected_workflow_ref = $8 AND w.expected_workflow_sha = $9 AND w.allowed_ref_pattern = $10
      AND w.expected_job_workflow_ref IS NOT DISTINCT FROM $11::varchar
      AND w.workflow_path = $12
    LIMIT 2`, [
    organizationId, context.repositoryId, identity.repositoryId, identity.audience, identity.subject,
    identity.ownerId, identity.repository, identity.workflowRef, identity.workflowSha, identity.ref, identity.jobWorkflowRef, workflowPath,
  ]);
  if (trust.rowCount !== 1) throw new IntakeError(403, 'ACCESS_DENIED');
  return trust.rows[0].id;
}

export function postgresIntakeStore(pool: Pool): IntakeStore {
  return {
    async persist(organizationId, identity, submission, idempotencyKey, requestId) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query("SELECT set_config('app.current_organization_id', $1, true)", [organizationId]);
        const trustId = await findTrust(client, organizationId, identity, submission);
        const { context } = submission.snapshot;
        const requestDigest = digest(submission).slice(7);
        const result = await client.query<{ id: string }>(`
          INSERT INTO ci_report_intake (organization_id, repository_id, trusted_workflow_id, analysis_run_id,
            contract_version_id, commit_sha, contract_digest, run_id, run_attempt, report_id, idempotency_key, request_digest, report)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
          ON CONFLICT DO NOTHING RETURNING id`, [
          organizationId, context.repositoryId, trustId, context.analysisRunId, context.contractVersionId,
          identity.commitSha, context.contractDigest.slice(7), identity.runId, identity.runAttempt, submission.reportId,
          idempotencyKey, requestDigest, submission.snapshot,
        ]);
        if (result.rowCount !== 1) {
          const prior = await client.query<{ request_digest: string; report_id: string }>(`
            SELECT request_digest, report_id FROM ci_report_intake
            WHERE organization_id = $1 AND repository_id = $2
              AND (report_id = $3 OR idempotency_key = $4 OR (trusted_workflow_id = $5 AND run_id = $6 AND run_attempt = $7))
            LIMIT 2`, [organizationId, context.repositoryId, submission.reportId, idempotencyKey, trustId, identity.runId, identity.runAttempt]);
          if (prior.rowCount !== 1 || prior.rows[0].request_digest !== requestDigest ||
            prior.rows[0].report_id !== submission.reportId) throw new IntakeError(409, 'IDEMPOTENCY_CONFLICT');
          await client.query('COMMIT');
          return { reportId: submission.reportId, status: 'duplicate', analysisRunId: context.analysisRunId };
        }
        await client.query(`
          INSERT INTO audit_events (organization_id, actor_type, action, object_type, object_id, correlation_id)
          VALUES ($1,'machine','analysis_report.received','ci_report_intake',$2,$3)`,
        [organizationId, result.rows[0].id, requestId]);
        await client.query(`
          INSERT INTO outbox_events (organization_id, event_type, payload, idempotency_key, correlation_id)
          VALUES ($1,'analysis_report.received',jsonb_build_object('intakeId',$2::text),$3,$4)`,
        [organizationId, result.rows[0].id, `analysis-report:${result.rows[0].id}`, requestId]);
        await client.query('COMMIT');
        return { reportId: submission.reportId, status: 'accepted', analysisRunId: context.analysisRunId };
      } catch (error) {
        await client.query('ROLLBACK').catch(() => undefined);
        if (error instanceof IntakeError) throw error;
        if (typeof error === 'object' && error && 'code' in error && error.code === '23503') {
          throw new IntakeError(422, 'REPORT_PROVENANCE_MISMATCH');
        }
        throw error;
      } finally {
        client.release();
      }
    },
  };
}
