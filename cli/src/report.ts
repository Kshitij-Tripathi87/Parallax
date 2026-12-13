import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import type { GraphContext, GraphSnapshot } from '../../packages/evidence-contracts/src/index.ts';
import { assertFinalizedGraph } from '../../packages/evidence-graph/src/index.ts';
import { buildCustomerContractGraph, digest } from '../../packages/evidence-graph/src/index.ts';
import { CliError, readBounded } from './files.ts';
import { diffContracts } from './diff.ts';
import { fingerprint, readSnapshot } from './openapi.ts';
import { gitContext, inventoryRepository } from './repository.ts';

const require = createRequire(import.meta.url);
const { version: cliVersion } = require('../package.json') as { version: string };
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u;
const gitSha = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u;
const key = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/u;

export type CustomerReportConfig = {
  project: { repositoryRoot: string };
  contracts: Array<{ id: string; provider: string; baseline: string; candidate: string; adapterId: string }>;
  analysis: { maxFiles: number; maxFileBytes: number; includeTests: boolean; exclude?: string[] };
};

export type CustomerReportArtifact = {
  schemaVersion: 1;
  reportId: string;
  generatedAt: string;
  identity: {
    organizationId: string;
    repositoryId: string;
    repository: string;
    githubRepositoryId: string;
    ref: string;
    workflowRef: string;
    runId: string;
    runAttempt: number;
  };
  contractPair: {
    id: string;
    provider: string;
    baselineRawSha256: string;
    candidateRawSha256: string;
    baselineCanonicalSha256: string;
    candidateCanonicalSha256: string;
    dialect: string;
    changeCount: number;
  };
  limitations: string[];
  snapshot: GraphSnapshot;
};

function required(env: NodeJS.ProcessEnv, name: string, pattern?: RegExp): string {
  const value = env[name];
  if (!value || value.length > 2048 || /[\x00-\x1f\x7f]/u.test(value) || (pattern && !pattern.test(value))) {
    throw new CliError(`Required report environment variable is missing or invalid: ${name}.`, 4);
  }
  return value;
}

function scopeExclusions(patterns: readonly string[] = []): string[] {
  const values = new Set(['.git', '.parallax', 'node_modules', 'dist', 'build', 'coverage', 'generated']);
  for (const pattern of patterns) {
    if (!pattern || pattern.startsWith('!') || pattern.startsWith('/') || pattern.includes('\\')) continue;
    const literal = pattern.replace(/\/\*\*$/u, '').replace(/\/\*$/u, '');
    if (!literal || /[*?\[\]]/u.test(literal)) continue;
    values.add(literal);
  }
  return [...values].sort();
}

function languageSet(paths: readonly string[]): string[] {
  const languages = new Set<string>();
  for (const path of paths) {
    if (/\.[cm]?tsx?$/iu.test(path)) languages.add('typescript');
    else if (/\.[cm]?jsx?$/iu.test(path)) languages.add('javascript');
  }
  return [...languages].sort();
}

