import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { performance } from 'node:perf_hooks';
import { buildSyntheticGraph, digest, edgeIdentity, nodeIdentity, provenanceIdentity, scopeIdentity,
  snapshotIdentity, type SyntheticGraphInput } from '@parallax/evidence-graph';
import type { GraphContext, ProvenanceInput } from '@parallax/evidence-contracts';
import { classifyStructuralChange, evaluateImpact } from '../src/index.ts';

const contractDigest = digest('contract');
const changeId = digest('change');
const evidence = { producerName: 'fixture', producerVersion: '1', ruleId: 'fixture.mapped', ruleVersion: '1',
  reasonCode: 'fixture_only', limitations: [], confidence: 'probable' as const };
const input: SyntheticGraphInput = {
  nodes: [
    { key: 'change', node: { type: 'contract_change', attributes: { changeId, ruleId: 'operation.removed',
      pointer: '/paths/~1checkout/post', contractDigest } }, evidence },
    { key: 'operation', node: { type: 'contract_operation', attributes: { method: 'POST',
      path: '/checkout', pointer: '/paths/~1checkout/post' } }, evidence },
    { key: 'sdk', node: { type: 'sdk_operation', attributes: { symbol: 'sessions.create' } }, evidence },
    { key: 'call', node: { type: 'call_site', attributes: { symbol: 'create', location: {
      path: 'src/routes.ts', startLine: 1, endLine: 1, startColumn: 1, endColumn: 3, symbol: 'create',
      contentDigest: digest('source'),
    } } }, evidence },
  ],
  edges: [
    { source: 'operation', target: 'change', type: 'CHANGED_IN', evidence },
    { source: 'operation', target: 'sdk', type: 'MAPS_TO', evidence },
    { source: 'call', target: 'sdk', type: 'USES', evidence },
  ],
};
const context = {
  schemaVersion: 1, mode: 'synthetic_fixture', organizationId: 'fixture-org', repositoryId: 'fixture-repo',
  repositoryLocator: 'fixture/repo', analysisRunId: 'fixture-run', commitSha: 'unbound_local_fixture',
  contractDigest, analyzerName: 'fixture', analyzerVersion: '1', adapterName: 'fixture-adapter', adapterVersion: '1',
  graphBuilderVersion: '1', impactRuleSetVersion: '1', createdAt: '2026-12-10T00:00:00Z',
  scope: { includeRoots: ['src'], excludeRoots: [], fileCount: 1, languages: ['typescript'],
    limits: { maxFiles: 1, maxFileBytes: 1024, maxTotalBytes: 1024 }, limitations: ['synthetic_fixture'] },
} as const;

test('PAR-EG-65-001 operation-removal golden case retains three provenance edges and independent impact axes', () => {
  const graph = buildSyntheticGraph(context, input);
  const assessment = evaluateImpact(graph, graph.context, changeId);
  assert.deepEqual(assessment, evaluateImpact(graph, graph.context, changeId));
  assert.equal(assessment.structuralSeverity, 'breaking');
  assert.equal(assessment.sourceImpactState, 'uncertain');
  assert.equal(assessment.runtimeImpactState, 'not_assessed');
  assert.equal(assessment.testCoverageState, 'not_observed');
  assert.equal(assessment.paths.length, 1);
  assert.deepEqual(assessment.paths[0].edgeIds.map(id => graph.edges.find(edge => edge.id === id)?.type),
    ['CHANGED_IN', 'MAPS_TO', 'USES']);
  const require = createRequire(import.meta.url);
  const ajvFromContracts = createRequire(require.resolve('@parallax/evidence-contracts'));
  const Draft2020 = ajvFromContracts('ajv/dist/2020');
  const addFormats = ajvFromContracts('ajv-formats');
  const verify = addFormats(new Draft2020()).compile(require('@parallax/evidence-contracts/impact-schema'));
  assert.equal(verify(assessment), true, JSON.stringify(verify.errors));
});

test('PAR-EG-72-008 missing links and traversal limits never change severity or signal positive verification', () => {
  const unlinked = buildSyntheticGraph(context, { ...input, edges: input.edges.slice(0, 2) });
  const result = evaluateImpact(unlinked, unlinked.context, changeId);
  assert.equal(result.sourceImpactState, 'no_evidence');
  assert.equal(result.structuralSeverity, 'breaking');
  const graph = buildSyntheticGraph(context, input);
  const truncated = evaluateImpact(graph, graph.context, changeId, { maxEdges: 1 });
  assert.equal(truncated.sourceImpactState, 'unsupported');
  assert.equal(truncated.testCoverageState, 'incomplete');
  assert.deepEqual(truncated.paths, []);
  assert.ok(truncated.reasonCodes.includes('TRAVERSAL_LIMIT_REACHED'));
});

