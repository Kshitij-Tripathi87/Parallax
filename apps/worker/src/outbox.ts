import type { Pool } from 'pg';
import type { PgBoss } from 'pg-boss';

export const graphQueue = 'parallax-graph-promotion';
export const explanationQueue = 'parallax-ai-explanation';
export const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u;
export type QueueScope = { organizationId: string; aggregateId: string };

export async function dispatchOutbox(pool: Pool, boss: Pick<PgBoss, 'send'>, batchSize = 16): Promise<number> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const entries = await client.query<{ event_id: string; organization_id: string | null; event_type: string; aggregate_id: string | null }>(
      'SELECT * FROM lease_evidence_outbox($1)', [batchSize],
    );
    for (const entry of entries.rows) {
      let disposition: string | null = null;
      if (!entry.organization_id || !entry.aggregate_id || !uuid.test(entry.organization_id) || !uuid.test(entry.aggregate_id)) {
        disposition = 'INVALID_OUTBOX_ENVELOPE';
      } else {
        const target = entry.event_type === 'ai.explanation.requested' ? explanationQueue : graphQueue;
        const job = await boss.send(target, { organizationId: entry.organization_id, aggregateId: entry.aggregate_id }, {
          id: entry.event_id, retryLimit: target === explanationQueue ? 1 : 3, retryDelay: 15, retryBackoff: true,
          expireInSeconds: 60,
          db: { executeSql: async (text, values) => client.query(text, values) },
        });
        if (job !== entry.event_id) throw new Error('OUTBOX_HANDOFF_FAILED');
      }
      const completed = await client.query<{ completed: boolean }>(
        'SELECT complete_evidence_outbox($1,$2) AS completed', [entry.event_id, disposition],
      );
      if (completed.rows[0]?.completed !== true) throw new Error('OUTBOX_COMPLETION_FAILED');
    }
    await client.query('COMMIT');
    return entries.rows.length;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
