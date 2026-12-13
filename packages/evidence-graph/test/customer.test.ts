import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildCustomerContractGraph, digest, assertFinalizedGraph } from '../src/index.ts';
import type { GraphContext } from '@parallax/evidence-contracts';

const context: GraphContext = {
  schemaVersion: 1,
  mode: 'customer_authorized',
  organizationId: '01234567-89ab-cdef-0123-456789abcdef',
  repositoryId: '11234567-89ab-cdef-0123-456789abcdef',
  analysisRunId: '21234567-89ab-cdef-0123-456789abcdef',
  contractVersionId: '31234567-89ab-cdef-0123-456789abcdef',
  repositoryLocator: 'northstar/billing',
  commitSha: 'a'.repeat(40),
  contractDigest: 'sha256:' + 'b'.repeat(64),
  reportDigest: digest({ fixture: 'deterministic-contract-report' }),
  analyzerName: 'parallax-cli',
  analyzerVersion: '0.1.0',
  adapterName: 'unconfigured',
  adapterVersion: '0',
  graphBuilderVersion: '1',
  impactRuleSetVersion: '1',
  createdAt: '2026-12-13T12:00:00.000Z',
  scope: {
    includeRoots: ['src'],
    excludeRoots: ['node_modules'],
    fileCount: 4,
    languages: ['typescript'],
    limits: { maxFiles: 100, maxFileBytes: 1024 * 1024, maxTotalBytes: 4 * 1024 * 1024 },
    limitations: ['SOURCE_IMPACT_NOT_ANALYZED', 'TEST_COVERAGE_NOT_ANALYZED'],
  },
};

test('customer contract graph is deterministic, provenance-bound, and contains no invented source mappings', () => {
  const changes = [{
    id: digest({ change: 'removed operation' }),
    ruleId: 'operation.removed',
    pointer: '/paths/~1customers/get',
    operation: 'GET /customers',
  }, {
    id: digest({ change: 'request enum narrowed' }),
    ruleId: 'request.schema.enum.removed',
    pointer: '/paths/~1customers/post/requestBody/content/application~1json/schema/properties/status/enum',
    operation: 'POST /customers',
  }];
  const first = buildCustomerContractGraph(context, changes);
  const second = buildCustomerContractGraph(context, changes);
  assert.deepEqual(first, second);
  assertFinalizedGraph(first, context);
  assert.equal(first.context.mode, 'customer_authorized');
  assert.ok(first.nodes.some(node => node.type === 'contract_change' && node.attributes.ruleId === 'operation.removed'));
  assert.ok(first.nodes.some(node => node.type === 'contract_operation' && node.attributes.method === 'GET'));
  assert.ok(first.edges.some(edge => edge.type === 'CHANGED_IN'));
  assert.ok(first.edges.some(edge => edge.type === 'CONTAINS'));
  assert.ok(first.edges.some(edge => edge.type === 'DERIVED_FROM'));
  assert.ok(first.provenance.every(record => record.evidenceClass !== 'fixture'));
  assert.ok(first.provenance.some(record => record.evidenceClass === 'contract_parser' &&
    record.artifactKind === 'canonical_contract'));
  assert.ok(!first.nodes.some(node => ['source_file', 'source_symbol', 'call_site', 'test_file', 'test_case'].includes(node.type)));
  assert.ok(!first.edges.some(edge => ['MAPS_TO', 'USES', 'COVERED_BY'].includes(edge.type)));
  assert.ok(first.context.scope.limitations.includes('SOURCE_IMPACT_NOT_ANALYZED'));
  assert.ok(first.context.scope.limitations.includes('TEST_COVERAGE_NOT_ANALYZED'));
});

test('customer contract graph rejects fixture scope, duplicate IDs, and malformed change pointers', () => {
  assert.throws(() => buildCustomerContractGraph({ ...context, mode: 'synthetic_fixture' }, []), /GRAPH_SCOPE_MISMATCH/u);
  const duplicate = { id: digest({ duplicate: true }), ruleId: 'operation.removed',
    pointer: '/paths/~1customers/get', operation: 'GET /customers' };
  assert.throws(() => buildCustomerContractGraph(context, [duplicate, duplicate]), /GRAPH_SCHEMA_INVALID/u);
  assert.throws(() => buildCustomerContractGraph(context, [{
    id: digest({ malformed: true }), ruleId: 'operation.removed', pointer: 'not-a-pointer', operation: null,
  }]), /GRAPH_SCHEMA_INVALID/u);
});