test('PAR-EG-69-005 PAR-EG-71-007 enum removal is direction-aware and unknown rules stay unknown', () => {
  assert.equal(classifyStructuralChange('request.schema.enum.added').severity, 'non_breaking');
  assert.equal(classifyStructuralChange('response.schema.enum.added').severity, 'potentially_breaking');
  assert.equal(classifyStructuralChange('request.schema.enum.removed').severity, 'potentially_breaking');
  assert.equal(classifyStructuralChange('response.schema.enum.removed').severity, 'non_breaking');
  assert.equal(classifyStructuralChange('arbitrary.unrecognized').severity, 'unknown');
});

test('PAR-EG-67-003 PAR-EG-68-004 PAR-EG-70-006 structural compatibility rules preserve independent severity', () => {
  const narrowed = classifyStructuralChange('request.schema.type.changed');
  assert.equal(narrowed.severity, 'potentially_breaking');
  assert.equal(narrowed.scope, 'property');
  assert.equal(classifyStructuralChange('request.schema.requiredness.changed').severity, 'potentially_breaking');
  assert.equal(classifyStructuralChange('security.schemes.changed').reason, 'SECURITY_SCHEME_CHANGED');
  assert.equal(classifyStructuralChange('security.schemes.changed').severity, 'potentially_breaking');
});

test('PAR-EG-140-003 PAR-EG-X-015 high fanout obeys both node and deadline limits', t => {
  const fanout = structuredClone(input);
  const template = input.nodes.find(node => node.key === 'call')!;
  if (template.node.type !== 'call_site') assert.fail('invalid fixture');
  for (let i = 0; i < 100; i++) {
    const key = `call-${i}`;
    fanout.nodes.push({ ...template, key, node: { ...template.node, attributes: { ...template.node.attributes, symbol: key } } });
    fanout.edges.push({ source: key, target: 'sdk', type: 'USES', evidence });
  }
  const graph = buildSyntheticGraph(context, fanout);
  const result = evaluateImpact(graph, graph.context, changeId, { maxNodes: 20 });
  assert.equal(result.sourceImpactState, 'unsupported');
  assert.equal(result.testCoverageState, 'incomplete');
  assert.deepEqual(result.paths, []);
  assert.ok(result.reasonCodes.includes('TRAVERSAL_LIMIT_REACHED'));
  let time = 0;
  t.mock.method(performance, 'now', () => time++);
  const deadline = evaluateImpact(graph, graph.context, changeId, { maxMilliseconds: 4 });
  assert.equal(deadline.sourceImpactState, 'unsupported');
  assert.equal(deadline.testCoverageState, 'incomplete');
  assert.deepEqual(deadline.paths, []);
});

test('PAR-EG-142-005 traversal deadline also applies while preparing adjacency', t => {
  const graph = buildSyntheticGraph(context, input);
  let time = 0;
  t.mock.method(performance, 'now', () => time += 10);
  const result = evaluateImpact(graph, graph.context, changeId, { maxMilliseconds: 1 });
  assert.equal(result.sourceImpactState, 'unsupported');
  assert.ok(result.reasonCodes.includes('TRAVERSAL_LIMIT_REACHED'));
  assert.deepEqual(result.paths, []);
});

test('PAR-EG-141-004 deep provenance chains are not followed as impact edges', () => {
  const deep = structuredClone(input);
  let source = 'call';
  for (let i = 0; i < 20; i++) {
    const key = `file-${i}`;
    deep.nodes.push({ key, node: { type: 'source_file', attributes: { path: `src/file-${i}.ts`, digest: digest(key) } }, evidence });
    deep.edges.push({ source, target: key, type: 'DERIVED_FROM', evidence });
    source = key;
  }
  const graph = buildSyntheticGraph(context, deep);
  const result = evaluateImpact(graph, graph.context, changeId, { maxEdges: 3 });
  assert.equal(result.paths.length, 1);
  assert.equal(result.paths[0].edgeIds.length, 3);
  assert.ok(result.paths[0].edgeIds.every(id => graph.edges.find(edge => edge.id === id)?.type !== 'DERIVED_FROM'));
});

const removedPointer = '/paths/~1checkout/post/responses/200/content/application~1json/schema/properties/id';
function propertyInput() {
  const local = structuredClone(input);
  const change = local.nodes[0].node;
  const call = local.nodes[3].node;
  if (change.type !== 'contract_change' || call.type !== 'call_site') assert.fail('invalid fixture');
  change.attributes.pointer = removedPointer;
  change.attributes.ruleId = 'response.schema.property.removed';
  local.nodes.push({ key: 'type', node: { type: 'sdk_type', attributes: { symbol: 'Session' } }, evidence });
  local.nodes.push({ key: 'reference', node: { type: 'property_reference',
    attributes: { location: call.attributes.location, symbol: 'session.id' } }, evidence });
  local.edges.push({ type: 'RETURNS_TYPE', source: 'sdk', target: 'type', evidence: { ...evidence, contractPointer: removedPointer } });
  return local;
}

