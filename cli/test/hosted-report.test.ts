import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { buildHostedReport, uploadHostedReport, type HostedConfig } from '../src/hosted-report.ts';

const ids = {
  organization: '10000000-0000-4000-8000-000000000001',
  repository: '10000000-0000-4000-8000-000000000002',
  analysisRun: '10000000-0000-4000-8000-000000000003',
  contractVersion: '10000000-0000-4000-8000-000000000004',
};
const baseline = {
  openapi: '3.1.0',
  info: { title: 'Accounts API', version: '2025-01-01' },
  paths: {
    '/accounts': {
      get: { operationId: 'listAccounts', responses: { '200': { description: 'Accounts' } } },
    },
  },
};
const candidate = {
  openapi: '3.1.0',
  info: { title: 'Accounts API', version: '2026-12-13' },
  paths: {},
};
const config: HostedConfig = {
  project: { repositoryRoot: '.' },
  contracts: [{
    id: 'accounts-api',
    baseline: 'baseline.openapi.json',
    candidate: 'candidate.openapi.json',
    adapterId: 'openapi-structural-diff',
  }],
  analysis: {
    maxFiles: 100,
    maxFileBytes: 1024 * 1024,
    includeRoots: ['src'],
    excludeRoots: [],
    maxTotalBytes: 16 * 1024 * 1024,
  },
};

function git(root: string, args: string[]): string {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'parallax-hosted-report-'));
  try {
    git(root, ['init', '--quiet']);
    git(root, ['config', 'user.name', 'Parallax Test']);
    git(root, ['config', 'user.email', 'parallax-test@example.invalid']);
    writeFileSync(join(root, 'baseline.openapi.json'), JSON.stringify(baseline));
    writeFileSync(join(root, 'candidate.openapi.json'), JSON.stringify(candidate));
    git(root, ['add', 'baseline.openapi.json', 'candidate.openapi.json']);
    git(root, ['commit', '--quiet', '-m', 'fixture contract pair']);
    const sha = git(root, ['rev-parse', 'HEAD']);
    const env = {
      ...process.env,
      GITHUB_ACTIONS: 'true',
      GITHUB_REPOSITORY: 'example/service',
      GITHUB_REPOSITORY_ID: '123456789',
      GITHUB_REF: 'refs/heads/main',
      GITHUB_SHA: sha,
      GITHUB_WORKFLOW_REF: 'example/service/.github/workflows/parallax.yml@refs/heads/main',
      GITHUB_RUN_ID: '987654321',
      GITHUB_RUN_ATTEMPT: '1',
      PARALLAX_ORGANIZATION_ID: ids.organization,
      PARALLAX_INTERNAL_REPOSITORY_ID: ids.repository,
      PARALLAX_ANALYSIS_RUN_ID: ids.analysisRun,
      PARALLAX_CONTRACT_VERSION_ID: ids.contractVersion,
      PARALLAX_ANALYZER_NAME: 'parallax',
      PARALLAX_ANALYZER_VERSION: '0.1.0',
      PARALLAX_ADAPTER_NAME: 'openapi-structural-diff',
      PARALLAX_ADAPTER_VERSION: '1',
    };
    const report = buildHostedReport(config, root, '0.1.0', env, new Date('2026-12-13T09:00:00.000Z'));
    return { root, env, report };
  } catch (error) {
    rmSync(root, { recursive: true, force: true });
    throw error;
  }
}


