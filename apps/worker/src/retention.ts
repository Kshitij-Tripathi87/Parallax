import { Pool } from 'pg';
import { uuid } from './outbox.ts';

const [organizationId] = process.argv.slice(2);
const connectionString = process.env.PARALLAX_RETENTION_DATABASE_URL;
if (!organizationId || !uuid.test(organizationId) || process.argv.length !== 3 || !connectionString) {
  throw new Error('Graph retention requires an organization UUID and a restricted retention connection');
}
const pool = new Pool({ connectionString, max: 1, connectionTimeoutMillis: 3000, statement_timeout: 10000 });
try {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT set_config('app.current_organization_id',$1,true)", [organizationId]);
    const result = await client.query<{ expired: number }>('SELECT expire_evidence_graphs(32) AS expired');
    await client.query('COMMIT');
    process.stdout.write(`${JSON.stringify(result.rows[0])}\n`);
  } catch {
    await client.query('ROLLBACK').catch(() => undefined);
    process.stderr.write('GRAPH_RETENTION_FAILED\n');
    process.exitCode = 1;
  } finally { client.release(); }
} finally { await pool.end(); }
