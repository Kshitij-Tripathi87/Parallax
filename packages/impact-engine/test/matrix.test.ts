import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { type Confidence } from '@parallax/evidence-contracts';
import { assertFinalizedGraph, buildSyntheticGraph, digest, type SyntheticGraphInput } from '@parallax/evidence-graph';
import { canReadGraph, evaluateImpact, evaluateVerification } from '../src/index.ts';
import { test } from 'node:test';

type Catalog = { planVersion: string; planSha256: string; combinationCount: number;
  axes: string[][]; namedCases: [string, string][] };
const catalog = createRequire(import.meta.url)('./matrix-catalog.json') as Catalog;
const exactSha = 'a'.repeat(40);
const staleSha = 'b'.repeat(40);
const repositoryId = 'matrix-repository';
const org = 'matrix-org';
const workflowRef = 'fixture/sample/.github/workflows/check.yml@refs/heads/main';
const rules = new Map([
  ['operation_removed', ['operation.removed', 'breaking']],
  ['operation_added', ['operation.added', 'non_breaking']],
  ['response_property_removed', ['response.schema.property.removed', 'potentially_breaking']],
  ['requiredness_changed', ['request.schema.requiredness.changed', 'potentially_breaking']],
  ['type_changed', ['request.schema.type.changed', 'potentially_breaking']],
  ['enum_changed', ['response.schema.enum.added', 'potentially_breaking']],
  ['auth_changed', ['operation.security.changed', 'potentially_breaking']],
  ['unknown_change', ['unknown', 'unknown']],
]);
const classMap = new Map<string, Confidence>([['confirmed_eligible', 'probable'], ['probable', 'probable'],
  ['uncertain', 'uncertain'], ['unsupported', 'unsupported'], ['no_evidence', 'no_evidence']]);
const evidenceByCase = new Map([
  ['not_observed', 'not_observed'], ['discovered_only', 'discovered'], ['required_missing', 'incomplete'],
  ['passed_exact_sha', 'passed'], ['failed_exact_sha', 'failed'], ['passed_stale_sha', 'stale'],
  ['untrusted_issuer', 'untrusted'],
]);
const contractDigest = digest('matrix contract');

function fixtureFor(evidenceState: string, change: string) {
  const confidence = classMap.get(evidenceState) as Exclude<Confidence, 'confirmed'>;
  const rule = rules.get(change);
  if (!rule || !confidence) throw new Error('Unknown matrix dimension');
  const [ruleId, severity] = rule;
  const changeId = digest(['matrix-change', change]);
  const pointer = '/paths/~1resource/post';
  const evidence = { producerName: 'matrix-analyzer', producerVersion: '1', ruleId: 'matrix.fixture', ruleVersion: '1',
    reasonCode: 'synthetic_fixture', limitations: [], confidence };
  const input: SyntheticGraphInput = {
    nodes: [
      { key: 'change', node: { type: 'contract_change', attributes: { changeId, ruleId, pointer, contractDigest } }, evidence },
      { key: 'operation', node: { type: 'contract_operation', attributes: { method: 'POST', path: '/resource', pointer } }, evidence },
      { key: 'sdk', node: { type: 'sdk_operation', attributes: { symbol: 'fixture.create' } }, evidence },
      { key: 'call', node: { type: 'call_site', attributes: { symbol: 'fixture.create', location: {
        path: 'src/main.ts', startLine: 1, startColumn: 1, endLine: 1, endColumn: 2,
        symbol: 'fixture.create', contentDigest: digest('source fixture'),
      } } }, evidence },
    ],
    edges: [
      { source: 'operation', target: 'change', type: 'CHANGED_IN', evidence },
    ],
  };
  if (confidence !== 'no_evidence') input.edges.push(
    { source: 'operation', target: 'sdk', type: 'MAPS_TO', evidence },
    { source: 'call', target: 'sdk', type: 'USES', evidence },
  );
  const graph = buildSyntheticGraph({
    schemaVersion: 1, mode: 'synthetic_fixture', organizationId: org, repositoryId,
    repositoryLocator: 'fixture/sample', analysisRunId: `run-${change}-${evidenceState}`,
    commitSha: exactSha, contractDigest, analyzerName: 'matrix-analyzer', analyzerVersion: '1',
    adapterName: 'matrix-adapter', adapterVersion: '1', graphBuilderVersion: '1', impactRuleSetVersion: '1',
    createdAt: '2026-12-10T00:00:00Z',
    scope: { includeRoots: ['src'], excludeRoots: [], fileCount: 1, languages: ['typescript'], limitations: ['synthetic_fixture'],
      limits: { maxFiles: 2, maxFileBytes: 1024, maxTotalBytes: 2048 } },
  }, input);
  return { graph, impact: evaluateImpact(graph, graph.context, changeId), severity };
}

function* cases(axes: readonly string[][], previous: string[] = []): Generator<string[]> {
  if (!axes.length) { yield previous; return; }
  for (const value of axes[0]) yield* cases(axes.slice(1), [...previous, value]);
}

function runPolicy(verification: string, observedCommit: string, mode: 'synthetic_fixture' | 'customer_authorized') {
  const isPassOrFail = verification.startsWith('passed') || verification.startsWith('failed') || verification === 'untrusted_issuer';
  const requiresTests = isPassOrFail || verification === 'required_missing';
  return evaluateVerification({
    mode, repositoryId, workflowRef, commitSha: observedCommit, discovered: verification === 'discovered_only',
    requiredChecks: requiresTests ? ['build'] : [],
    evidence: isPassOrFail ? { authenticated: verification !== 'untrusted_issuer', checks: [{
      name: 'build', repositoryId, workflowRef, attempt: 1,
      commitSha: verification === 'passed_stale_sha' ? staleSha : exactSha,
      conclusion: verification === 'failed_exact_sha' ? 'failure' : 'success',
    }] } : null,
  });
}