test('PAR-EG-66-002 binds a removed property to its exact source reference and call', () => {
  const local = propertyInput();
  local.edges.push(
    { type: 'REFERENCES', source: 'reference', target: 'type', evidence: { ...evidence, contractPointer: removedPointer } },
    { type: 'DERIVED_FROM', source: 'reference', target: 'call', evidence },
  );
  const graph = buildSyntheticGraph(context, local);
  const result = evaluateImpact(graph, graph.context, changeId);
  assert.equal(result.paths[0].propertyReference, graph.nodes.find(node => node.type === 'property_reference')?.id);
  assert.equal(result.paths[0].edgeIds.length, 6);
  assert.equal(result.paths[0].confidence, 'uncertain');
  local.edges.at(-2)!.evidence = { ...evidence, contractPointer: removedPointer.replace('/id', '/other') };
  const mismatch = buildSyntheticGraph(context, local);
  assert.equal(evaluateImpact(mismatch, mismatch.context, changeId).paths[0].propertyReference, undefined);
});

test('PAR-EG-73-009 exact call and relevant SDK type without property flow stays probable', () => {
  const local = propertyInput();
  const { mode: _mode, ...baseline } = context;
  const contextForTest: GraphContext = { ...baseline, mode: 'customer_authorized', commitSha: 'a'.repeat(40),
    reportDigest: digest('test report') };
  const scopeId = scopeIdentity(contextForTest);
  const proof: ProvenanceInput = { producerName: context.analyzerName, producerVersion: '1', ruleId: 'test.proof',
    ruleVersion: '1', evidenceClass: 'user_assertion', artifactKind: 'analysis_report',
    artifactDigest: contextForTest.reportDigest, confidence: 'uncertain', reasonCode: 'test_proof', limitations: [] };
  const nodeEvidence = provenanceIdentity(scopeId, proof);
  const prior = buildSyntheticGraph({ ...context, commitSha: contextForTest.commitSha }, local);
  const nodes = prior.nodes.map(node => ({ ...node, id: nodeIdentity(scopeId, node), scopeId, provenanceIds: [nodeEvidence] }));
  const replacements = new Map(prior.nodes.map((node, i) => [node.id, nodes[i].id]));
  const call = local.nodes[3].node;
  if (call.type !== 'call_site') assert.fail('invalid fixture');
  const location = call.attributes.location;
  const declarations: ProvenanceInput = { ...proof, evidenceClass: 'compiler_symbol', confidence: 'confirmed',
    artifactKind: 'sdk_declaration', artifactDigest: location.contentDigest, location, contractPointer: removedPointer };
  const parser = { ...proof, evidenceClass: 'contract_parser', confidence: 'confirmed', artifactKind: 'canonical_contract',
    artifactDigest: contractDigest, contractPointer: removedPointer } as const;
  const adapter = { ...proof, evidenceClass: 'adapter_rule', confidence: 'confirmed',
    producerName: context.adapterName, contractPointer: removedPointer } as const;
  const provenance = [proof, declarations, parser, adapter].map(record => ({ ...record,
    id: provenanceIdentity(scopeId, record), scopeId, schemaVersion: 1 as const, generatedAt: context.createdAt }));
  const edges = prior.edges.map(previous => {
    const record = previous.type === 'CHANGED_IN' ? parser : previous.type === 'MAPS_TO' ? adapter : declarations;
    const payload = { type: previous.type, source: replacements.get(previous.source)!, target: replacements.get(previous.target)!,
      scopeId, provenanceId: provenanceIdentity(scopeId, record), evidenceClass: record.evidenceClass, confidence: record.confidence,
      ruleId: record.ruleId, ruleVersion: record.ruleVersion };
    return { ...payload, id: edgeIdentity(payload) };
  });
  const content = { context: contextForTest, scopeId, nodes, edges, provenance, finalizationState: 'finalized' as const };
  const assessment = evaluateImpact({ ...content, digest: snapshotIdentity(content) }, contextForTest, changeId);
  assert.equal(assessment.sourceImpactState, 'probable');
  assert.equal(assessment.paths[0].propertyReference, undefined);
  assert.ok(assessment.reasonCodes.includes('PROPERTY_FLOW_NOT_PROVEN'));
});