function stripeFixture() {
  const root = mkdtempSync(join(tmpdir(), 'parallax-stripe-hosted-report-'));
  try {
    git(root, ['init', '--quiet']);
    git(root, ['config', 'user.name', 'Parallax Test']);
    git(root, ['config', 'user.email', 'parallax-test@example.invalid']);
    writeFileSync(join(root, '.gitignore'), 'node_modules/\\n');
    writeFileSync(join(root, 'package-lock.json'), JSON.stringify({
      name: 'stripe-hosted-fixture',
      lockfileVersion: 3,
      packages: {
        '': { name: 'stripe-hosted-fixture' },
        'node_modules/stripe': { version: '14.25.0', integrity: 'sha512-' + 'a'.repeat(32) },
      },
    }));
    writeFileSync(join(root, 'baseline.openapi.json'), JSON.stringify({
      openapi: '3.1.0',
      info: { title: 'Stripe API', version: '2025-01-01' },
      paths: {
        '/v1/checkout/sessions': { post: { operationId: 'createCheckoutSession', responses: { '200': { description: 'Checkout session' } } } },
        '/v1/billing_portal/sessions': { post: { operationId: 'createBillingPortalSession', responses: { '200': { description: 'Billing portal session' } } } },
      },
    }));
    writeFileSync(join(root, 'candidate.openapi.json'), JSON.stringify({
      openapi: '3.1.0',
      info: { title: 'Stripe API', version: '2026-12-13' },
      paths: {},
    }));
    mkdirSync(join(root, 'src'), { recursive: true });
    writeFileSync(join(root, 'src', 'billing.ts'), `import Stripe from 'stripe';
const stripe = new Stripe('sk_test');
stripe.checkout.sessions.create({ customer: 'cus_123' });
stripe.billingPortal.sessions.create({ customer: 'cus_123' });
`);
    writeFileSync(join(root, 'src', 'lookalike.ts'), `const fake = { checkout: { sessions: { create(_input: unknown): unknown { return null; } } } };
fake.checkout.sessions.create({});
`);

    const stripeRoot = join(root, 'node_modules', 'stripe');
    mkdirSync(join(stripeRoot, 'types', 'Checkout'), { recursive: true });
    mkdirSync(join(stripeRoot, 'types', 'BillingPortal'), { recursive: true });
    mkdirSync(join(stripeRoot, 'cjs', 'resources', 'Checkout'), { recursive: true });
    mkdirSync(join(stripeRoot, 'cjs', 'resources', 'BillingPortal'), { recursive: true });
    writeFileSync(join(stripeRoot, 'package.json'), JSON.stringify({ name: 'stripe', version: '14.25.0' }));
    writeFileSync(join(stripeRoot, 'types', 'index.d.ts'), `import { SessionsResource as CheckoutSessions } from './Checkout/SessionsResource';
import { SessionsResource as BillingPortalSessions } from './BillingPortal/SessionsResource';
export default class Stripe {
  constructor(key: string);
  checkout: { sessions: CheckoutSessions };
  billingPortal: { sessions: BillingPortalSessions };
}
`);
    writeFileSync(join(stripeRoot, 'types', 'Checkout', 'SessionsResource.d.ts'),
      'export declare class SessionsResource { create(params: unknown): unknown; }\\n');
    writeFileSync(join(stripeRoot, 'types', 'BillingPortal', 'SessionsResource.d.ts'),
      'export declare class SessionsResource { create(params: unknown): unknown; }\\n');
    writeFileSync(join(stripeRoot, 'cjs', 'resources', 'Checkout', 'Sessions.js'),
      `exports.Sessions = { create: stripeMethod({ method: 'POST', fullPath: '/v1/checkout/sessions' }) };\\n`);
    writeFileSync(join(stripeRoot, 'cjs', 'resources', 'BillingPortal', 'Sessions.js'),
      `exports.Sessions = { create: stripeMethod({ method: 'POST', fullPath: '/v1/billing_portal/sessions' }) };\\n`);

    git(root, ['add', '.gitignore', 'package-lock.json', 'baseline.openapi.json', 'candidate.openapi.json', 'src']);
    git(root, ['commit', '--quiet', '-m', 'stripe source fixture']);
    const sha = git(root, ['rev-parse', 'HEAD']);
    const env = {
      ...process.env,
      GITHUB_ACTIONS: 'true',
      GITHUB_REPOSITORY: 'example/service',
      GITHUB_REPOSITORY_ID: '123456789',
      GITHUB_REF: 'refs/heads/main',
      GITHUB_SHA: sha,
      GITHUB_WORKFLOW_REF: 'example/service/.github/workflows/parallax.yml@refs/heads/main',
      GITHUB_RUN_ID: '987654321',
      GITHUB_RUN_ATTEMPT: '1',
      PARALLAX_ORGANIZATION_ID: ids.organization,
      PARALLAX_INTERNAL_REPOSITORY_ID: ids.repository,
      PARALLAX_ANALYSIS_RUN_ID: ids.analysisRun,
      PARALLAX_CONTRACT_VERSION_ID: ids.contractVersion,
      PARALLAX_ANALYZER_NAME: 'parallax',
      PARALLAX_ANALYZER_VERSION: '0.1.0',
      PARALLAX_ADAPTER_NAME: 'stripe-node',
      PARALLAX_ADAPTER_VERSION: '14.25.0',
    };
    const stripeConfig: HostedConfig = {
      ...config,
      contracts: [{ ...config.contracts[0], adapterId: 'stripe-node' }],
      analysis: {
        ...config.analysis,
        includeRoots: ['src'],
        excludeRoots: [],
        includeTests: true,
        exclude: [],
        maxTotalBytes: 16 * 1024 * 1024,
      },
    };
    const report = buildHostedReport(stripeConfig, root, '0.1.0', env, new Date('2026-12-13T09:00:00.000Z'));
    return { root, env, report, stripeConfig };
  } catch (error) {
    rmSync(root, { recursive: true, force: true });
    throw error;
  }
}

