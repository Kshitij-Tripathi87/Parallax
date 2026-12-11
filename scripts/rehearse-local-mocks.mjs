import { spawnSync } from 'node:child_process';
import process from 'node:process';

const expectedNode = '26.13.0';
const expectedNpm = 'npm/11.20.0';
if (process.versions.node !== expectedNode) {
  process.stderr.write('Local mock rehearsal requires Node ' + expectedNode + '; found ' + process.versions.node + '.\n');
  process.exit(2);
}
if (!(process.env.npm_config_user_agent ?? '').startsWith(expectedNpm)) {
  process.stderr.write('Run this command through the pinned npm 11.20.0 workspace script.\n');
  process.exit(2);
}

const childEnv = { ...process.env, PARALLAX_AI_ENABLED: 'false', PARALLAX_LOCAL_MOCK_REHEARSAL: '1' };
const removed = [
  'PARALLAX_OPENAI_API_KEY',
  'OPENAI_API_KEY',
  'PARALLAX_EXPLANATION_PROVIDER_KEY',
  'PARALLAX_EXPLANATION_PROVIDER_URL',
  'PARALLAX_EXPLANATION_PROVIDER_TOKEN',
  'PARALLAX_BROWSER_OIDC_CLIENT_SECRET',
  'PARALLAX_BROWSER_OIDC_STATE_KEY',
  'PARALLAX_DATABASE_URL',
  'PARALLAX_WORKER_DATABASE_URL',
  'PARALLAX_TEST_DATABASE_URL',
  'PARALLAX_DB_PASSWORD',
  'GOOGLE_APPLICATION_CREDENTIALS',
  'GITHUB_TOKEN',
  'GH_TOKEN',
  'HTTP_PROXY',
  'HTTPS_PROXY',
  'ALL_PROXY',
  'http_proxy',
  'https_proxy',
  'all_proxy',
];
for (const name of removed) delete childEnv[name];

process.stdout.write('PARALLAX local mock rehearsal\n');
process.stdout.write('Node: ' + process.versions.node + '; npm: 11.20.0\n');
process.stdout.write('Runtime AI flag: false\n');
process.stdout.write('Real OIDC, model, database and cloud credentials: not passed to test processes\n');
process.stdout.write('Expected provider/network behavior: in-process mock only\n\n');

const files = [
  'apps/api/test/sign-in.test.ts',
  'apps/api/test/configured-sign-in-mock.test.ts',
  'apps/api/test/explanation.test.ts',
  'apps/worker/test/provider.test.ts',
];
const result = spawnSync(process.execPath, ['--test', ...files], {
  cwd: process.cwd(),
  env: childEnv,
  stdio: 'inherit',
});
if (result.error) {
  process.stderr.write('Could not start local mock tests: ' + result.error.message + '\n');
  process.exit(2);
}
process.exit(result.status ?? 1);
