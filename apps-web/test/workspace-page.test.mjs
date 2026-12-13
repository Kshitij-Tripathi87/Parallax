import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const pageUrl = new URL('../app/workspace/page.tsx', import.meta.url);
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'next/headers') {
      const source = `export async function cookies() {
        const session = globalThis.__parallaxWorkspaceSession ?? "";
        return { get: () => session ? ({ value: session }) : undefined };
      }`;
      return { shortCircuit: true, url: `data:text/javascript,${encodeURIComponent(source)}` };
    }
    if (specifier === 'next/link') {
      return { shortCircuit: true, url: new URL('./next-link-stub.mjs', import.meta.url).href };
    }
    if (specifier.startsWith('.') &&
      !['.ts', '.tsx', '.js', '.mjs'].some(extension => specifier.endsWith(extension))) {
      return next(`${specifier}.ts`, context);
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url !== pageUrl.href) return next(url, context);
    const source = readFileSync(new URL(url), 'utf8');
    return { shortCircuit: true, format: 'module', source: ts.transpileModule(source, {
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2024 },
    }).outputText };
  },
});
const { default: WorkspacePage } = await import(pageUrl.href);
hooks.deregister();

const orgId = '01234567-89ab-cdef-0123-456789abcdef';
const repoId = '11234567-89ab-cdef-0123-456789abcdef';
const changeId = '21234567-89ab-cdef-0123-456789abcdef';
const session = 'a'.repeat(43);
const organization = { id: orgId, name: 'Northstar', slug: 'northstar', status: 'active', role: 'owner' };
const repository = { id: repoId, fullName: 'northstar/billing', defaultBranch: 'main', isPrivate: true, installation: 'northstar' };
const change = {
  id: changeId, stableChangeKey: 'change-001', ruleId: 'operation.removed', ruleVersion: '2',
  changeKind: 'operation_removed', structuralSeverity: 'high', operationId: 'getCustomer',
  httpMethod: 'GET', apiPath: '/v1/customers/{id}', jsonPointer: '/paths/~1customers~1{id}/get',
  detectedAt: '2026-12-13T10:00:00.000Z', sourceName: 'Stripe API', sourceStatus: 'current',
  mappingState: 'confirmed_by_user', sourceImpactState: 'probable', testCoverageState: 'stale',
  verificationState: 'passed', commitSha: 'b'.repeat(64), assessmentDigest: 'sha256:' + 'c'.repeat(64),
};

function restoreEnvironment(t, previous) {
  t.after(() => {
    for (const key of ['PARALLAX_API_URL', 'PARALLAX_LOCAL_COMPOSE', 'PARALLAX_BROWSER_SIGN_IN']) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
    if (previous.session === undefined) delete globalThis.__parallaxWorkspaceSession;
    else globalThis.__parallaxWorkspaceSession = previous.session;
  });
}

async function render(t, responses, searchParams = {}) {
  const previous = {
    PARALLAX_API_URL: process.env.PARALLAX_API_URL,
    PARALLAX_LOCAL_COMPOSE: process.env.PARALLAX_LOCAL_COMPOSE,
    PARALLAX_BROWSER_SIGN_IN: process.env.PARALLAX_BROWSER_SIGN_IN,
    session: globalThis.__parallaxWorkspaceSession,
  };
  restoreEnvironment(t, previous);
  process.env.PARALLAX_API_URL = 'https://parallax.example.invalid';
  delete process.env.PARALLAX_LOCAL_COMPOSE;
  globalThis.__parallaxWorkspaceSession = session;
  t.mock.method(globalThis, 'fetch', async (endpoint, options) => {
    assert.equal(options.cache, 'no-store');
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers.cookie, '__Host-parallax-session=' + session);
    const response = responses.shift();
    if (response instanceof Error) throw response;
    if (!response) assert.fail('Unexpected workspace request: ' + endpoint);
    return response;
  });
  return renderToStaticMarkup(await WorkspacePage({ searchParams: Promise.resolve(searchParams) }));
}