/** Builds a contract-only graph. It never claims that repository call sites or tests were analyzed. */
export function buildCustomerReport(config: CustomerReportConfig, root: string, env: NodeJS.ProcessEnv = process.env,
  now = new Date()): CustomerReportArtifact {
  if (config.contracts.length !== 1) {
    throw new CliError('Hosted customer reports currently require exactly one configured contract pair.', 4);
  }
  const pair = config.contracts[0];
  const organizationId = required(env, 'PARALLAX_ORGANIZATION_ID', uuid);
  const repositoryId = required(env, 'PARALLAX_INTERNAL_REPOSITORY_ID', uuid);
  const analysisRunId = required(env, 'PARALLAX_ANALYSIS_RUN_ID', uuid);
  const contractVersionId = required(env, 'PARALLAX_CONTRACT_VERSION_ID', uuid);
  const repository = required(env, 'GITHUB_REPOSITORY', /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/u);
  const githubRepositoryId = required(env, 'GITHUB_REPOSITORY_ID', /^[1-9][0-9]{0,19}$/u);
  const ref = required(env, 'GITHUB_REF', /^refs\/(?:heads|tags)\/[A-Za-z0-9._/-]+$/u);
  const workflowRef = required(env, 'GITHUB_WORKFLOW_REF', /^[A-Za-z0-9_.\/-]+@refs\/(?:heads|tags)\/[A-Za-z0-9._/-]+$/u);
  const runId = required(env, 'GITHUB_RUN_ID', /^[1-9][0-9]{0,19}$/u);
  const runAttemptText = required(env, 'GITHUB_RUN_ATTEMPT', /^[1-9][0-9]{0,9}$/u);
  const runAttempt = Number(runAttemptText);
  if (!Number.isSafeInteger(runAttempt) || runAttempt > 2_147_483_647) {
    throw new CliError('GITHUB_RUN_ATTEMPT is outside the supported range.', 4);
  }
  const commitSha = required(env, 'GITHUB_SHA', gitSha);

  const git = gitContext(root);
  if (!git || git.root !== resolve(root) && git.root !== root) {
    throw new CliError('Run report build from the root of the configured Git checkout.', 4);
  }
  if (!git.workingTreeClean) throw new CliError('Hosted reports require a clean Git working tree.', 4);
  if (!git.head || git.head !== commitSha) throw new CliError('GITHUB_SHA does not match the checked-out Git commit.', 4);

  const baseline = readSnapshot(pair.baseline, root);
  const candidate = readSnapshot(pair.candidate, root);
  const comparison = diffContracts(baseline.document, candidate.document, pair.id);
  const inventory = inventoryRepository(root, {
    includeTests: config.analysis.includeTests,
    maxFiles: config.analysis.maxFiles,
    maxFileBytes: config.analysis.maxFileBytes,
    exclude: config.analysis.exclude,
  });
  if (!inventory.workingTreeClean || inventory.observedHead !== commitSha) {
    throw new CliError('Repository inventory is not bound to the requested commit.', 4);
  }

  const contractDigest = fingerprint(candidate.document);
  const limitations = [
    'SOURCE_IMPACT_NOT_ANALYZED',
    'TEST_COVERAGE_NOT_ANALYZED',
    'SDK_ADAPTER_NOT_CONFIGURED',
  ];
  const createdAt = now.toISOString();
  const reportInput = {
    schemaVersion: 1,
    tool: { name: 'parallax', version: cliVersion, analyzerVersion: 'openapi-diff/2' },
    repository: { fullName: repository, githubRepositoryId, commitSha },
    contract: {
      id: pair.id, provider: pair.provider,
      baselineRawSha256: baseline.rawHash, candidateRawSha256: candidate.rawHash,
      baselineCanonicalSha256: fingerprint(baseline.document),
      candidateCanonicalSha256: contractDigest,
    },
    comparison,
    inventory: {
      basis: inventory.basis, fileCount: inventory.files.length, bytes: inventory.bytes,
      excluded: inventory.excluded, files: inventory.files,
    },
    limitations,
  };
  const reportDigest = digest(reportInput);
  const analyzerName = 'parallax-cli';
  const analyzerVersion = cliVersion;
  const adapterName = pair.adapterId;
  const adapterVersion = env.PARALLAX_ADAPTER_VERSION ?? (pair.adapterId === 'unconfigured' ? '0' : '1');
  if (!key.test(analyzerName) || !key.test(analyzerVersion) || !key.test(adapterName) || !key.test(adapterVersion)) {
    throw new CliError('Analyzer or adapter identity is invalid.', 4);
  }
  const context: GraphContext = {
    schemaVersion: 1,
    mode: 'customer_authorized',
    organizationId,
    repositoryId,
    analysisRunId,
    contractVersionId,
    repositoryLocator: repository,
    commitSha,
    contractDigest,
    analyzerName,
    analyzerVersion,
    adapterName,
    adapterVersion,
    reportDigest,
    graphBuilderVersion: 'customer-contract-graph/1',
    impactRuleSetVersion: '1',
    createdAt,
    scope: {
      includeRoots: ['.'],
      excludeRoots: scopeExclusions(config.analysis.exclude),
      fileCount: inventory.files.length,
      languages: languageSet(inventory.files.map(file => file.path)),
      limits: {
        maxFiles: config.analysis.maxFiles,
        maxFileBytes: config.analysis.maxFileBytes,
        maxTotalBytes: 64 * 1024 * 1024,
      },
      limitations,
    },
  };
  const snapshot = buildCustomerContractGraph(context, comparison.changes.map(change => ({
    id: change.id as `sha256:${string}`,
    ruleId: change.rule,
    pointer: change.pointer,
    operation: change.operation,
  })));
  const reportId = `parallax-${runId}-${runAttempt}`;
  if (!key.test(reportId)) throw new CliError('Generated report identity is invalid.', 4);
  return {
    schemaVersion: 1,
    reportId,
    generatedAt: createdAt,
    identity: { organizationId, repositoryId, repository, githubRepositoryId, ref, workflowRef, runId, runAttempt },
    contractPair: {
      id: pair.id, provider: pair.provider,
      baselineRawSha256: baseline.rawHash, candidateRawSha256: candidate.rawHash,
      baselineCanonicalSha256: fingerprint(baseline.document), candidateCanonicalSha256: contractDigest,
      dialect: candidate.document.openapi as string, changeCount: comparison.changes.length,
    },
    limitations,
    snapshot,
  };
}