test('builds a commit-bound customer-authorized OpenAPI report without source-code claims', t => {
  const { root, env, report } = fixture();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  assert.equal(report.repositoryId, '123456789');
  assert.equal(report.ref, env.GITHUB_REF);
  assert.equal(report.workflowRef, env.GITHUB_WORKFLOW_REF);
  assert.equal(report.snapshot.context.mode, 'customer_authorized');
  assert.equal(report.snapshot.context.commitSha, env.GITHUB_SHA);
  assert.equal(report.snapshot.context.organizationId, ids.organization);
  assert.equal(report.snapshot.context.repositoryId, ids.repository);
  assert.equal(report.snapshot.context.analysisRunId, ids.analysisRun);
  assert.equal(report.snapshot.context.contractVersionId, ids.contractVersion);
  assert.equal(report.snapshot.nodes.filter(node => node.type === 'contract_change').length, 1);
  assert.equal(report.snapshot.nodes.filter(node => node.type === 'source_file').length, 0);
  assert.equal(report.snapshot.context.scope.languages[0], 'openapi');
  assert.ok(report.snapshot.context.scope.limitations.some(value => value === 'SOURCE_CODE_MAPPING_NOT_ANALYZED'));
  assert.match(report.reportId, /^sha256:[0-9a-f]{64}$/u);
});


test('builds exact Stripe 14.25.0 source-to-contract paths and rejects lookalikes', t => {
  const { root, env, report } = stripeFixture();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const graph = report.snapshot;
  assert.equal(graph.context.adapterName, 'stripe-node');
  assert.equal(graph.context.adapterVersion, '14.25.0');
  assert.deepEqual(graph.context.scope.languages, ['openapi', 'typescript']);
  assert.equal(graph.context.scope.fileCount, 2);
  assert.equal(graph.nodes.filter(node => node.type === 'sdk_package').length, 1);
  assert.equal(graph.nodes.filter(node => node.type === 'sdk_version').length, 1);
  assert.equal(graph.nodes.filter(node => node.type === 'sdk_operation').length, 2);
  assert.equal(graph.nodes.filter(node => node.type === 'source_file').length, 1);
  assert.equal(graph.nodes.filter(node => node.type === 'call_site').length, 2);
  assert.equal(graph.edges.filter(edge => edge.type === 'MAPS_TO').length, 2);
  assert.equal(graph.edges.filter(edge => edge.type === 'USES').length, 2);
  assert.ok(graph.edges.some(edge => edge.type === 'ANALYZED_AT' && edge.evidenceClass === 'source_location'));
  assert.ok(graph.nodes.every(node => node.type !== 'call_site' || node.attributes.location.path === 'src/billing.ts'));
  assert.ok(!graph.context.scope.limitations.includes('SOURCE_CODE_MAPPING_NOT_ANALYZED'));
  assert.ok(!graph.context.scope.limitations.includes('SDK_RESOLUTION_NOT_ANALYZED'));
  assert.ok(graph.context.scope.limitations.includes('SDK_PROPERTY_FLOW_NOT_ANALYZED'));
  assert.equal(report.repositoryId, '123456789');
  assert.equal(report.snapshot.context.commitSha, env.GITHUB_SHA);
});