test('unauthenticated workspace offers sign-in only when explicitly enabled', async t => {
  const previous = {
    PARALLAX_API_URL: process.env.PARALLAX_API_URL,
    PARALLAX_LOCAL_COMPOSE: process.env.PARALLAX_LOCAL_COMPOSE,
    PARALLAX_BROWSER_SIGN_IN: process.env.PARALLAX_BROWSER_SIGN_IN,
    session: globalThis.__parallaxWorkspaceSession,
  };
  restoreEnvironment(t, previous);
  process.env.PARALLAX_API_URL = 'https://parallax.example.invalid';
  process.env.PARALLAX_BROWSER_SIGN_IN = 'enabled';
  delete globalThis.__parallaxWorkspaceSession;
  const calls = t.mock.method(globalThis, 'fetch', async () => assert.fail('Must not call the API without a session.'));
  const html = renderToStaticMarkup(await WorkspacePage({ searchParams: Promise.resolve({}) }));
  assert.ok(html.includes('Sign in required'));
  assert.ok(html.includes('action="/v1/auth/start"'));
  assert.equal(calls.mock.callCount(), 0);
});

test('renders authorized workspace, repository and live change with evidence link', async t => {
  const html = await render(t, [
    Response.json({ items: [organization] }),
    Response.json({ items: [repository] }),
    Response.json({ items: [change] }),
  ], { org: orgId, repo: repoId });
  assert.equal((html.match(/workspace-selector-form/g) ?? []).length, 2);
  assert.ok(html.includes('type="hidden" name="org"'));
  for (const value of [
    'Northstar', 'northstar/billing', 'GET /v1/customers/{id}', 'Structural risk: high',
    'Source impact: probable', 'Verification: passed', 'confirmed by user mapping', 'Inspect evidence',
    '/evidence?org=' + orgId, 'repo=' + repoId, 'change=' + changeId,
  ]) assert.ok(html.includes(value), 'Expected rendered workspace to include: ' + value);
});

test('shows an explicit empty state when no repository read grants exist', async t => {
  const html = await render(t, [Response.json({ items: [organization] }), Response.json({ items: [] })]);
  assert.ok(html.includes('No repositories have been granted'));
  assert.ok(!html.includes('Inspect evidence'));
});

test('does not expose repository changes after a denied repository read', async t => {
  const html = await render(t, [Response.json({ items: [organization] }), new Response(null, { status: 404 })]);
  assert.ok(html.includes('Repository access is unavailable'));
  assert.ok(!html.includes('Stripe API'));
});

test('expired sessions and unavailable API responses fail closed without leaking errors', async t => {
  await t.test('expired session', async st => {
    const html = await render(st, [new Response(null, { status: 401 })]);
    assert.ok(html.includes('Your session has expired'));
    assert.ok(!html.includes('Northstar'));
  });
  await t.test('transport failure', async st => {
    const html = await render(st, [new Error('internal host and credential failure')]);
    assert.ok(html.includes('could not be reached'));
    assert.ok(!html.includes('internal host and credential failure'));
  });
});

test('unconfigured deployment never renders demo workspace data', async t => {
  const previous = {
    PARALLAX_API_URL: process.env.PARALLAX_API_URL,
    PARALLAX_LOCAL_COMPOSE: process.env.PARALLAX_LOCAL_COMPOSE,
    PARALLAX_BROWSER_SIGN_IN: process.env.PARALLAX_BROWSER_SIGN_IN,
    session: globalThis.__parallaxWorkspaceSession,
  };
  restoreEnvironment(t, previous);
  delete process.env.PARALLAX_API_URL;
  delete globalThis.__parallaxWorkspaceSession;
  const html = renderToStaticMarkup(await WorkspacePage({ searchParams: Promise.resolve({}) }));
  assert.ok(html.includes('live workspace API is not configured'));
  assert.ok(!html.includes('Northstar'));
});
