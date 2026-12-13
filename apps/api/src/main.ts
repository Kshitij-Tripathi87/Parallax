import { Pool } from 'pg';
import { createApi } from './app.ts';
import { postgresIntakeStore } from './intake.ts';
import { createCiVerifier } from './oidc.ts';
import { postgresGraphReads } from './reads.ts';
import { configuredSignIn } from './sign-in.ts';
import { postgresExplanationJobs } from './explanation-jobs.ts';
import { postgresEvidenceRevision } from './evidence-stream.ts';
import { postgresWorkspaceReads } from './workspaces.ts';

const connectionString = process.env.PARALLAX_DATABASE_URL;
const audience = process.env.PARALLAX_CI_AUDIENCE;
const localCompose = process.env.PARALLAX_LOCAL_COMPOSE === 'true';
const port = Number(process.env.PORT ?? '3001');
if (!connectionString || (!localCompose && !audience) || !Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('API requires PARALLAX_DATABASE_URL and a valid port, plus PARALLAX_CI_AUDIENCE outside local Compose');
}
const pool = new Pool({ connectionString, max: 8, connectionTimeoutMillis: 3000, query_timeout: 5000, statement_timeout: 4500 });
async function ready() {
  const result = await pool.query<{ ready: boolean }>(`
    SELECT NOT rolsuper AND NOT rolbypassrls AND
      to_regclass('public.ci_report_intake') IS NOT NULL AND to_regclass('public.repository_read_grants') IS NOT NULL AND
      pg_get_userbyid((SELECT relowner FROM pg_class WHERE oid = to_regclass('public.ci_report_intake'))) <> current_user AS ready
    FROM pg_roles WHERE rolname = current_user`);
  return result.rows[0]?.ready === true;
}
function browserSignIn() {
  if (localCompose) return undefined;
  const names = ['ISSUER', 'AUTHORIZE_URL', 'TOKEN_URL', 'JWKS_URL', 'CLIENT_ID', 'CLIENT_SECRET', 'PUBLIC_ORIGIN', 'STATE_KEY'] as const;
  const values = names.map(name => process.env[`PARALLAX_BROWSER_OIDC_${name}`]);
  if (values.every(value => value === undefined)) return undefined;
  const [issuer, authorizeUrl, tokenUrl, keysUrl, clientId, clientSecret, publicOrigin, stateKey] = values;
  if (!issuer || !authorizeUrl || !tokenUrl || !keysUrl || !clientId || !clientSecret || !publicOrigin || !stateKey ||
    !/^[a-fA-F0-9]{64}$/u.test(stateKey)) throw new Error('Incomplete browser OIDC configuration');
  return configuredSignIn(pool, { issuer, authorizeUrl, tokenUrl, keysUrl, clientId, clientSecret, publicOrigin,
    stateKey: Buffer.from(stateKey, 'hex') });
}
const publicOrigin = localCompose ? undefined : process.env.PARALLAX_BROWSER_OIDC_PUBLIC_ORIGIN;
const verifyCi = !localCompose && audience ? createCiVerifier(audience) : async () => { throw new Error('CI_IDENTITY_INVALID'); };
const app = createApi({ verifyCi, intake: postgresIntakeStore(pool), readGraph: postgresGraphReads(pool),
  evidenceRevision: postgresEvidenceRevision(pool), workspaceReads: postgresWorkspaceReads(pool), ready, signIn: browserSignIn(),
  explanationJobs: publicOrigin ? postgresExplanationJobs(pool, publicOrigin, process.env.PARALLAX_AI_ENABLED === 'true') : undefined });
try {
  if (!await ready()) throw new Error('API database migration or restricted runtime role missing');
  await app.listen({ host: process.env.PARALLAX_API_HOST ?? '127.0.0.1', port });
} catch (error) {
  await pool.end();
  throw error;
}
async function stop() {
  await app.close();
  await pool.end();
}
process.once('SIGINT', () => void stop());
process.once('SIGTERM', () => void stop());
