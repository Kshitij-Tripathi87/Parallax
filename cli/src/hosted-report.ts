import { spawnSync } from 'node:child_process';
import { assertFinalizedGraph, buildCustomerContractGraph, digest, normalizeRepositoryPath } from '../../packages/evidence-graph/src/index.ts';
import type { Digest, GraphContext, GraphSnapshot } from '@parallax/evidence-contracts';
import { CliError, readBounded } from './files.ts';
import { diffContracts } from './diff.ts';
import { fingerprint, isObject, readSnapshot } from './openapi.ts';
import { gitContext } from './repository.ts';
import { analyzeStripeNodeCalls } from './stripe-node-adapter.ts';

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u;
const oidcAudiencePattern = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,255}$/u;
const gitSha = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u;
const limitations = [
  'OPENAPI_CONTRACT_ONLY',
  'SOURCE_CODE_MAPPING_NOT_ANALYZED',
  'SDK_RESOLUTION_NOT_ANALYZED',
  'TEST_DISCOVERY_NOT_ANALYZED',
  'RUNTIME_IMPACT_NOT_ASSESSED',
] as const;

export type HostedConfig = {
  project: { repositoryRoot: string };
  contracts: Array<{ id: string; baseline: string; candidate: string; adapterId: string }>;
  analysis: {
    maxFiles: number;
    maxFileBytes: number;
    includeRoots?: string[];
    excludeRoots?: string[];
    maxTotalBytes?: number;
    includeTests?: boolean;
    exclude?: string[];
  };
};
export type HostedReport = {
  reportId: string;
  repositoryId: string;
  ref: string;
  workflowRef: string;
  runId: string;
  runAttempt: number;
  snapshot: GraphSnapshot;
};

function requiredEnv(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name]?.trim();
  if (!value) throw new CliError(`Hosted report requires ${name}.`, 2);
  return value;
}
function uuidEnv(env: NodeJS.ProcessEnv, name: string): string {
  const value = requiredEnv(env, name);
  if (!uuid.test(value)) throw new CliError(`${name} must be a UUID.`, 2);
  return value;
}
function readJsonBounded(response: Response, limit: number): Promise<Record<string, unknown>> {
  return (async () => {
    if (!response.body) throw new CliError('Hosted service returned an empty response.', 4);
    const chunks: Uint8Array[] = [];
    let size = 0;
    for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {
      size += chunk.byteLength;
      if (size > limit) throw new CliError('Hosted service response exceeded its size limit.', 4);
      chunks.push(chunk);
    }
    let value: unknown;
    try {
      value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      throw new CliError('Hosted service returned an invalid response.', 4);
    }
    if (!isObject(value)) throw new CliError('Hosted service returned an invalid response.', 4);
    return value;
  })();
}

function cleanGitTree(root: string): void {
  const environment = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/iu.test(key)));
  const result = spawnSync('git', ['--no-optional-locks', '-c', 'core.fsmonitor=false',
    'status', '--porcelain=v1', '--untracked-files=all'], {
    cwd: root, env: environment, encoding: 'utf8', timeout: 5000, maxBuffer: 1024 * 1024, windowsHide: true,
  });
  if (result.status !== 0 || result.error || result.stdout.trim()) {
    throw new CliError('Hosted analysis requires a clean Git working tree at the workflow commit.', 2);
  }
}

