import assert from 'node:assert/strict';
import type { Pool } from 'pg';
import type { PgBoss } from 'pg-boss';
import { test } from 'node:test';
import { dispatchOutbox, explanationQueue, graphQueue } from '../src/outbox.ts';

type OutboxEntry = {
  event_id: string;
  organization_id: string | null;
  event_type: string;
  aggregate_id: string | null;
};

function harness(entries: OutboxEntry[]) {
  const calls: Array<{ sql: string; values: unknown[] }> = [];
  let released = false;
  let sent = 0;
  const client = {
    async query(sql: string, values: unknown[] = []) {
      calls.push({ sql, values });
      if (sql.includes('lease_evidence_outbox')) return { rows: entries, rowCount: entries.length };
      if (sql.includes('complete_evidence_outbox')) return { rows: [{ completed: true }], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    },
    release() { released = true; },
  };
  const pool = { connect: async () => client } as unknown as Pool;
  const boss = {
    async send(queue: string, data: unknown, options: unknown) {
      sent++;
      return entries[0]?.event_id ?? null;
    },
  } as unknown as Pick<PgBoss, 'send'>;
  return {
    calls, pool, boss,
    get released() { return released; },
    get sent() { return sent; },
  };
}

const validEntry: OutboxEntry = {
  event_id: '00000000-0000-4000-8000-000000000010',
  organization_id: '00000000-0000-4000-8000-000000000001',
  event_type: 'graph.promotion.requested',
  aggregate_id: '00000000-0000-4000-8000-000000000002',
};

test('invalid outbox envelopes are completed with a bounded disposition without queue handoff', async () => {
  const h = harness([{ ...validEntry, organization_id: null }]);
  const dispatched = await dispatchOutbox(h.pool, h.boss);
  assert.equal(dispatched, 1);
  assert.equal(h.sent, 0);
  const completion = h.calls.find(call => call.sql.includes('complete_evidence_outbox'));
  assert.deepEqual(completion?.values, [validEntry.event_id, 'INVALID_OUTBOX_ENVELOPE']);
  assert.ok(h.calls.some(call => call.sql === 'COMMIT'));
  assert.equal(h.released, true);
});

test('the pg-boss transactional SQL hook runs on the leased outbox transaction', async () => {
  const h = harness([validEntry]);
  const boss = {
    async send(queue: string, data: unknown, options: unknown) {
      const db = (options as { db?: { executeSql: (sql: string, values: unknown[]) => Promise<unknown> } }).db;
      assert.equal(queue, graphQueue);
      assert.deepEqual(data, {
        organizationId: validEntry.organization_id,
        aggregateId: validEntry.aggregate_id,
      });
      await db?.executeSql('SELECT pg_advisory_xact_lock($1)', [42]);
      return validEntry.event_id;
    },
  } as unknown as Pick<PgBoss, 'send'>;
  assert.equal(await dispatchOutbox(h.pool, boss), 1);
  assert.ok(h.calls.some(call => call.sql === 'SELECT pg_advisory_xact_lock($1)' &&
    call.values[0] === 42));
  assert.ok(h.calls.some(call => call.sql === 'COMMIT'));
  assert.equal(h.released, true);
});

test('handoff mismatch rolls the leased outbox transaction back and never marks the event complete', async () => {
  const h = harness([validEntry]);
  const boss = {
    async send() { return '00000000-0000-4000-8000-000000000099'; },
  } as unknown as Pick<PgBoss, 'send'>;
  await assert.rejects(dispatchOutbox(h.pool, boss), /OUTBOX_HANDOFF_FAILED/u);
  assert.ok(h.calls.some(call => call.sql === 'ROLLBACK'));
  assert.equal(h.calls.some(call => call.sql.includes('complete_evidence_outbox')), false);
  assert.equal(h.released, true);
});

test('explanation events route to the explanation queue', async () => {
  const h = harness([{ ...validEntry, event_type: 'ai.explanation.requested' }]);
  const boss = {
    async send(queue: string) {
      assert.equal(queue, explanationQueue);
      return validEntry.event_id;
    },
  } as unknown as Pick<PgBoss, 'send'>;
  assert.equal(await dispatchOutbox(h.pool, boss), 1);
  assert.equal(h.sent, 0);
});
