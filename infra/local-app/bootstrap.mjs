import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';
import { PgBoss } from 'pg-boss';
import { localConnection, localRoles } from './database.mjs';

const dbFiles = new URL('../../parallax-web-redesign/packages/db/', import.meta.url);
const adminConfig = localConnection('admin', 'PARALLAX_LOCAL_DB_ADMIN_PASSWORD');
const apiConfig = localConnection('api', 'PARALLAX_LOCAL_DB_API_PASSWORD');
const workerConfig = localConnection('worker', 'PARALLAX_LOCAL_DB_WORKER_PASSWORD');
if (new Set([adminConfig.password, apiConfig.password, workerConfig.password]).size !== 3) {
  throw new Error('Use three distinct local database passwords');
}

const admin = new pg.Client(adminConfig);
let phase = 'connect';

function transactionBody(sql) {
  const body = sql.replace(/^BEGIN;\r?$/mu, '');
  const ending = /\r?\nCOMMIT;\s*$/u;
  const hasBegin = body !== sql;
  const hasCommit = ending.test(body);
  if (hasBegin !== hasCommit) throw new Error('Migration has an unmatched transaction boundary');
  return hasBegin ? body.replace(ending, '') : sql;
}

async function inTransaction(work) {
  await admin.query('BEGIN');
  try {
    await work();
    await admin.query('COMMIT');
  } catch (error) {
    await admin.query('ROLLBACK').catch(() => undefined);
    throw error;
  }
}

async function migrate() {
  const directory = new URL('migrations/', dbFiles);
  const files = (await readdir(directory)).filter(name => /^\d{4}_[a-z0-9_]+\.sql$/u.test(name)).sort();
  if (files.length === 0) throw new Error('No migrations in local application image');

  const { rows: [state] } = await admin.query(`
    SELECT to_regclass('parallax_local.migrations') IS NOT NULL AS tracked,
      to_regclass('public.organizations') IS NOT NULL AS existing_application`);
  if (!state.tracked && state.existing_application) {
    throw new Error('Use the dedicated local application database volume');
  }
  await admin.query(`CREATE SCHEMA IF NOT EXISTS parallax_local;
    CREATE TABLE IF NOT EXISTS parallax_local.migrations (
      filename TEXT PRIMARY KEY, sha256 TEXT NOT NULL
    )`);
  const { rows: applied } = await admin.query('SELECT filename, sha256 FROM parallax_local.migrations ORDER BY filename');
  if (applied.some((migration, index) => migration.filename !== files[index])) {
    throw new Error('Migration history differs from the application image');
  }
  for (const [index, name] of files.entries()) {
    const sql = await readFile(new URL(name, directory), 'utf8');
    const checksum = createHash('sha256').update(sql.replaceAll('\r\n', '\n')).digest('hex');
    if (index < applied.length) {
      if (applied[index].sha256 !== checksum) throw new Error('An applied migration has changed');
      continue;
    }
    phase = name;
    await inTransaction(async () => {
      await admin.query(transactionBody(sql));
      await admin.query('INSERT INTO parallax_local.migrations (filename, sha256) VALUES ($1, $2)', [name, checksum]);
    });
  }
}

async function configureRole({ user, password }) {
  const { rows: [role] } = await admin.query(`
    SELECT rolcanlogin AND NOT rolsuper AND NOT rolbypassrls AND NOT rolcreatedb AND NOT rolcreaterole
      AND NOT rolreplication
      AND NOT EXISTS (SELECT 1 FROM pg_auth_members WHERE member = r.oid)
      AND NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = current_database() AND datdba = r.oid)
      AND NOT EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE c.relowner = r.oid AND n.nspname = 'public') AS restricted
    FROM pg_roles r WHERE rolname = $1`, [user]);
  if (role && !role.restricted) throw new Error('Existing local runtime role has elevated privileges');
  const { rows: [{ literal }] } = await admin.query('SELECT quote_literal($1::text) AS literal', [password]);
  await admin.query(`${role ? 'ALTER' : 'CREATE'} ROLE ${user} LOGIN PASSWORD ${literal}`);
}

try {
  await admin.connect();
  await admin.query("SELECT pg_advisory_lock(hashtextextended('parallax-local-app-bootstrap', 0))");
  phase = 'migrations';
  await migrate();
  phase = 'runtime grants';
  const apiGrants = await readFile(new URL('runtime-grants.sql', dbFiles), 'utf8');
  const workerGrants = await readFile(new URL('worker-grants.sql', dbFiles), 'utf8');
  await inTransaction(async () => {
    await configureRole(apiConfig);
    await configureRole(workerConfig);
    await admin.query(transactionBody(apiGrants).replaceAll(':"api_role"', localRoles.api));
    await admin.query(transactionBody(workerGrants).replaceAll(':"worker_role"', localRoles.worker));
    phase = 'queue schema setup';
    await admin.query(`CREATE SCHEMA IF NOT EXISTS pgboss AUTHORIZATION ${localRoles.worker}`);
    const { rows: [queueSchema] } = await admin.query(`
      SELECT pg_get_userbyid(nspowner) AS owner FROM pg_namespace WHERE nspname = 'pgboss'`);
    if (queueSchema.owner !== localRoles.worker) throw new Error('The queue schema must be owned by the local worker');
  });
  phase = 'queue initialization';
  const boss = new PgBoss({ ...workerConfig, createSchema: false, supervise: false, schedule: false });
  try {
    await boss.start();
  } finally {
    await boss.stop();
  }
  process.stdout.write('Local migrations, restricted roles, and queue are ready.\n');
} catch (error) {
  const sqlState = /^[A-Z0-9]{5}$/u.test(error?.code ?? '') ? ` (${error.code})` : '';
  process.stderr.write(`Local database bootstrap failed during ${phase}${sqlState}. Check the local database and credentials.\n`);
  process.exitCode = 1;
} finally {
  await admin.end();
}
