import { spawnSync } from 'node:child_process';
import process from 'node:process';

const expectedNode = '26.13.0';
const expectedNpm = 'npm/11.20.0';
if (process.versions.node !== expectedNode) {
  process.stderr.write('Local mock rehearsal requires Node ' + expectedNode + '; found ' + process.versions.node + '.\n');
  process.exit(2);
}
const npmAgent = (process.env.npm_config_user_agent ?? '').split(/\s+/u, 1)[0];
if (npmAgent !== expectedNpm) {
  process.stderr.write('Run this command through the pinned npm 11.20.0 workspace script.\n');
  process.exit(2);
}

const systemVariables = new Set(['PATH', 'SYSTEMROOT', 'TEMP', 'TMP', 'TMPDIR']);
const childEnv = Object.fromEntries(Object.entries(process.env).filter(([name]) => systemVariables.has(name.toUpperCase())));
childEnv.PARALLAX_AI_ENABLED = 'false';
childEnv.PARALLAX_LOCAL_MOCK_REHEARSAL = '1';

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