test('requires the GitHub checkout SHA and a clean working tree', t => {
  const { root, env } = fixture();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  assert.throws(() => buildHostedReport(config, root, '0.1.0', { ...env, GITHUB_SHA: 'b'.repeat(40) }),
    /HEAD does not match GITHUB_SHA/u);
  writeFileSync(join(root, 'uncommitted.ts'), 'export {};');
  assert.throws(() => buildHostedReport(config, root, '0.1.0', env), /clean Git working tree/u);
});

test('uploads one report through GitHub Actions OIDC and preserves the idempotency key', async t => {
  const { root, env, report } = fixture();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const reportPath = join(root, 'report.json');
  writeFileSync(reportPath, JSON.stringify(report));
  const requestEnv = {
    ...env,
    ACTIONS_ID_TOKEN_REQUEST_URL: 'https://pipelines.actions.githubusercontent.com/runtime/oidc?api-version=1',
    ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'runtime-request-secret',
    PARALLAX_API_BASE_URL: 'https://api.parallax.example',
    PARALLAX_CI_AUDIENCE: 'parallax-staging',
  };
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const fakeFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.startsWith('https://pipelines.actions.githubusercontent.com/')) {
      assert.equal(init?.method, 'GET');
      assert.equal((init?.headers as Record<string, string>).authorization, 'Bearer runtime-request-secret');
      assert.equal(new URL(url).searchParams.get('audience'), 'parallax-staging');
      return Response.json({ value: 'header.payload.signature' });
    }
    assert.equal(url, `https://api.parallax.example/v1/organizations/${ids.organization}/analysis-reports`);
    assert.equal(init?.method, 'POST');
    const headers = init?.headers as Record<string, string>;
    assert.equal(headers.authorization, 'Bearer header.payload.signature');
    assert.equal(headers['idempotency-key'], report.reportId);
    const body = JSON.parse(String(init?.body));
    assert.equal(body.reportId, report.reportId);
    assert.equal(body.repositoryId, '123456789');
    return Response.json({
      reportId: report.reportId, status: 'accepted', analysisRunId: ids.analysisRun,
    }, { status: 202 });
  };
  const receipt = await uploadHostedReport(reportPath, requestEnv, fakeFetch);
  assert.equal(receipt.status, 'accepted');
  assert.equal(calls.length, 2);
});

test('rejects a report from another commit before requesting an OIDC token', async t => {
  const { root, env, report } = fixture();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const reportPath = join(root, 'report.json');
  writeFileSync(reportPath, JSON.stringify(report));
  const requestEnv = {
    ...env,
    GITHUB_SHA: 'b'.repeat(40),
    ACTIONS_ID_TOKEN_REQUEST_URL: 'https://pipelines.actions.githubusercontent.com/runtime/oidc',
    ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'runtime-request-secret',
    PARALLAX_API_BASE_URL: 'https://api.parallax.example',
    PARALLAX_CI_AUDIENCE: 'parallax-staging',
  };
  let calls = 0;
  const fakeFetch: typeof fetch = async () => {
    calls++;
    return Response.json({ value: 'header.payload.signature' });
  };
  await assert.rejects(uploadHostedReport(reportPath, requestEnv, fakeFetch), /does not match/u);
  assert.equal(calls, 0);
});