for (const [testId, scenario] of [
  ['PAR-EG-75-001', 'not_observed'], ['PAR-EG-76-002', 'discovered_only'],
  ['PAR-EG-78-004', 'passed_exact_sha'], ['PAR-EG-79-005', 'failed_exact_sha'],
  ['PAR-EG-80-006', 'passed_stale_sha'], ['PAR-EG-81-007', 'required_missing'],
] as const) {
  test(`${testId} exact-commit coverage policy: ${scenario}`, () => {
    assert.equal(runPolicy(scenario, exactSha, 'customer_authorized'), evidenceByCase.get(scenario));
    assert.notEqual(runPolicy(scenario, exactSha, 'synthetic_fixture'), 'passed');
  });
}

test('PAR-EG-77-003 PAR-EG-X-008 a required test absent from evidence stays incomplete', () => {
  const options = { mode: 'customer_authorized', repositoryId, workflowRef, commitSha: exactSha,
    discovered: false, evidence: null } as const;
  assert.equal(evaluateVerification({ ...options, requiredChecks: [] }), 'not_observed');
  assert.equal(evaluateVerification({ ...options, requiredChecks: ['build'] }), 'incomplete');
});

test('PAR-EG-X-002 verification for an earlier commit cannot make a later commit current', () => {
  assert.equal(runPolicy('passed_exact_sha', exactSha, 'customer_authorized'), 'passed');
  assert.equal(runPolicy('passed_exact_sha', staleSha, 'customer_authorized'), 'stale');
  const commitSha = 'a'.repeat(64);
  const options = {
    mode: 'customer_authorized', repositoryId, workflowRef, commitSha, discovered: false,
    requiredChecks: ['build'], evidence: { authenticated: true, checks: [
      { name: 'build', repositoryId, workflowRef, attempt: 1, commitSha, conclusion: 'success' },
    ] },
  } as const;
  assert.equal(evaluateVerification(options), 'passed');
  assert.equal(evaluateVerification({ ...options, commitSha: commitSha.slice(0, -1) + 'b' }), 'stale');
});

test('v2.1 runs every published combination against local graph and policy code', () => {
  const fixtures = new Map<string, ReturnType<typeof fixtureFor>>();
  const results = [];
  for (const [index, values] of [...cases(catalog.axes)].slice(0, catalog.combinationCount).entries()) {
    const [mode, evidenceState, commit, authorization, verification, change] = values;
    const testId = `PAR-EG-COMB-${String(index + 1).padStart(4, '0')}`;
    const started = performance.now();
    const key = `${evidenceState}/${change}`;
    const scenario = fixtures.get(key) ?? fixtureFor(evidenceState, change);
    fixtures.set(key, scenario);
    const { graph, impact, severity } = scenario;
    const observedCommit = commit === 'exact_commit' ? exactSha : commit === 'missing_commit' ? '' : 'c'.repeat(40);
    const grant = authorization === 'missing_membership' ? null :
      { organizationId: authorization === 'same_tenant' ? org : 'another-org', repositoryIds: [repositoryId] };

    assert.equal(canReadGraph(grant, org, repositoryId), authorization === 'same_tenant', testId);
    if (observedCommit !== exactSha) assert.throws(() => assertFinalizedGraph(graph, { ...graph.context, commitSha: observedCommit }),
      /GRAPH_SCOPE_MISMATCH/u, testId);
    assert.equal(graph.context.mode, mode, testId);
    assert.equal(impact.structuralSeverity, severity, testId);
    const expectedSource = ['no_evidence', 'unsupported'].includes(evidenceState) ? evidenceState : 'uncertain';
    assert.equal(impact.sourceImpactState, expectedSource, testId);
    assert.equal(impact.testCoverageState, 'not_observed', testId);
    const fixtureVerification = runPolicy(verification, observedCommit, 'synthetic_fixture');
    assert.ok(fixtureVerification !== 'passed' && fixtureVerification !== 'failed', testId);
    const policyVerification = runPolicy(verification, observedCommit, 'customer_authorized');
    if (commit === 'exact_commit') assert.equal(policyVerification, evidenceByCase.get(verification), testId);
    else assert.notEqual(policyVerification, 'passed', testId);
    results.push({ planVersion: catalog.planVersion, testId, testName: values.join(' / '), package: '@parallax/impact-engine',
      runtime: process.version, environment: `${process.platform}-${process.arch}`, fixtureDigest: graph.context.reportDigest,
      graphDigest: graph.digest, impactDigest: impact.digest, status: 'passed_local', durationMs: performance.now() - started,
      artifactRef: 'parallax-validation-matrix', knownLimitations: ['Synthetic graph and pure policy assertions only. Hosted authorization and OIDC are separate integrations.'] });
  }
  assert.equal(results.length, 3000);
  assert.equal(new Set(catalog.namedCases.map(([id]) => id)).size, 164);
  const target = process.env.PARALLAX_MATRIX_OUTPUT;
  if (target) {
    const namedCases = catalog.namedCases.map(([testId, testName]) => ({
      planVersion: catalog.planVersion, testId, testName, package: 'unassigned',
      runtime: process.version, environment: `${process.platform}-${process.arch}`, fixtureDigest: null,
      status: 'not_attested_by_this_job', durationMs: null, artifactRef: 'parallax-validation-matrix',
      knownLimitations: ['A named-case test report has not been joined into this inventory.'], owner: 'Parallax engineering',
    }));
    writeFileSync(target, JSON.stringify({ planSha256: catalog.planSha256, cases: [...namedCases, ...results] }, null, 2));
  }
});