export function buildHostedReport(
  config: HostedConfig,
  root: string,
  cliVersion: string,
  env: NodeJS.ProcessEnv = process.env,
  now = new Date(),
): HostedReport {
  if (env.GITHUB_ACTIONS !== 'true') throw new CliError('Customer-authorized reports can only be built inside GitHub Actions.', 2);
  if (config.contracts.length !== 1) throw new CliError('Hosted contract reports currently support exactly one configured contract pair.', 2);
  const pair = config.contracts[0];
  const repositoryLocator = requiredEnv(env, 'GITHUB_REPOSITORY');
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/u.test(repositoryLocator)) {
    throw new CliError('GITHUB_REPOSITORY is invalid.', 2);
  }
  const repositoryId = requiredEnv(env, 'GITHUB_REPOSITORY_ID');
  if (!/^[1-9][0-9]{0,19}$/u.test(repositoryId)) throw new CliError('GITHUB_REPOSITORY_ID is invalid.', 2);
  const ref = requiredEnv(env, 'GITHUB_REF');
  const workflowRef = requiredEnv(env, 'GITHUB_WORKFLOW_REF');
  if (ref.length > 256 || workflowRef.length > 512 || /[\x00-\x1f\x7f]/u.test(ref + workflowRef)) {
    throw new CliError('GitHub workflow identity is invalid.', 2);
  }
  const runId = requiredEnv(env, 'GITHUB_RUN_ID');
  const runAttempt = Number(requiredEnv(env, 'GITHUB_RUN_ATTEMPT'));
  if (!/^[1-9][0-9]{0,19}$/u.test(runId) || !Number.isSafeInteger(runAttempt) || runAttempt < 1 || runAttempt > 2147483647) {
    throw new CliError('GitHub workflow run identity is invalid.', 2);
  }
  const commitSha = requiredEnv(env, 'GITHUB_SHA');
  if (!gitSha.test(commitSha)) throw new CliError('GITHUB_SHA is invalid.', 2);
  const repository = gitContext(root);
  if (!repository || repository.root !== root || repository.head !== commitSha) {
    throw new CliError('The checked-out repository HEAD does not match GITHUB_SHA.', 2);
  }
  cleanGitTree(root);

  const organizationId = uuidEnv(env, 'PARALLAX_ORGANIZATION_ID');
  const internalRepositoryId = uuidEnv(env, 'PARALLAX_INTERNAL_REPOSITORY_ID');
  const analysisRunId = uuidEnv(env, 'PARALLAX_ANALYSIS_RUN_ID');
  const contractVersionId = uuidEnv(env, 'PARALLAX_CONTRACT_VERSION_ID');
  const analyzerName = requiredEnv(env, 'PARALLAX_ANALYZER_NAME');
  const analyzerVersion = requiredEnv(env, 'PARALLAX_ANALYZER_VERSION');
  const adapterName = requiredEnv(env, 'PARALLAX_ADAPTER_NAME');
  const adapterVersion = requiredEnv(env, 'PARALLAX_ADAPTER_VERSION');
  if (analyzerVersion !== cliVersion || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/u.test(analyzerName) ||
    !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/u.test(adapterName) ||
    !/^[A-Za-z0-9][A-Za-z0-9._+-]{0,63}$/u.test(adapterVersion) ||
    pair.adapterId !== adapterName) {
    throw new CliError('Configured adapter identity does not match PARALLAX_ADAPTER_NAME and version.', 2);
  }
  const baseline = readSnapshot(pair.baseline, root);
  const candidate = readSnapshot(pair.candidate, root);
  const info = candidate.document.info;
  if (!isObject(info) || typeof info.version !== 'string' || !info.version.trim()) {
    throw new CliError('Candidate OpenAPI document must contain info.version.', 3);
  }
  const contractDigest = fingerprint(candidate.document);
  const comparison = diffContracts(baseline.document, candidate.document, pair.id);
  if (comparison.changes.length > 16) {
    throw new CliError('Hosted graph promotion currently accepts at most 16 structural changes per report.', 3);
  }
  const includeRoots = (config.analysis.includeRoots?.length ? config.analysis.includeRoots : ['.'])
    .map(value => normalizeRepositoryPath(value, true)).sort();
  const excludeRoots = (config.analysis.excludeRoots ?? []).map(value => normalizeRepositoryPath(value, true)).sort();
  const maxTotalBytes = config.analysis.maxTotalBytes ?? 64 * 1024 * 1024;
  if (!Number.isSafeInteger(maxTotalBytes) || maxTotalBytes < 1) {
    throw new CliError('analysis.maxTotalBytes must be a positive integer.', 2);
  }

  const sourceAnalysis = pair.adapterId === 'stripe-node'
    ? analyzeStripeNodeCalls(root, {
      includeRoots, excludeRoots,
      maxFiles: config.analysis.maxFiles,
      maxFileBytes: config.analysis.maxFileBytes,
      maxTotalBytes,
      includeTests: config.analysis.includeTests ?? true,
      excludePatterns: config.analysis.exclude ?? [],
    })
    : undefined;
  if (sourceAnalysis && (sourceAnalysis.adapterName !== adapterName || sourceAnalysis.adapterVersion !== adapterVersion)) {
    throw new CliError('The installed Stripe adapter version does not match the trusted workflow configuration.', 2);
  }
  if (!sourceAnalysis && pair.adapterId !== 'openapi-structural-diff') {
    throw new CliError('The configured hosted adapter is not supported by this CLI build.', 2);
  }
  const reportLimitations = sourceAnalysis
    ? ['STRIPE_NODE_14_25_0', 'SDK_PROPERTY_FLOW_NOT_ANALYZED', 'TEST_DISCOVERY_NOT_ANALYZED',
      'RUNTIME_IMPACT_NOT_ASSESSED', ...sourceAnalysis.limitations]
    : [...limitations];
  const createdAt = now.toISOString();
  const sourceEvidence = sourceAnalysis ? {
    adapterName: sourceAnalysis.adapterName,
    adapterVersion: sourceAnalysis.adapterVersion,
    packageIntegrity: sourceAnalysis.packageIntegrity,
    filesScanned: sourceAnalysis.filesScanned,
    sourceBytes: sourceAnalysis.sourceBytes,
    languages: sourceAnalysis.languages,
    mappings: sourceAnalysis.mappings,
    calls: sourceAnalysis.calls,
    limitations: sourceAnalysis.limitations,
  } : null;
  const reportDigestInput = {
    schemaVersion: 1,
    kind: 'openapi_contract_pair',
    contractId: pair.id,
    baselineRawHash: baseline.rawHash,
    candidateRawHash: candidate.rawHash,
    baselineCanonicalHash: fingerprint(baseline.document),
    candidateCanonicalHash: contractDigest,
    changes: comparison.changes,
    sourceEvidence,
    limitations: reportLimitations,
  };
  const context: GraphContext = {
    organizationId,
    repositoryId: internalRepositoryId,
    analysisRunId,
    commitSha,
    contractDigest: contractDigest as Digest,
    analyzerName,
    analyzerVersion,
    adapterName,
    adapterVersion,
    schemaVersion: 1,
    mode: 'customer_authorized',
    repositoryLocator,
    contractVersionId,
    reportDigest: digest(reportDigestInput),
    graphBuilderVersion: 'customer-contract-v1',
    impactRuleSetVersion: '1',
    createdAt,
    scope: {
      includeRoots,
      excludeRoots,
      fileCount: sourceAnalysis?.filesScanned ?? 0,
      languages: sourceAnalysis?.languages ?? ['openapi'],
      limits: {
        maxFiles: config.analysis.maxFiles,
        maxFileBytes: config.analysis.maxFileBytes,
        maxTotalBytes,
      },
      limitations: [...reportLimitations],
    },
  };
  const snapshot = buildCustomerContractGraph({
    context,
    contractVersion: info.version,
    changes: comparison.changes.map(change => ({
      id: change.id,
      rule: change.rule,
      operation: change.operation,
      pointer: change.pointer,
    })),
    reportDigestInput,
    limitations: reportLimitations,
    sdkMappings: sourceAnalysis?.mappings,
    sdkCalls: sourceAnalysis?.calls,
  });
  const reportId = digest({ graphDigest: snapshot.digest, runId, runAttempt });
  return { reportId, repositoryId, ref, workflowRef, runId, runAttempt, snapshot };
}

