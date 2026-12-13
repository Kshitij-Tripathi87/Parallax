import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GraphContext } from '@parallax/evidence-contracts';
import { assertFinalizedGraph, buildCustomerContractGraph, digest } from '../src/index.ts';

const ids = {
  organizationId: '10000000-0000-4000-8000-000000000001',
  repositoryId: '10000000-0000-4000-8000-000000000002',
  analysisRunId: '10000000-0000-4000-8000-000000000003',
  contractVersionId: '10000000-0000-4000-8000-000000000004',
};
const contractDigest = digest({ openapi: '3.1.0', info: { title: 'Fixture', version: '2026-12-13' } });
const context: GraphContext = {
  ...ids,
  repositoryLocator: 'example/service',
  commitSha: 'a'.repeat(40),
  contractDigest,
  contractVersionId: ids.contractVersionId,
  reportDigest: digest('pre-build placeholder'),
  analyzerName: 'parallax',
  analyzerVersion: '0.1.0',
  adapterName: 'openapi-structural-diff',
  adapterVersion: '1',
  schemaVersion: 1,
  mode: 'customer_authorized',
  graphBuilderVersion: 'customer-contract-v1',
  impactRuleSetVersion: '1',
  createdAt: '2026-12-13T00:00:00.000Z',
  scope: {
    includeRoots: ['src'],
    excludeRoots: [],
    languages: ['openapi'],
    fileCount: 0,
    limitations: [],
    limits: { maxFiles: 100, maxFileBytes: 1048576, maxTotalBytes: 16777216 },
  },
};

test('customer contract graph binds operations and changes to candidate contract and commit', () => {
  const changeId = digest({ rule: 'operation.removed', pointer: '/paths/~1v1~1accounts/get' });
  const graph = buildCustomerContractGraph({
    context,
    contractVersion: '2026-12-13',
    reportDigestInput: { baseline: 'sha256:' + 'b'.repeat(64), candidate: contractDigest, changeId },
    limitations: [
      'OPENAPI_CONTRACT_ONLY', 'SOURCE_CODE_MAPPING_NOT_ANALYZED', 'SDK_RESOLUTION_NOT_ANALYZED',
    ],
    changes: [{
      id: changeId,
      rule: 'operation.removed',
      operation: 'GET /v1/accounts',
      pointer: '/paths/~1v1~1accounts/get',
    }],
  });
  assertFinalizedGraph(graph, graph.context);
  assert.equal(graph.context.mode, 'customer_authorized');
  assert.equal(graph.nodes.filter(node => node.type === 'contract_operation').length, 1);
  assert.equal(graph.nodes.filter(node => node.type === 'contract_change').length, 1);
  assert.ok(graph.edges.some(edge => edge.type === 'CHANGED_IN' && edge.confidence === 'uncertain'));
  assert.equal(graph.nodes.find(node => node.type === 'commit')?.attributes.sha, context.commitSha);
  assert.equal(graph.context.contractDigest, contractDigest);
});

test('non-operation contract changes remain represented without inventing an operation edge', () => {
  const changeId = digest({ rule: 'security.schemes.changed', pointer: '/components/securitySchemes' });
  const graph = buildCustomerContractGraph({
    context,
    contractVersion: '2026-12-13',
    reportDigestInput: { candidate: contractDigest, changeId },
    limitations: ['OPENAPI_CONTRACT_ONLY'],
    changes: [{
      id: changeId,
      rule: 'security.schemes.changed',
      operation: null,
      pointer: '/components/securitySchemes',
    }],
  });
  assert.equal(graph.nodes.filter(node => node.type === 'contract_operation').length, 0);
  assert.equal(graph.nodes.filter(node => node.type === 'contract_change').length, 1);
  assert.equal(graph.edges.some(edge => edge.type === 'CHANGED_IN'), false);
});

test('customer contract graph builder rejects synthetic mode and oversized change sets', () => {
  assert.throws(() => buildCustomerContractGraph({
    context: { ...context, mode: 'synthetic_fixture' },
    contractVersion: '2026-12-13',
    reportDigestInput: {},
    limitations: ['No source code was analyzed.'],
    changes: [],
  }), /GRAPH_SCOPE_MISMATCH/u);
  assert.throws(() => buildCustomerContractGraph({
    context,
    contractVersion: '2026-12-13',
    reportDigestInput: {},
    limitations: ['No source code was analyzed.'],
    changes: Array.from({ length: 17 }, (_, index) => ({
      id: digest(index), rule: 'operation.removed', operation: null, pointer: '/paths',
    })),
  }), /GRAPH_LIMIT_EXCEEDED/u);
});


test('customer graph records pinned Stripe mappings and TypeScript-resolved source call paths', () => {
  const stripeContext = {
    ...context,
    adapterName: 'stripe-node',
    adapterVersion: '14.25.0',
    scope: { ...context.scope, languages: ['openapi', 'typescript'], fileCount: 1 },
  };
  const sourceDigest = digest('import Stripe from "stripe"; stripe.checkout.sessions.create({});');
  const changeId = digest({ rule: 'operation.removed', pointer: '/paths/~1v1~1checkout~1sessions/post' });
  const graph = buildCustomerContractGraph({
    context: stripeContext,
    contractVersion: '2026-12-13',
    reportDigestInput: { candidate: contractDigest, changeId, sourceDigest },
    limitations: ['STRIPE_NODE_14_25_0', 'SDK_PROPERTY_FLOW_NOT_ANALYZED'],
    changes: [{
      id: changeId,
      rule: 'operation.removed',
      operation: 'POST /v1/checkout/sessions',
      pointer: '/paths/~1v1~1checkout~1sessions/post',
    }],
    sdkMappings: [{
      operation: 'POST /v1/checkout/sessions',
      packageName: 'stripe',
      packageVersion: '14.25.0',
      packageIntegrity: 'sha512-' + 'a'.repeat(32),
      symbol: 'Stripe.checkout.sessions.create',
    }],
    sdkCalls: [{
      operation: 'POST /v1/checkout/sessions',
      path: 'src/billing.ts',
      contentDigest: sourceDigest,
      symbol: 'stripe.checkout.sessions.create',
      location: {
        path: 'src/billing.ts',
        startLine: 12,
        startColumn: 3,
        endLine: 12,
        endColumn: 37,
        symbol: 'stripe.checkout.sessions.create',
        contentDigest: sourceDigest,
      },
    }],
  });
  assertFinalizedGraph(graph, graph.context);
  assert.equal(graph.nodes.filter(node => node.type === 'sdk_package').length, 1);
  assert.equal(graph.nodes.filter(node => node.type === 'sdk_version').length, 1);
  assert.equal(graph.nodes.filter(node => node.type === 'sdk_operation').length, 1);
  assert.equal(graph.nodes.filter(node => node.type === 'source_file').length, 1);
  assert.equal(graph.nodes.filter(node => node.type === 'call_site').length, 1);
  assert.ok(graph.edges.some(edge => edge.type === 'MAPS_TO' && edge.confidence === 'confirmed'));
  assert.ok(graph.edges.some(edge => edge.type === 'USES' && edge.evidenceClass === 'compiler_symbol'));
  assert.ok(graph.edges.some(edge => edge.type === 'ANALYZED_AT' && edge.evidenceClass === 'source_location'));
});
