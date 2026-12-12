import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exportJWK, generateKeyPair, SignJWT, createLocalJWKSet } from 'jose';
import { digest, nodeIdentity, provenanceIdentity, scopeIdentity, snapshotIdentity } from '@parallax/evidence-graph';
import type { GraphContext, GraphSnapshot, NodeIdentity, ProvenanceInput } from '@parallax/evidence-contracts';
import { createApi } from '../src/app.ts';
import { CiIdentityUnavailable, createCiVerifier, type CiIdentity } from '../src/oidc.ts';
import { type Submission } from '../src/intake.ts';

const org = '10000000-0000-4000-8000-000000000001';
const repo = '10000000-0000-4000-8000-000000000002';
const run = '10000000-0000-4000-8000-000000000003';
const version = '10000000-0000-4000-8000-000000000004';
const timestamp = '2026-12-10T00:00:00Z';
const identity: CiIdentity = {
  repositoryId: '10', ownerId: '20', repository: 'fixture/runner', ref: 'refs/heads/main', commitSha: 'a'.repeat(40),
  workflowRef: 'fixture/runner/.github/workflows/check.yml@refs/heads/main', workflowSha: 'a'.repeat(40),
  jobWorkflowRef: null, audience: 'parallax-test', subject: 'repo:fixture/runner:ref:refs/heads/main', runId: '30', runAttempt: 1,
};

function submission(): Submission {
  const reportDigest = digest('test report');
  const context: GraphContext = {
    organizationId: org, repositoryId: repo, analysisRunId: run, repositoryLocator: identity.repository,
    commitSha: identity.commitSha, contractDigest: digest('test contract'), contractVersionId: version, reportDigest,
    analyzerName: 'test-analyzer', analyzerVersion: '1', adapterName: 'test-adapter', adapterVersion: '1',
    schemaVersion: 1, mode: 'customer_authorized', graphBuilderVersion: '1', impactRuleSetVersion: '1',
    createdAt: timestamp, scope: { includeRoots: ['src'], excludeRoots: [], languages: ['typescript'], fileCount: 0,
      limitations: [], limits: { maxFiles: 1, maxFileBytes: 1024, maxTotalBytes: 1024 } },
  };
  const scopeId = scopeIdentity(context);
  const evidence: ProvenanceInput = { artifactDigest: reportDigest, artifactKind: 'analysis_report',
    producerName: context.analyzerName, producerVersion: '1', ruleId: 'test.context', ruleVersion: '1',
    evidenceClass: 'user_assertion', confidence: 'uncertain', reasonCode: 'test_context', limitations: [] };
  const id = provenanceIdentity(scopeId, evidence);
  const seeds: NodeIdentity[] = [
    { type: 'repository', attributes: { locator: identity.repository } },
    { type: 'commit', attributes: { sha: identity.commitSha } },
    { type: 'analysis_run', attributes: { runId: run } },
    { type: 'contract_version', attributes: { version: 'test-version' } },
  ];
  const contents = { context, scopeId, finalizationState: 'finalized' as const, edges: [],
    nodes: seeds.map(node => ({ ...node, id: nodeIdentity(scopeId, node), scopeId, provenanceIds: [id] })),
    provenance: [{ ...evidence, id, scopeId, schemaVersion: 1 as const, generatedAt: timestamp }] };
  const snapshot: GraphSnapshot = { ...contents, digest: snapshotIdentity(contents) };
  return { reportId: 'ci-report', repositoryId: identity.repositoryId, ref: identity.ref, workflowRef: identity.workflowRef,
    runAttempt: identity.runAttempt, runId: identity.runId, snapshot };
}

test('PAR-EG-82-008 PAR-EG-83-009 GitHub Actions OIDC validates issuer, exact audience and token lifetime', async () => {
  const { publicKey, privateKey } = await generateKeyPair('RS256', { extractable: true });
  const publicJwk = { ...await exportJWK(publicKey), kid: 'github-fixture-key' };
  const now = new Date(timestamp);
  const seconds = now.getTime() / 1000;
  const keys = createLocalJWKSet({ keys: [publicJwk] });
  const verify = createCiVerifier(identity.audience, keys, now);
  const makeToken = (audience: string | string[], expiry: number,
    issuer = 'https://token.actions.githubusercontent.com', actor = identity) =>
    new SignJWT({ repository_id: actor.repositoryId, repository_owner_id: actor.ownerId, repository: actor.repository,
      workflow_ref: actor.workflowRef, workflow_sha: actor.workflowSha, ref: actor.ref, sha: actor.commitSha,
      run_id: actor.runId, run_attempt: String(actor.runAttempt) })
      .setProtectedHeader({ alg: 'RS256', kid: publicJwk.kid }).setIssuer(issuer).setAudience(audience)
      .setSubject(actor.subject).setIssuedAt(seconds - 5).setNotBefore(seconds - 5).setExpirationTime(expiry).sign(privateKey);
  assert.deepEqual(await verify(await makeToken(identity.audience, seconds + 60)), identity);
  const sha256Identity = { ...identity, commitSha: 'b'.repeat(64), workflowSha: 'c'.repeat(64),
    subject: 'repo:fixture@20/runner@10:ref:refs/heads/main' };
  const sign = (actor: CiIdentity) => makeToken(identity.audience, seconds + 60, undefined, actor);
  assert.deepEqual(await verify(await sign(sha256Identity)), sha256Identity);
  for (const invalid of ['a'.repeat(39), 'a'.repeat(41), 'a'.repeat(63), 'a'.repeat(65), 'g'.repeat(64)]) {
    await assert.rejects(verify(await sign({ ...sha256Identity, commitSha: invalid })), /CI_IDENTITY_INVALID/u);
    await assert.rejects(verify(await sign({ ...sha256Identity, workflowSha: invalid })), /CI_IDENTITY_INVALID/u);
  }
  for (const token of [
    await makeToken('other-audience', seconds + 60),
    await makeToken([identity.audience, 'other-audience'], seconds + 60),
    await makeToken(identity.audience, seconds - 30),
    await makeToken(identity.audience, seconds + 60, 'https://issuer.invalid'),
  ]) await assert.rejects(verify(token));
});