async function requestGitHubOidcToken(
  audience: string,
  env: NodeJS.ProcessEnv,
  fetchImpl: typeof fetch,
): Promise<string> {
  const requestUrl = requiredEnv(env, 'ACTIONS_ID_TOKEN_REQUEST_URL');
  const requestToken = requiredEnv(env, 'ACTIONS_ID_TOKEN_REQUEST_TOKEN');
  let endpoint: URL;
  try { endpoint = new URL(requestUrl); } catch { throw new CliError('GitHub Actions OIDC endpoint is invalid.', 2); }
  if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password || endpoint.hash ||
    !endpoint.hostname.endsWith('.actions.githubusercontent.com')) {
    throw new CliError('GitHub Actions OIDC endpoint is not trusted.', 2);
  }
  endpoint.searchParams.set('audience', audience);
  let response: Response;
  try {
    response = await fetchImpl(endpoint, {
      method: 'GET', redirect: 'error', signal: AbortSignal.timeout(4500),
      headers: { authorization: `Bearer ${requestToken}`, accept: 'application/json' },
    });
  } catch {
    throw new CliError('Could not obtain a GitHub Actions OIDC token.', 4);
  }
  if (!response.ok) throw new CliError(`GitHub Actions OIDC token request failed (${response.status}).`, 4);
  const body = await readJsonBounded(response, 16 * 1024);
  const value = body.value;
  if (typeof value !== 'string' || value.length > 8192 ||
    !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/u.test(value)) {
    throw new CliError('GitHub Actions returned an invalid OIDC token.', 4);
  }
  return value;
}