async function readResponse(response: Response, maximumBytes: number): Promise<string> {
  if (!response.body) return '';
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const item = await reader.read();
      if (item.done) break;
      size += item.value.byteLength;
      if (size > maximumBytes) {
        await reader.cancel().catch(() => undefined);
        throw new CliError('Remote response exceeded the configured size limit.', 5);
      }
      chunks.push(item.value);
    }
  } finally {
    reader.releaseLock();
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks));
}

function apiBase(value: string): URL {
  let url: URL;
  try { url = new URL(value); } catch { throw new CliError('PARALLAX_API_BASE_URL must be a valid HTTPS URL.', 4); }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    throw new CliError('PARALLAX_API_BASE_URL must be HTTPS without credentials, query or fragment.', 4);
  }
  url.pathname = url.pathname.replace(/\/$/u, '');
  return url;
}

function oidcRequestUrl(value: string, audience: string): URL {
  let url: URL;
  try { url = new URL(value); } catch { throw new CliError('GitHub Actions OIDC request URL is invalid.', 4); }
  const loopback = ['localhost', '127.0.0.1', '::1'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback) ||
    url.username || url.password || url.hash) {
    throw new CliError('GitHub Actions OIDC request URL is not an approved local runner endpoint.', 4);
  }
  url.searchParams.set('audience', audience);
  return url;
}

async function githubOidcToken(env: NodeJS.ProcessEnv): Promise<string> {
  const endpoint = oidcRequestUrl(required(env, 'ACTIONS_ID_TOKEN_REQUEST_URL'), required(env, 'PARALLAX_CI_AUDIENCE'));
  const requestToken = required(env, 'ACTIONS_ID_TOKEN_REQUEST_TOKEN');
  const response = await fetch(endpoint, {
    method: 'GET',
    redirect: 'error',
    signal: AbortSignal.timeout(5_000),
    headers: { authorization: `Bearer ${requestToken}`, accept: 'application/json' },
  }).catch(() => { throw new CliError('Could not obtain a GitHub Actions OIDC token.', 5); });
  if (!response.ok) throw new CliError('GitHub Actions OIDC token request was rejected.', 5);
  let payload: { value?: unknown };
  try { payload = JSON.parse(await readResponse(response, 64 * 1024)) as { value?: unknown }; }
  catch { throw new CliError('GitHub Actions OIDC response was invalid.', 5); }
  if (typeof payload.value !== 'string' || payload.value.length > 8192 ||
    !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/u.test(payload.value)) {
    throw new CliError('GitHub Actions OIDC token response did not contain a valid token.', 5);
  }
  return payload.value;
}

