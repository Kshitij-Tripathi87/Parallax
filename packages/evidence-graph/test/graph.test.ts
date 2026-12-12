import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertGraphShape, GraphError, type NodeIdentity, type EdgeType } from '@parallax/evidence-contracts';
import { execFileSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { assertFinalizedGraph, buildSyntheticGraph, canonicalJson, digest, normalizeRepositoryPath, scopeIdentity,
  snapshotIdentity, type SyntheticGraphInput } from '../src/index.ts';

const contractDigest = digest('fixture contract');
const context = {
  schemaVersion: 1,
  mode: 'synthetic_fixture',
  organizationId: 'fixture-org',
  repositoryId: 'fixture-repo',
  repositoryLocator: 'fixture/example',
  analysisRunId: 'fixture-run',
  commitSha: 'unbound_local_fixture',
  contractDigest,
  analyzerName: 'fixture-analyzer',
  analyzerVersion: '1',
  adapterName: 'fixture-adapter',
  adapterVersion: '1',
  graphBuilderVersion: '1',
  impactRuleSetVersion: '1',
  scope: {
    includeRoots: ['src'], excludeRoots: ['src/generated'], languages: ['typescript'],
    fileCount: 1, limits: { maxFiles: 10, maxFileBytes: 2048, maxTotalBytes: 8192 }, limitations: ['fixture_only'],
  },
  createdAt: '2026-12-10T00:00:00Z',
} as const;
const build = (input = fixture()) => buildSyntheticGraph(context, input);
const evidence = { producerName: context.analyzerName, producerVersion: '1', ruleId: 'fixture.rule', ruleVersion: '1',
  reasonCode: 'synthetic_mapping', limitations: ['fixture_only'], confidence: 'uncertain' as const };

function fixture(): SyntheticGraphInput {
  const pointer = '/paths/~1v1~1checkout~1sessions/post';
  return {
    nodes: [
      { key: 'operation', node: { type: 'contract_operation', attributes: { method: 'POST', path: '/v1/checkout/sessions', pointer } }, evidence },
      { key: 'change', node: { type: 'contract_change', attributes: { changeId: digest('fixture change'), ruleId: 'operation.removed', pointer, contractDigest } }, evidence },
      { key: 'sdk', node: { type: 'sdk_operation', attributes: { symbol: 'fixture.session.create' } }, evidence },
    ],
    edges: [
      { source: '$contract', target: 'operation', type: 'CONTAINS', evidence },
      { source: 'operation', target: 'change', type: 'CHANGED_IN', evidence },
      { source: 'operation', target: 'sdk', type: 'MAPS_TO', evidence },
    ],
  };
}

test('PAR-EG-01-001 PAR-EG-17-001 PAR-EG-48-001 finalizes an in-scope fixture with complete provenance', () => {
  const graph = build();
  assert.equal(graph.nodes.length, 7);
  assert.equal(graph.edges.length, 3);
  assert.equal(graph.finalizationState, 'finalized');
  assert.ok(graph.edges.every(edge => edge.evidenceClass === 'fixture' && edge.confidence === 'uncertain'));
  assert.ok(Object.isFrozen(graph.nodes[0].attributes));
  assertFinalizedGraph(graph, structuredClone(graph.context));
});

for (const [id, field, value] of [
  ['PAR-EG-18-002', 'organizationId', 'other-org'], ['PAR-EG-19-003', 'repositoryId', 'other-repo'],
  ['PAR-EG-20-004', 'analysisRunId', 'other-run'], ['PAR-EG-21-005', 'commitSha', 'a'.repeat(40)],
  ['PAR-EG-22-006', 'contractDigest', digest('other contract')], ['PAR-EG-23-007', 'mode', 'customer_authorized'],
  ['PAR-EG-51-004', 'commitSha', '2'.repeat(40)], ['PAR-EG-52-005', 'analysisRunId', 'wrong-provenance-run'],
  ['PAR-EG-53-006', 'contractDigest', digest('wrong provenance contract')],
] as const) {
  test(`${id} rejects a caller-supplied ${field} mismatch`, () => {
    const graph = build();
    assert.throws(() => assertFinalizedGraph(graph, { ...graph.context, [field]: value }), /GRAPH_SCOPE_MISMATCH/u);
  });
}

const location = { path: 'src/app.ts', startLine: 1, startColumn: 1, endLine: 1, endColumn: 2, symbol: 'create', contentDigest: digest('source') };
const additions: Array<[string, string, NodeIdentity]> = [
  ['PAR-EG-27-003', 'schema', { type: 'contract_schema', attributes: { pointer: '/components/schemas/Request' } }],
  ['PAR-EG-29-005', 'package', { type: 'sdk_package', attributes: { packageName: 'fixture-sdk' } }],
  ['PAR-EG-30-006', 'sdkVersion', { type: 'sdk_version', attributes: { packageName: 'fixture-sdk', version: '1.0.0', integrity: 'sha512-fixture' } }],
  ['PAR-EG-31-007', 'file', { type: 'source_file', attributes: { path: location.path, digest: location.contentDigest } }],
  ['PAR-EG-32-008', 'call', { type: 'call_site', attributes: { location, symbol: 'create' } }],
  ['PAR-EG-33-009', 'test', { type: 'test_case', attributes: { location, name: 'create test' } }],
  ['', 'sdkType', { type: 'sdk_type', attributes: { symbol: 'CreateResult' } }],
  ['', 'reference', { type: 'property_reference', attributes: { location, symbol: 'result.id' } }],
  ['', 'check', { type: 'verification_check', attributes: { checkId: 'test-check', commitSha: 'a'.repeat(40), conclusion: 'pending' } }],
];
for (const [id, type] of [
  ['PAR-EG-25-001', 'contract_version'], ['PAR-EG-26-002', 'contract_operation'], ['PAR-EG-28-004', 'contract_change'],
] as const) test(`${id} validates ${type}`, () => assert.equal(build().nodes.filter(node => node.type === type).length, 1));
for (const [id, key, node] of additions.filter(([caseId]) => caseId)) {
  test(`${id} validates ${node.type}`, () => {
    const input = fixture();
    input.nodes.push({ key, node, evidence });
    assert.ok(build(input).nodes.some(item => item.type === node.type));
  });
}

const relations: Array<[string, EdgeType, string, string]> = [
  ['PAR-EG-35-001', 'CONTAINS', '$contract', 'schema'], ['PAR-EG-36-002', 'CHANGED_IN', 'schema', 'change'],
  ['PAR-EG-37-003', 'MAPS_TO', 'operation', 'sdk'], ['PAR-EG-38-004', 'RETURNS_TYPE', 'sdk', 'sdkType'],
  ['PAR-EG-39-005', 'USES', 'call', 'sdk'], ['PAR-EG-40-006', 'REFERENCES', 'reference', 'sdkType'],
  ['PAR-EG-41-007', 'DERIVED_FROM', 'call', 'file'], ['PAR-EG-42-008', 'ANALYZED_AT', 'call', '$commit'],
  ['PAR-EG-43-009', 'COVERED_BY', 'call', 'test'], ['PAR-EG-44-010', 'VERIFIED_BY', '$commit', 'check'],
];
for (const [id, type, source, target] of relations) {
  test(`${id} validates ${type} with provenance`, () => {
    const input = fixture();
    input.nodes.push(...additions.map(([, key, node]) => ({ key, node, evidence })));
    input.edges = [{ type, source, target, evidence }];
    const graph = build(input);
    assert.equal(graph.edges[0].type, type);
    assert.ok(graph.provenance.some(item => item.id === graph.edges[0].provenanceId));
  });
}

test('PAR-EG-34-010 PAR-EG-45-011 PAR-EG-46-012 PAR-EG-47-013 reject duplicate nodes and invalid edges', () => {
  const input = fixture();
  input.nodes.push({ ...input.nodes[0], key: 'different-key-same-node' });
  assert.throws(() => build(input), /GRAPH_DUPLICATE/u);
  for (const endpoint of ['source', 'target'] as const) {
    const dangling = fixture();
    dangling.edges[0][endpoint] = 'missing';
    assert.throws(() => build(dangling), /GRAPH_DANGLING_ENDPOINT/u);
  }
  const graph = build();
  assert.throws(() => assertGraphShape({ ...graph, edges: [{ ...graph.edges[0], type: 'UNKNOWN' }] }), /GRAPH_SCHEMA_INVALID/u);
});

test('PAR-EG-24-008 PAR-EG-49-002 PAR-EG-50-003 reject incomplete provenance and unbound hosted commits', () => {
  const graph = build();
  assert.throws(() => assertGraphShape({ ...graph, context: { ...graph.context, mode: 'customer_authorized' } }));
  const { ruleId: _rule, ...missingRule } = graph.provenance[0];
  const { artifactDigest: _artifact, ...missingArtifact } = graph.provenance[0];
  for (const record of [missingRule, missingArtifact]) assert.throws(() => assertGraphShape({ ...graph, provenance: [record] }));
});

test('PAR-EG-54-007 PAR-EG-55-008 PAR-EG-56-009 PAR-EG-89-006 PAR-EG-90-007 PAR-EG-92-009 reject private paths and unsafe JSON', () => {
  for (const path of ['/Users/private/project/index.ts', '/home/private/index.ts', 'C:/Users/private/index.ts']) {
    const input = fixture();
    input.nodes[0].evidence = { ...evidence, location: { ...location, path } };
    assert.throws(() => build(input), /GRAPH_PATH_INVALID/u);
  }
  for (const json of ['{"__proto__":{}}', '{"constructor":{}}', '{"access_token":"fixture-only"}', '{"secret":"fixture-only"}']) {
    assert.throws(() => canonicalJson(JSON.parse(json)), /GRAPH_JSON_INVALID/u);
  }
  let nested: unknown = true;
  for (let depth = 0; depth < 40; depth++) nested = { child: nested };
  assert.throws(() => canonicalJson(nested), /GRAPH_LIMIT_EXCEEDED/u);
});

test('PAR-EG-96-003 PAR-EG-98-005 PAR-EG-99-006 PAR-EG-100-007 replay preserves canonical graph identity', () => {
  const original = build();
  const input = fixture();
  input.edges.push(structuredClone(input.edges[0]));
  assert.deepEqual(build(input), original);
  input.edges.at(-1)!.evidence = { ...evidence, ruleId: 'conflict' };
  assert.throws(() => build(input), /GRAPH_DUPLICATE/u);
  assert.equal(snapshotIdentity({ ...original, nodes: original.nodes.map(node => ({ ...node, provenanceIds: [...node.provenanceIds] })), edges: [...original.edges],
    provenance: [...original.provenance].reverse().map(item => ({ ...item, limitations: [...item.limitations] })) }), original.digest);
  const module = new URL('../src/index.ts', import.meta.url).href;
  const source = `import { digest } from ${JSON.stringify(module)}; console.log(digest({b:1,a:"é"}));`;
  const child = execFileSync(process.execPath, ['--input-type=module', '-e', source], { encoding: 'utf8', timeout: 5000 });
  assert.equal(child.trim(), digest({ a: 'é', b: 1 }));
});

test('PAR-EG-X-004 PAR-EG-X-005 adapter and analyzer upgrades rebuild scoped evidence identities', () => {
  const before = build();
  const adapterChanged = buildSyntheticGraph({ ...context, adapterVersion: '2' }, fixture());
  const reanalyzed = fixture();
  for (const record of [...reanalyzed.nodes, ...reanalyzed.edges]) {
    record.evidence = { ...record.evidence, producerVersion: '2' };
  }
  const analyzerChanged = buildSyntheticGraph({ ...context, analyzerVersion: '2' }, reanalyzed);
  for (const upgraded of [adapterChanged, analyzerChanged]) {
    assert.notEqual(upgraded.digest, before.digest);
    assert.notEqual(upgraded.scopeId, before.scopeId);
    assert.ok(upgraded.provenance.every(record => before.provenance.every(prior => prior.id !== record.id)));
  }
  assert.equal(adapterChanged.context.adapterVersion, '2');
  assert.ok(analyzerChanged.provenance.every(record => record.producerVersion === '2'));
});

test('PAR-EG-X-017 Windows and POSIX evidence paths replay to the same digest', () => {
  const graphFor = (path: string) => {
    const input = fixture();
    input.nodes.push({ key: 'file', node: { type: 'source_file', attributes: {
      path, digest: location.contentDigest,
    } }, evidence: { ...evidence, location: { ...location, path } } });
    return build(input);
  };
  const posix = graphFor('src/nested/file.ts');
  const windows = graphFor('src\\nested\\file.ts');
  assert.equal(posix.digest, windows.digest);
  assert.deepEqual(posix, windows);
});

test('PAR-EG-138-001 PAR-EG-139-002 accepts the published graph size limits and rejects values over them', t => {
  const input = fixture();
  for (let n = 1; n <= 3; n++) {
    const key = `sdk-extra-${n}`;
    input.nodes.push({ key, node: { type: 'sdk_operation', attributes: { symbol: key } }, evidence });
  }
  for (let n = 0; n < 9990; n++) {
    const key = `call-${n}`;
    input.nodes.push({ key, node: { type: 'call_site', attributes: { location, symbol: key } }, evidence });
  }
  const targets = ['sdk', 'sdk-extra-1', 'sdk-extra-2'];
  for (let n = 0; n < 24997; n++) {
    input.edges.push({ type: 'USES', source: `call-${Math.floor(n / targets.length)}`, target: targets[n % targets.length], evidence });
  }
  const started = performance.now();
  const graph = build(input);
  assert.equal(graph.nodes.length, 10_000);
  assert.equal(graph.edges.length, 25_000);
  t.diagnostic(`Size-limit build completed in ${Math.round(performance.now() - started)} ms. This run measures the local size-limit check.`);
  assert.throws(() => build({ ...input, nodes: [...input.nodes, input.nodes[0]] }), /GRAPH_LIMIT_EXCEEDED/u);
  assert.throws(() => build({ ...input, edges: [...input.edges, input.edges[0]] }), /GRAPH_LIMIT_EXCEEDED/u);
});

test('PAR-EG-143-006 limits canonical string allocation across repeated entries', () => {
  const block = 'x'.repeat(1024 * 1024);
  assert.throws(() => canonicalJson(Array(41).fill(block)), /GRAPH_LIMIT_EXCEEDED/u);
});

test('PAR-EG-03-003, PAR-EG-04-004 and PAR-EG-07-007 reject invalid DTOs', () => {
  const graph = build();
  for (const invalid of [
    { ...graph, rawExtra: true },
    { ...graph, context: { ...graph.context, repositoryLocator: 'x'.repeat(211) } },
    { ...graph, edges: [{ ...graph.edges[0], confidence: 'green' }] },
    { ...graph, context: { ...graph.context, mode: 'customer_authorized' } },
  ]) {
    assert.throws(() => assertGraphShape(invalid), GraphError);
  }
});

test('PAR-EG-02-002, PAR-EG-05-005, PAR-EG-06-006 and PAR-EG-08-008 reject malformed inputs', () => {
  const graph = build();
  const { commitSha: _removed, ...incomplete } = graph.context;
  assert.throws(() => assertGraphShape({ ...graph, context: incomplete }), /GRAPH_SCHEMA_INVALID/u);
  assert.throws(() => assertGraphShape({ ...graph, provenance: Array(35_001).fill(graph.provenance[0]) }),
    /GRAPH_LIMIT_EXCEEDED/u);
  assert.throws(() => assertGraphShape({ ...graph, digest: 'sha256:invalid' }), /GRAPH_SCHEMA_INVALID/u);
  let nested: unknown = true;
  for (let i = 0; i < 40; i++) nested = { child: nested };
  assert.throws(() => canonicalJson(nested), /GRAPH_LIMIT_EXCEEDED/u);
});

test('PAR-EG-09-001 PAR-EG-10-002 PAR-EG-11-003 PAR-EG-12-004 PAR-EG-13-005 PAR-EG-14-006 PAR-EG-15-007 PAR-EG-16-008 PAR-EG-94-001 PAR-EG-95-002 PAR-EG-97-004 PAR-EG-101-008 identity and replay invariants', () => {
  const first = build();
  const input = fixture();
  input.nodes.reverse();
  input.edges.reverse();
  assert.deepEqual(build(input), first);
  const later = buildSyntheticGraph({ ...structuredClone(first.context), mode: 'synthetic_fixture', createdAt: '2026-12-10T09:00:00Z' }, input);
  assert.equal(first.digest, later.digest);
  for (const field of ['organizationId', 'repositoryId', 'analysisRunId', 'commitSha', 'adapterVersion', 'analyzerVersion', 'contractDigest'] as const) {
    assert.notEqual(scopeIdentity(structuredClone(first.context)), scopeIdentity({ ...structuredClone(first.context), [field]: 'different' }));
  }
  assert.equal(canonicalJson({ z: ['e\u0301'], a: 1 }), '{"a":1,"z":["é"]}');
  assert.throws(() => canonicalJson({ é: 1, é: 2 }), /GRAPH_JSON_INVALID/u);
  assert.throws(() => canonicalJson({ number: 0.5 }), /GRAPH_JSON_INVALID/u);
  assert.throws(() => canonicalJson(JSON.parse('{"__proto__":{}}')), /GRAPH_JSON_INVALID/u);
});

test('accepts acyclic SUPERSEDES edges between nodes of the same type', () => {
  const input = fixture();
  input.nodes.push({
    key: 'previous-operation',
    node: { type: 'contract_operation', attributes: {
      method: 'POST', path: '/v1/checkout/sessions/legacy', pointer: '/paths/~1v1~1checkout~1sessions~1legacy/post',
    } },
    evidence,
  });
  input.edges.push({ source: 'operation', target: 'previous-operation', type: 'SUPERSEDES', evidence });
  const graph = build(input);
  assert.equal(graph.edges.filter(edge => edge.type === 'SUPERSEDES').length, 1);
  assertFinalizedGraph(graph, structuredClone(graph.context));
});

test('PAR-EG-60-004 scope, dangling edges, duplicate relations, cyclic and fixture confidence fails closed', () => {
  const graph = build();
  const expected = structuredClone(graph.context);
  assert.throws(() => assertFinalizedGraph(graph, { ...expected, organizationId: 'other' }), /GRAPH_SCOPE_MISMATCH/u);
  assert.throws(() => assertFinalizedGraph(graph, { ...expected, scope: { ...expected.scope, includeRoots: ['other'] } }),
    /GRAPH_SCOPE_MISMATCH/u);
  assert.throws(() => assertFinalizedGraph({ ...graph, digest: digest('tampered') }, expected), /GRAPH_ID_MISMATCH/u);
  const dangling = fixture();
  dangling.edges[0].target = 'missing';
  assert.throws(() => build(dangling), /GRAPH_DANGLING_ENDPOINT/u);
  const duplicates = fixture();
  duplicates.edges.push({ ...duplicates.edges[0], evidence: { ...evidence, ruleId: 'duplicate' } });
  assert.throws(() => build(duplicates), /GRAPH_DUPLICATE/u);
  const cycle = fixture();
  cycle.edges.push({ source: 'operation', target: 'operation', type: 'SUPERSEDES', evidence });
  assert.throws(() => build(cycle), /GRAPH_CYCLE/u);
  const fabricated = fixture();
  Object.assign(fabricated.edges[0].evidence = { ...evidence }, { confidence: 'confirmed' });
  assert.throws(() => build(fabricated), /GRAPH_INVALID_CONFIDENCE/u);
});

test('PAR-EG-84-001 PAR-EG-85-002 PAR-EG-86-003 PAR-EG-87-004 reject absolute and unsafe repository paths', () => {
  assert.equal(normalizeRepositoryPath('src\\file.ts'), 'src/file.ts');
  for (const path of ['src/../outside.ts', '/etc/passwd', 'C:\\file.ts', '\\\\host\\file.ts', 'src/NUL.ts', 'src//file.ts']) {
    assert.throws(() => normalizeRepositoryPath(path), /GRAPH_PATH_INVALID/u);
  }
  const input = fixture();
  input.nodes.push({ key: 'outside', node: { type: 'source_file',
    attributes: { path: 'src/generated/file.ts', digest: digest('content') } }, evidence });
  assert.throws(() => build(input), /GRAPH_PATH_INVALID/u);
});