export async function uploadHostedReport(
  reportPath: string,
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<Record<string, unknown>> {
  let report: HostedReport;
  try {
    report = JSON.parse(readBounded(reportPath, 512 * 1024)) as HostedReport;
  } catch (error) {
    if (error instanceof CliError) throw error;
    throw new CliError('Hosted report file is invalid or unreadable.', 2);
  }
  if (!report || typeof report !== 'object' || !uuid.test(report.snapshot?.context?.organizationId ?? '') ||
    report.snapshot.context.organizationId !== env.PARALLAX_ORGANIZATION_ID ||
    report.snapshot.context.repositoryId !== env.PARALLAX_INTERNAL_REPOSITORY_ID ||
    report.snapshot.context.analysisRunId !== env.PARALLAX_ANALYSIS_RUN_ID ||
    report.snapshot.context.contractVersionId !== env.PARALLAX_CONTRACT_VERSION_ID ||
    report.snapshot.context.analyzerName !== env.PARALLAX_ANALYZER_NAME ||
    report.snapshot.context.analyzerVersion !== env.PARALLAX_ANALYZER_VERSION ||
    report.snapshot.context.adapterName !== env.PARALLAX_ADAPTER_NAME ||
    report.snapshot.context.adapterVersion !== env.PARALLAX_ADAPTER_VERSION ||
    report.repositoryId !== env.GITHUB_REPOSITORY_ID ||
    report.snapshot.context.commitSha !== env.GITHUB_SHA ||
    report.snapshot.context.repositoryLocator !== env.GITHUB_REPOSITORY ||
    !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/u.test(report.reportId) ||
    !/^[1-9][0-9]{0,19}$/u.test(report.repositoryId) ||
    !/^[1-9][0-9]{0,19}$/u.test(report.runId) ||
    !Number.isSafeInteger(report.runAttempt) || report.runAttempt < 1 ||
    report.ref !== env.GITHUB_REF || report.workflowRef !== env.GITHUB_WORKFLOW_REF) {
    throw new CliError('Hosted report identity does not match the current GitHub Actions job.', 2);
  }
  try {
    assertFinalizedGraph(report.snapshot, report.snapshot.context);
    const expectedReportId = digest({
      graphDigest: report.snapshot.digest, runId: report.runId, runAttempt: report.runAttempt,
    });
    if (report.reportId !== expectedReportId) throw new Error();
  } catch {
    throw new CliError('Hosted report graph or digest is invalid.', 2);
  }
  const audience = requiredEnv(env, 'PARALLAX_CI_AUDIENCE');
  if (!oidcAudiencePattern.test(audience)) throw new CliError('PARALLAX_CI_AUDIENCE is invalid.', 2);
  const baseValue = requiredEnv(env, 'PARALLAX_API_BASE_URL');
  let base: URL;
  try { base = new URL(baseValue); } catch { throw new CliError('PARALLAX_API_BASE_URL is invalid.', 2); }
  if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash || base.pathname !== '/') {
    throw new CliError('PARALLAX_API_BASE_URL must be an HTTPS origin.', 2);
  }
  const token = await requestGitHubOidcToken(audience, env, fetchImpl);
  let response: Response;
  try {
    response = await fetchImpl(new URL(`/v1/organizations/${report.snapshot.context.organizationId}/analysis-reports`, base), {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
        accept: 'application/json',
        'idempotency-key': report.reportId,
      },
      body: JSON.stringify(report),
    });
  } catch {
    throw new CliError('Could not reach the Parallax API for report submission.', 4);
  }
  const body = await readJsonBounded(response, 32 * 1024);
  if (response.status !== 202 || body.reportId !== report.reportId ||
    !['accepted', 'duplicate'].includes(String(body.status)) || typeof body.analysisRunId !== 'string') {
    const code = isObject(body.error) && typeof body.error.code === 'string' ? body.error.code : 'SUBMISSION_REJECTED';
    throw new CliError(`Parallax rejected the report (${response.status}, ${code}).`, 4);
  }
  return body;
}
