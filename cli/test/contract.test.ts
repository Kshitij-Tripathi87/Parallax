import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { diffContracts } from '../src/diff.ts';
import { fingerprint, parseContract } from '../src/openapi.ts';

const entrypoint = fileURLToPath(new URL('../src/index.ts', import.meta.url));
const base = {
  openapi: '3.0.3',
  info: { title: 'Fixture', version: '1.0.0' },
  paths: {
    '/customers': { get: { operationId: 'listCustomers', responses: { 200: { $ref: '#/components/responses/List' } } } },
  },
  components: {
    responses: { List: { description: 'Customers', content: { 'application/json': { schema: { type: 'string' } } } } },
  },
};

const parse = (value: unknown) => parseContract(JSON.stringify(value));

test('OpenAPI 3.1 YAML and equivalent JSON have the same canonical fingerprint', () => {
  const yaml = parseContract('openapi: 3.1.0\ninfo: {version: 1.0.0, title: Fixture}\npaths: {}\n');
  const json = parse({ paths: {}, info: base.info, openapi: '3.1.0' });
  assert.equal(fingerprint(yaml), fingerprint(json));
  assert.deepEqual(diffContracts(yaml, json).changes, []);
});

test('reports operation removal and addition with stable fingerprints', () => {
  const baseline = parse(base);
  const candidate = parse({ ...base, paths: { '/people': base.paths['/customers'] } });
  const result = diffContracts(baseline, candidate);
  assert.deepEqual(result.changes.map(change => [change.rule, change.classification]), [
    ['operation.removed', 'potentially_breaking'],
    ['operation.added', 'likely_non_breaking'],
  ]);
  assert.deepEqual(diffContracts(baseline, candidate), result);
});

test('changes to a referenced response reach the operation', () => {
  const updated = structuredClone(base);
  updated.components.responses.List.content['application/json'].schema.type = 'number';
  const result = diffContracts(parse(base), parse(updated));
  assert.equal(result.changes.length, 2);
  assert.equal(result.changes[0].rule, 'operation.responses.changed');
  assert.equal(result.changes[0].pointer, '/paths/~1customers/get/responses');
  assert.equal(result.changes[0].classification, 'review_required');
  assert.equal(result.changes[1].rule, 'response.schema.type.changed');
  assert.equal(result.changes[1].pointer, '/paths/~1customers/get/responses/200/content/application~1json/schema/type');
});

test('distinguishes direction for requiredness, enum expansion and removed fields', () => {
  const content = (schema: unknown) => ({ content: { 'application/json': { schema } } });
  const objectSchema = (required: string[], values: string[], extra: Record<string, unknown>) => ({
    type: 'object', ...(required.length ? { required } : {}), properties: { status: { type: 'string', enum: values }, ...extra },
  });
  const spec = (schema: unknown) => parse({
    ...base,
    paths: { '/updates': { post: {
      requestBody: content(schema),
      responses: { 200: { description: 'Result', ...content(schema) } },
    } } },
  });
  const baseline = spec(objectSchema([], ['open'], { name: { type: 'string' } }));
  const candidate = spec(objectSchema(['status'], ['open', 'closed'], {}));
  const diff = diffContracts(baseline, candidate, 'provider-v1');
  const classifications = Object.fromEntries(diff.changes.map(change => [change.rule, change.classification]));
  assert.equal(classifications['request.schema.requiredness.changed'], 'potentially_breaking');
  assert.equal(classifications['request.schema.enum.added'], 'likely_non_breaking');
  assert.equal(classifications['response.schema.enum.added'], 'potentially_breaking');
  assert.equal(classifications['response.schema.property.removed'], 'potentially_breaking');
  assert.notEqual(diff.changes[0].id, diffContracts(baseline, candidate, 'other-provider').changes[0].id);
});

test('rejects malformed documents, unsupported dialects and external references', () => {
  assert.throws(() => parse({ ...base, paths: [] }), /Schema validation/);
  assert.throws(() => parse({ ...base, openapi: '3.2.0' }), /Only OpenAPI/);
  assert.throws(() => parse({ ...base, paths: { '/external': { $ref: 'other.yaml#/path' } } }), /document-local/);
  assert.throws(() => parse({ ...base, paths: { '/missing': { $ref: '#/constructor' } } }), /Unresolved/);
  assert.throws(() => parseContract('openapi: 3.1.0\nopenapi: 3.0.3\n'), /Invalid JSON\/YAML/);
  assert.throws(() => parseContract('openapi: 3.1.0\ninfo: &info {version: 1.0.0, title: Fixture}\npaths: *info'), /unsupported YAML/);
});

test('CLI initializes without overwriting and analyzes configured local inputs', () => {
  const directory = mkdtempSync(join(tmpdir(), 'parallax-test-'));
  const invoke = (...args: string[]) => spawnSync(process.execPath, [entrypoint, ...args], {
    cwd: directory, encoding: 'utf8',
  });
  try {
    const configPath = join(directory, 'parallax.config.json');
    const initialized = invoke('init');
    assert.equal(initialized.status, 0, initialized.stderr);
    assert.equal(invoke('init').status, 2);
    assert.equal(invoke('config', 'validate').status, 0);
    writeFileSync(join(directory, 'baseline.openapi.json'), JSON.stringify(base));
    writeFileSync(join(directory, 'candidate.openapi.json'), JSON.stringify({ ...base, paths: {} }));

    const comparison = invoke('analyze');
    assert.equal(comparison.status, 0, comparison.stderr);
    assert.equal(comparison.stderr, '');
    const result = JSON.parse(comparison.stdout);
    assert.equal(result.contractPairs[0].comparison.changes[0].rule, 'operation.removed');
    assert.match(result.contractPairs[0].comparison.baselineRawHash, /^sha256:[0-9a-f]{64}$/);
    assert.equal(invoke('upload').status, 4);

    const config = JSON.parse(readFileSync(configPath, 'utf8'));
    config.policy = { failOnConfirmedImpact: true };
    writeFileSync(configPath, JSON.stringify(config));
    assert.equal(invoke('analyze').status, 4);

    delete config.policy;
    config.contracts[0].candidate = entrypoint;
    writeFileSync(configPath, JSON.stringify(config));
    assert.equal(invoke('analyze').status, 3);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
