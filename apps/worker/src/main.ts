import { createServer } from 'node:http';
import { Pool } from 'pg';
import { PgBoss } from 'pg-boss';
import { dispatchOutbox, explanationQueue, graphQueue, type QueueScope } from './outbox.ts';
import { promoteReviewedGraph } from './promotion.ts';
import { runExplanationJob } from './explain-job.ts';
import { configureProviderFromEnvironment } from './provider.ts';
import { isWorkerReady } from './health.ts';

const connectionString = process.env.PARALLAX_WORKER_DATABASE_URL;
if (!connectionString) throw new Error('PARALLAX_WORKER_DATABASE_URL is required');
const localCompose = process.env.PARALLAX_LOCAL_COMPOSE === 'true';
const provider = localCompose ? undefined : configureProviderFromEnvironment(process.env);
const healthPort = Number(process.env.PARALLAX_WORKER_HEALTH_PORT ?? '3002');
const healthHost = process.env.PARALLAX_WORKER_HEALTH_HOST ?? '0.0.0.0';
if (!Number.isInteger(healthPort) || healthPort < 1 || healthPort > 65535 || !healthHost.trim()) {
  throw new Error('INVALID_WORKER_HEALTH_CONFIGURATION');
}
const boss = new PgBoss({ connectionString, migrate: false, max: 4 });
const pool = new Pool({ connectionString, max: 4, statement_timeout: 10000, connectionTimeoutMillis: 3000 });
function logWorkerFailure(event: string, error: unknown): void {
  const candidate = error && typeof error === 'object' ? error as { name?: unknown; code?: unknown } : {};
  const errorName = typeof candidate.name === 'string' && /^[A-Za-z][A-Za-z0-9]{0,63}$/u.test(candidate.name)
    ? candidate.name : 'UnknownError';
  const errorCode = typeof candidate.code === 'string' && /^[A-Za-z0-9_.-]{1,64}$/u.test(candidate.code)
    ? candidate.code : undefined;
  process.stderr.write(JSON.stringify({
    timestamp: new Date().toISOString(), level: 'error', event,
    errorName, ...(errorCode ? { errorCode } : {}),
  }) + String.fromCharCode(10));
}
boss.on('error', error => logWorkerFailure('worker_queue_error', error));
let stop = false;
let lastDispatch = 0;
const health = createServer((request, response) => {
  const ready = request.method === 'GET' && request.url === '/ready' &&
    isWorkerReady(stop, lastDispatch, Date.now());
  const status = ready ? 200 : request.method === 'GET' && request.url === '/ready' ? 503 : 404;
  response.writeHead(status, { 'cache-control': 'no-store', 'content-type': 'application/json' })
    .end(JSON.stringify({ status: ready ? 'ok' : status === 503 ? 'not_ready' : 'not_found' }));
});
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
  await new Promise<void>((resolve, reject) => {
    const onError = (error: Error) => { health.off('listening', onListening); reject(error); };
    const onListening = () => { health.off('error', onError); resolve(); };
    health.once('error', onError);
    health.once('listening', onListening);
    health.listen(healthPort, healthHost);
  });
  while (!stop) {
    let count = 0;
    try {
      count = await dispatchOutbox(pool, boss);
      lastDispatch = Date.now();
    } catch (error) {
      logWorkerFailure('worker_outbox_dispatch_failed', error);
    }
    if (!count && !stop) await new Promise(resolve => setTimeout(resolve, 1000));
  }
} finally {
  if (health.listening) await new Promise<void>(resolve => health.close(() => resolve()));
  await boss.stop();
  await pool.end();
}
