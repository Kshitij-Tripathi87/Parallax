import { Pool } from 'pg';
import { PgBoss } from 'pg-boss';
import { dispatchOutbox, explanationQueue, graphQueue, type QueueScope } from './outbox.ts';
import { promoteReviewedGraph } from './promotion.ts';
import { runExplanationJob } from './explain-job.ts';
import { configureProvider } from './provider.ts';

const connectionString = process.env.PARALLAX_WORKER_DATABASE_URL;
if (!connectionString) throw new Error('PARALLAX_WORKER_DATABASE_URL is required');
const provider = configureProvider(process.env.PARALLAX_EXPLANATION_PROVIDER_KEY,
  process.env.PARALLAX_EXPLANATION_PROVIDER_URL, process.env.PARALLAX_EXPLANATION_PROVIDER_TOKEN);
const boss = new PgBoss({ connectionString, migrate: false, max: 4 });
const pool = new Pool({ connectionString, max: 4, statement_timeout: 10000, connectionTimeoutMillis: 3000 });
boss.on('error', () => process.stderr.write('QUEUE_ERROR\n'));
let stop = false;
process.once('SIGTERM', () => { stop = true; });
process.once('SIGINT', () => { stop = true; });
try {
  await boss.start();
  await boss.createQueue(graphQueue);
  await boss.createQueue(explanationQueue);
  await boss.work<QueueScope>(graphQueue, { batchSize: 1 }, async jobs => {
    for (const job of jobs) await promoteReviewedGraph(pool, job.data);
  });
  await boss.work<QueueScope>(explanationQueue, { batchSize: 1 }, async jobs => {
    for (const job of jobs) await runExplanationJob(pool, job.data, provider);
  });
  while (!stop) {
    let count = 0;
    try {
      count = await dispatchOutbox(pool, boss);
    } catch {
      process.stderr.write('OUTBOX_DISPATCH_ERROR\n');
    }
    if (!count && !stop) await new Promise(resolve => setTimeout(resolve, 1000));
  }
} finally {
  await boss.stop();
  await pool.end();
}
