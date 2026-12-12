import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GraphContext, GraphSnapshot } from '@parallax/evidence-contracts';
import { digest } from '@parallax/evidence-graph';
import { matchesTrustedGraphScope, type TrustedGraphScopePolicy } from '../src/trusted-scope.ts';

const context: GraphContext = {
  organizationId: '10000000-0000-4000-8000-000000000001',
  repositoryId: '20000000-0000-4000-8000-000000000002',
  analysisRunId: '30000000-0000-4000-8000-000000000003',
  repositoryLocator: 'owner/repo',
  commitSha: 'a'.repeat(40),
  contractDigest: digest('contract'),
  contractVersionId: '40000000-0000-4000-8000-000000000004',
  reportDigest: digest('report'),
  analyzerName: 'parallax-analyzer',
  analyzerVersion: '2',
  adapterName: 'openapi-adapter',
  adapterVersion: '1',
  schemaVersion: 1,
  mode: 'customer_authorized',
  graphBuilderVersion: '1',
  impactRuleSetVersion: '1',
  createdAt: '2026-12-13T00:00:00Z',
  scope: {
    includeRoots: ['src'],
    excludeRoots: ['src/generated'],
    fileCount: 1,
    languages: ['typescript'],
    limits: { maxFiles: 50, maxFileBytes: 1048576, maxTotalBytes: 52428800 },
    limitations: ['dynamic_import_unsupported'],
  },
};
const graph: GraphSnapshot = {
  context,
  finalizationState: 'finalized',
  scopeId: digest('scope'),
  digest: digest('graph'),
  nodes: [{
    id: digest('source-file-node'),
    type: 'source_file',
    attributes: { path: 'src/index.ts', digest: digest('source-file') },
    scopeId: digest('scope'),
    provenanceIds: [],
  }],
  edges: [],
  provenance: [],
};
const policy: TrustedGraphScopePolicy = {
  analyzerName: 'parallax-analyzer',
  analyzerVersion: '2',
  adapterName: 'openapi-adapter',
  adapterVersion: '1',
  includeRoots: ['src'],
  excludeRoots: ['src/generated'],
  allowedLanguages: ['typescript', 'javascript'],
  requiredLimitations: ['dynamic_import_unsupported'],
  maxFiles: 100,
  maxFileBytes: 1048576,
  maxTotalBytes: 52428800,
};

test('accepts an exact server-owned scope within its configured ceilings', () => {
  assert.equal(matchesTrustedGraphScope(graph, policy), true);
});

test('rejects a widened include root or changed exclusion set', () => {
  assert.equal(matchesTrustedGraphScope({
    ...graph, context: { ...context, scope: { ...context.scope, includeRoots: ['.'] } },
  }, policy), false);
  assert.equal(matchesTrustedGraphScope({
    ...graph, context: { ...context, scope: { ...context.scope, excludeRoots: [] } },
  }, policy), false);
});

test('rejects resource limits above the trusted workflow ceilings', () => {
  assert.equal(matchesTrustedGraphScope({
    ...graph, context: { ...context, scope: { ...context.scope, limits: { ...context.scope.limits, maxFiles: 101 } } },
  }, policy), false);
  assert.equal(matchesTrustedGraphScope({
    ...graph, context: { ...context, scope: { ...context.scope, fileCount: 101 } },
  }, policy), false);
});

test('rejects unapproved languages, duplicate language claims and absent required limitations', () => {
  assert.equal(matchesTrustedGraphScope({
    ...graph, context: { ...context, scope: { ...context.scope, languages: ['typescript', 'rust'] } },
  }, policy), false);
  assert.equal(matchesTrustedGraphScope({
    ...graph, context: { ...context, scope: { ...context.scope, languages: ['typescript', 'typescript'] } },
  }, policy), false);
  assert.equal(matchesTrustedGraphScope({
    ...graph, context: { ...context, scope: { ...context.scope, limitations: [] } },
  }, policy), false);
});

test('rejects analyzer and adapter identity drift', () => {
  assert.equal(matchesTrustedGraphScope({
    ...graph, context: { ...context, analyzerName: 'untrusted-analyzer' },
  }, policy), false);
  assert.equal(matchesTrustedGraphScope({
    ...graph, context: { ...context, adapterVersion: '2' },
  }, policy), false);
});

test('rejects claims with fewer scanned files than the graph actually references', () => {
  assert.equal(matchesTrustedGraphScope({
    ...graph, context: { ...context, scope: { ...context.scope, fileCount: 0 } },
  }, policy), false);
});

test('refuses promotion when any required server policy field is unconfigured', () => {
  assert.equal(matchesTrustedGraphScope(graph, { ...policy, includeRoots: null }), false);
  assert.equal(matchesTrustedGraphScope(graph, { ...policy, maxTotalBytes: null }), false);
  assert.equal(matchesTrustedGraphScope(graph, { ...policy, allowedLanguages: [] }), false);
});
