import { createHash } from 'node:crypto';
import type { Pool } from 'pg';
import { authorizeGraphRead } from './reads.ts';
import { IntakeError } from './intake.ts';

export type StreamScope = { organizationId: string; repositoryId: string; cookie: string | undefined };
export type EvidenceRevision = (scope: StreamScope) => Promise<string>;

export function postgresEvidenceRevision(pool: Pool): EvidenceRevision {
  return async scope => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN READ ONLY');
      await authorizeGraphRead(client, scope);
      const revision = await client.query(`
        SELECT id,graph_digest FROM graph_snapshots
        WHERE organization_id=$1 AND repository_id=$2 AND state='finalized'
        ORDER BY created_at DESC,id DESC LIMIT 128`,
      [scope.organizationId, scope.repositoryId]);
      await client.query('COMMIT');
      return createHash('sha256').update(JSON.stringify(['evidence-v1', scope.organizationId,
        scope.repositoryId, revision.rows])).digest('hex');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally { client.release(); }
  };
}

export async function evidenceStreamFrame(scope: StreamScope, previous: string | undefined, revision: EvidenceRevision) {
  if (previous !== undefined && !/^[a-f0-9]{64}$/u.test(previous)) throw new IntakeError(422, 'VALIDATION_FAILED');
  const current = await revision(scope);
  if (!/^[a-f0-9]{64}$/u.test(current)) throw new IntakeError(500, 'READ_MODEL_INVALID');
  // Short-lived SSE responses let native EventSource reconnect and reauthorize.
  // No repository, run, or graph identifiers are included in the event body.
  return current === previous ? 'retry: 5000\n: unchanged\n\n'
    : `retry: 5000\nid: ${current}\nevent: evidence-invalidated\ndata: {}\n\n`;
}