test('PAR-EG-91-008 PAR-EG-118-008 oversized report fails before persistence with a bounded error response', async t => {
  const app = createApi({ ready: async () => true, verifyCi: async () => identity,
    intake: { persist: async () => assert.fail('oversized body reached persistence') } });
  t.after(() => app.close());
  const response = await app.inject({
    method: 'POST', url: `/v1/organizations/${org}/analysis-reports`,
    headers: { authorization: 'Bearer fixture', 'idempotency-key': 'fixture', 'content-type': 'application/json' },
    payload: JSON.stringify({ secretMarker: 'fixture-only-' + 'x'.repeat(600 * 1024) }),
  });
  assert.equal(response.statusCode, 413);
  const body = response.json();
  assert.deepEqual(Object.keys(body.error).sort(), ['code', 'correlationId', 'message']);
  assert.equal(body.error.code, 'VALIDATION_FAILED');
  assert.match(body.error.correlationId, /^[a-f0-9-]{36}$/u);
  assert.ok(!response.body.includes('fixture-only'));
});

test('PAR-EG-X-009 intake rejects incomplete graphs before durable persistence', async t => {
  let persisted = 0;
  const app = createApi({ ready: async () => true, verifyCi: async token => {
    if (token !== 'fixture-token') throw new Error();
    return identity;
  }, intake: { persist: async () => {
    persisted++;
    return { reportId: 'ci-report', status: 'accepted', analysisRunId: run };
  } } });
  t.after(() => app.close());
  const request = { method: 'POST' as const, url: `/v1/organizations/${org}/analysis-reports`,
    headers: { authorization: 'Bearer fixture-token', 'idempotency-key': 'replay-key' } };
  assert.equal((await app.inject({ ...request, payload: submission() })).statusCode, 202);
  const partial = submission();
  partial.snapshot.finalizationState = 'building';
  const response = await app.inject({ ...request, payload: partial });
  assert.equal(response.statusCode, 422);
  assert.equal(response.json().error.code, 'VALIDATION_FAILED');
  assert.equal((await app.inject({ ...request, payload: { ...submission(), runAttempt: 2 } })).statusCode, 422);
  assert.equal((await app.inject({ ...request, payload: { ...submission(), repositoryId: '999' } })).statusCode, 422);
  assert.equal((await app.inject({ ...request, headers: {}, payload: submission() })).statusCode, 401);
  assert.equal((await app.inject({ ...request, url: `/v1/organizations/${repo}/analysis-reports`, payload: submission() })).statusCode, 422);
  assert.equal(persisted, 1);
});


test('a transient JWKS fetch failure is typed as provider unavailability', async () => {
  const { privateKey } = await generateKeyPair('RS256', { extractable: true });
  const now = new Date(timestamp);
  const seconds = now.getTime() / 1000;
  const token = await new SignJWT({
    repository_id: identity.repositoryId,
    repository_owner_id: identity.ownerId,
    repository: identity.repository,
    workflow_ref: identity.workflowRef,
    workflow_sha: identity.workflowSha,
    ref: identity.ref,
    sha: identity.commitSha,
    run_id: identity.runId,
    run_attempt: String(identity.runAttempt),
  }).setProtectedHeader({ alg: 'RS256', kid: 'unavailable-jwks-key' })
    .setIssuer('https://token.actions.githubusercontent.com').setAudience(identity.audience)
    .setSubject(identity.subject).setIssuedAt(seconds - 5).setNotBefore(seconds - 5)
    .setExpirationTime(seconds + 60).sign(privateKey);
  const unavailableKeys = async () => { throw new TypeError('fetch failed'); };
  const verify = createCiVerifier(identity.audience, unavailableKeys, now);
  await assert.rejects(verify(token), error => error instanceof CiIdentityUnavailable);
});

test('an unknown JWKS key is not misreported as a provider outage', async () => {
  const { privateKey } = await generateKeyPair('RS256', { extractable: true });
  const now = new Date(timestamp);
  const seconds = now.getTime() / 1000;
  const token = await new SignJWT({
    repository_id: identity.repositoryId,
    repository_owner_id: identity.ownerId,
    repository: identity.repository,
    workflow_ref: identity.workflowRef,
    workflow_sha: identity.workflowSha,
    ref: identity.ref,
    sha: identity.commitSha,
    run_id: identity.runId,
    run_attempt: String(identity.runAttempt),
  }).setProtectedHeader({ alg: 'RS256', kid: 'unknown-key' })
    .setIssuer('https://token.actions.githubusercontent.com').setAudience(identity.audience)
    .setSubject(identity.subject).setIssuedAt(seconds - 5).setNotBefore(seconds - 5)
    .setExpirationTime(seconds + 60).sign(privateKey);
  const missingKey = async () => { throw new Error('JWKSNoMatchingKey'); };
  const verify = createCiVerifier(identity.audience, missingKey, now);
  await assert.rejects(verify(token), error => !(error instanceof CiIdentityUnavailable));
});