export async function uploadCustomerReport(path: string, env: NodeJS.ProcessEnv = process.env): Promise<unknown> {
  let artifact: CustomerReportArtifact;
  try {
    artifact = JSON.parse(readBounded(path, 40 * 1024 * 1024)) as CustomerReportArtifact;
  } catch {
    throw new CliError('Could not read the report artifact as bounded UTF-8 JSON.', 2);
  }
  if (!artifact || artifact.schemaVersion !== 1 || !artifact.snapshot ||
    artifact.snapshot.context.mode !== 'customer_authorized') {
    throw new CliError('Report artifact is not a supported customer report.', 2);
  }
  const snapshot = artifact.snapshot;
  try {
    assertFinalizedGraph(snapshot, snapshot.context);
  } catch {
    throw new CliError('Report graph failed local integrity verification.', 4);
  }
  if (snapshot.context.organizationId !== required(env, 'PARALLAX_ORGANIZATION_ID', uuid) ||
    snapshot.context.repositoryId !== required(env, 'PARALLAX_INTERNAL_REPOSITORY_ID', uuid) ||
    snapshot.context.analysisRunId !== required(env, 'PARALLAX_ANALYSIS_RUN_ID', uuid) ||
    snapshot.context.contractVersionId !== required(env, 'PARALLAX_CONTRACT_VERSION_ID', uuid) ||
    snapshot.context.commitSha !== required(env, 'GITHUB_SHA', gitSha) ||
    snapshot.context.repositoryLocator !== required(env, 'GITHUB_REPOSITORY', /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/u)) {
    throw new CliError('Report artifact does not match the current GitHub Actions context.', 4);
  }
  const expectedRunId = required(env, 'GITHUB_RUN_ID', /^[1-9][0-9]{0,19}$/u);
  const expectedAttempt = Number(required(env, 'GITHUB_RUN_ATTEMPT', /^[1-9][0-9]{0,9}$/u));
  if (!uuid.test(artifact.identity.organizationId) || artifact.identity.organizationId !== snapshot.context.organizationId ||
    !key.test(artifact.reportId) || artifact.reportId !== `parallax-${expectedRunId}-${expectedAttempt}` ||
    artifact.identity.githubRepositoryId !== required(env, 'GITHUB_REPOSITORY_ID', /^[1-9][0-9]{0,19}$/u) ||
    artifact.identity.runId !== expectedRunId ||
    artifact.identity.runAttempt !== expectedAttempt ||
    artifact.identity.ref !== required(env, 'GITHUB_REF', /^refs\/(?:heads|tags)\/[A-Za-z0-9._/-]+$/u) ||
    artifact.identity.workflowRef !== required(env, 'GITHUB_WORKFLOW_REF', /^[A-Za-z0-9_.\/-]+@refs\/(?:heads|tags)\/[A-Za-z0-9._/-]+$/u)) {
    throw new CliError('Report artifact is not bound to the current workflow attempt.', 4);
  }

  const token = await githubOidcToken(env);
  const base = apiBase(required(env, 'PARALLAX_API_BASE_URL'));
  const endpoint = new URL(`/v1/organizations/${artifact.identity.organizationId}/analysis-reports`, base);
  const body = {
    reportId: artifact.reportId,
    repositoryId: artifact.identity.repositoryId,
    ref: artifact.identity.ref,
    workflowRef: artifact.identity.workflowRef,
    runId: artifact.identity.runId,
    runAttempt: artifact.identity.runAttempt,
    snapshot,
  };
  const response = await fetch(endpoint, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(8_000),
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      'idempotency-key': `parallax:${artifact.reportId}:${artifact.identity.runAttempt}`,
      accept: 'application/json',
    },
    body: JSON.stringify(body),
  }).catch(() => { throw new CliError('Parallax report upload could not reach the API.', 5); });
  let payload: unknown;
  try { payload = JSON.parse(await readResponse(response, 64 * 1024)); }
  catch { throw new CliError('Parallax API response was not valid bounded JSON.', 5); }
  if (!response.ok) {
    const code = typeof payload === 'object' && payload && 'error' in payload &&
      typeof payload.error === 'object' && payload.error && 'code' in payload.error &&
      typeof payload.error.code === 'string' ? payload.error.code : 'UPLOAD_REJECTED';
    throw new CliError(`Parallax rejected the report (${response.status} ${code}).`, 5);
  }
  return payload;
}
