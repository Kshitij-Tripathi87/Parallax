import { localConnection } from './database.mjs';

const service = process.argv[2];
if (service !== 'api' && service !== 'worker') throw new Error('Expected api or worker');
const { host, port, database, user, password } = localConnection(service, 'PARALLAX_LOCAL_DB_PASSWORD');
const connection = `postgresql://${user}:${encodeURIComponent(password)}@${host}:${port}/${database}`;

process.env.PARALLAX_LOCAL_COMPOSE = 'true';
process.env.PARALLAX_AI_ENABLED = 'false';
if (service === 'api') {
  process.env.PARALLAX_DATABASE_URL = connection;
  await import('../../apps/api/src/main.ts');
} else {
  process.env.PARALLAX_WORKER_DATABASE_URL = connection;
  await import('../../apps/worker/src/main.ts');
}
