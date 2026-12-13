import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { run } from 'node:test';

const output = resolve(process.env.PARALLAX_MATRIX_OUTPUT ?? '.parallax/parallax-validation-matrix.json');
await mkdir(dirname(output), { recursive: true });
const combinationOutput = `${output}.combinations-${process.pid}`;
process.env.PARALLAX_MATRIX_OUTPUT = combinationOutput;
const packages = new Map([
  ['apps/api/test', '@parallax/api'],
  ['apps/worker/test', '@parallax/worker'],
  ['apps-web/test', '@parallax/console'],
  ['packages/evidence-contracts/test', '@parallax/evidence-contracts'],
  ['cli/test', '@parallax/cli'],
  ['packages/evidence-graph/test', '@parallax/evidence-graph'],
  ['packages/impact-engine/test', '@parallax/impact-engine'],
]);
const files = new Map();
for (const [directory, name] of packages) {
  for (const file of await readdir(directory)) {
    if (/\.test\.(?:ts|mjs)$/u.test(file)) files.set(resolve(directory, file), name);
  }
}

const namedResults = new Map();
const counts = { passed: 0, failed: 0, skipped: 0 };
for await (const event of run({ files: [...files.keys()] })) {
  if (event.type !== 'test:pass' && event.type !== 'test:fail') continue;
  const { name, details, file, skip, todo } = event.data;
  if (details.type === 'suite') continue;
  const status = event.type === 'test:fail' ? 'failed' : skip || todo ? 'skipped' : 'passed';
  counts[status]++;
  process.stdout.write(`${status} ${name}\n`);
  if (status === 'failed' && details.error) process.stderr.write(`${details.error.message}\n`);
  for (const id of name.matchAll(/\bPAR-EG-(?:\d{2,3}|X)-\d{3}\b/gu)) {
    const previous = namedResults.get(id[0]);
    if (previous?.status === 'failed') continue;
    namedResults.set(id[0], { status, package: file ? files.get(resolve(file)) : undefined, durationMs: details.duration_ms,
      knownLimitations: ['Evidence is limited to the test named in this result.'] });
  }
}

let inventory;
try {
  inventory = JSON.parse(await readFile(combinationOutput, 'utf8'));
  await unlink(combinationOutput);
} catch (error) {
  if (!counts.failed || error.code !== 'ENOENT') throw error;
  inventory = { cases: [], matrixError: 'Combination execution did not produce an inventory.' };
}
for (const entry of inventory.cases) {
  const result = namedResults.get(entry.testId);
  if (result) Object.assign(entry, result);
}
await writeFile(output, JSON.stringify(inventory, null, 2));
console.log(JSON.stringify({ ...counts, publishedRows: inventory.cases.length,
  namedAttested: [...namedResults.values()].filter(result => result.status === 'passed').length }));
if (process.env.PARALLAX_MATRIX_REQUIRE_ALL === '1') {
  const open = inventory.cases.filter(entry => entry.status !== 'passed' && entry.status !== 'passed_local');
  const catalog = JSON.parse(await readFile(resolve('packages/impact-engine/test/matrix-catalog.json'), 'utf8'));
  const expectedCaseCount = catalog.combinationCount + catalog.namedCases.length;
  const uniqueCaseIds = new Set(inventory.cases.map(entry => entry.testId));
  if (!Number.isSafeInteger(expectedCaseCount) || expectedCaseCount < 1 ||
    inventory.cases.length !== expectedCaseCount || uniqueCaseIds.size !== expectedCaseCount) {
    console.error(`Validation inventory must contain ${expectedCaseCount} distinct case IDs from the current catalogue; received ${inventory.cases.length} rows and ${uniqueCaseIds.size} unique IDs.`);
    process.exitCode = 1;
  }
  if (open.length) {
    console.error(`Unattested validation cases: ${open.map(entry => entry.testId).join(', ')}`);
    process.exitCode = 1;
  }
}
if (counts.failed) process.exitCode = 1;
