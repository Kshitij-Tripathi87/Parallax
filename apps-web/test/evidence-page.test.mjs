import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { chromium } from 'playwright-core';
import ts from 'typescript';

// Test the actual server-rendered views with a stub Next request context.
// A browser run still owns keyboard, focus and navigation behavior.
const pageUrl = new URL('../app/evidence/page.tsx', import.meta.url);
const loadingUrl = new URL('../app/evidence/loading.tsx', import.meta.url);
const panelUrl = new URL('../components/ExplanationPanel.tsx', import.meta.url);
const hooks = registerHooks({
  resolve(specifier, context, next) {
    const source = specifier === 'next/headers' ? `export async function cookies() {
      const session = globalThis.__parallaxTestSession ?? "a".repeat(43);
      return { get: () => ({ value: session }) }; }`
      : specifier === 'next/link' ? 'export default function Link({children}) { return children; }' : null;
    if (source) return { shortCircuit: true, url: `data:text/javascript,${encodeURIComponent(source)}` };
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/u.test(specifier)) {
      return next(specifier.endsWith('/ExplanationPanel') ? `${specifier}.tsx` : `${specifier}.ts`, context);
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (![pageUrl.href, loadingUrl.href, panelUrl.href].includes(url)) return next(url, context);
    const source = readFileSync(new URL(url), 'utf8');
    return { shortCircuit: true, format: 'module', source: ts.transpileModule(source,
      { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2024 } }).outputText };
  },
});
const { default: EvidencePage } = await import(pageUrl.href);
const { default: LoadingEvidence } = await import(loadingUrl.href);
hooks.deregister();

const id = '01234567-89ab-cdef-0123-456789abcdef';
const assessment = {
  structuralSeverity: 'breaking', sourceImpactState: 'unsupported', runtimeImpactState: 'not_assessed',
  testCoverageState: 'stale', mode: 'synthetic_fixture', paths: [], reasonCodes: [], limitations: [],
  commitSha: 'a'.repeat(40), graphDigest: `sha256:${'b'.repeat(64)}`,
  verification: {
    state: 'stale', workflowRef: 'fixture/repo/.github/workflows/ci.yml@refs/heads/main',
    requiredChecks: ['Build', 'Unit tests'],
    checks: [
      { checkId: 'build-1', name: 'Build', attempt: 2, commitSha: 'a'.repeat(40), conclusion: 'success',
        evidenceIds: [`sha256:${'f'.repeat(64)}`] },
      { checkId: 'tests-1', name: 'Unit tests', attempt: 2, commitSha: 'a'.repeat(40), conclusion: 'failure',
        evidenceIds: [`sha256:${'g'.repeat(64)}`] },
    ],
  },
};
const record = { id: `sha256:${'c'.repeat(64)}`, evidenceClass: 'fixture', confidence: 'uncertain', reasonCode: 'synthetic_fixture' };
const verificationRecord = { id: `sha256:${'f'.repeat(64)}`, evidenceClass: 'ci_verification',
  confidence: 'confirmed', reasonCode: 'authenticated_check_run', producerName: 'github-actions', producerVersion: 'b'.repeat(40) };
const mappedPath = { callSite: `sha256:${'d'.repeat(64)}`, edgeIds: [`sha256:${'e'.repeat(64)}`],
  provenanceIds: [record.id], confidence: 'uncertain' };

async function render(t, responses) {
  const previous = { PARALLAX_API_URL: process.env.PARALLAX_API_URL, PARALLAX_AI_UI_ENABLED: process.env.PARALLAX_AI_UI_ENABLED };
  process.env.PARALLAX_API_URL = 'https://parallax.example.invalid';
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    assert.equal(options.cache, 'no-store');
    assert.equal(options.redirect, 'error');
    const response = responses.shift();
    if (response instanceof Error) throw response;
    if (!response) assert.fail('Unexpected evidence server request');
    return response;
  });
  return renderToStaticMarkup(await EvidencePage({ searchParams: Promise.resolve({ org: id, repo: id, change: id }) }));
}

test('AI evidence selection is clearly disabled unless the console UI flag is enabled', async t => {
  delete process.env.PARALLAX_AI_UI_ENABLED;
  const html = await render(t, [
    Response.json({ state: 'ready', assessment: { ...assessment, mode: 'customer_authorized' } }),
    Response.json({ items: [], nextCursor: null }),
  ]);
  assert.match(html, /AI evidence selection/u);
  assert.match(html, /Disabled for this deployment/u);
  assert.doesNotMatch(html, /Select supporting evidence/u);
});

test('AI evidence selection action appears only when explicitly enabled for the console', async t => {
  process.env.PARALLAX_AI_UI_ENABLED = 'enabled';
  const html = await render(t, [
    Response.json({ state: 'ready', assessment: { ...assessment, mode: 'customer_authorized' } }),
    Response.json({ items: [], nextCursor: null }),
  ]);
  assert.match(html, /AI evidence selection/u);
  assert.match(html, /Select supporting evidence/u);
  assert.match(html, /The model can select existing provenance records only/u);
});

test('PAR-EG-120-001 server loading state has status semantics', () => {
  const html = renderToStaticMarkup(LoadingEvidence());
  assert.match(html, /role="status">Loading change evidence/u);
});
test('PAR-EG-121-002 PAR-EG-123-004 PAR-EG-124-005 renders empty, stale and unsupported evidence explicitly', async t => {
  const html = await render(t, [Response.json({ state: 'ready', assessment }), Response.json({ items: [], nextCursor: null })]);
  assert.match(html, /No provenance entries are available/u);
  assert.match(html, /Test evidence is for a different commit/u);
  assert.match(html, /Source impact could not be determined/u);
  assert.match(html, /Synthetic fixture/u);
});
test('renders per-check verification status, attempts, workflow and linked provenance receipts', async t => {
  const html = await render(t, [
    Response.json({ state: 'ready', assessment: { ...assessment, mode: 'customer_authorized',
      testCoverageState: 'passed', verification: { ...assessment.verification, state: 'passed' } } }),
    Response.json({ items: [verificationRecord, {
      ...verificationRecord, id: `sha256:${'g'.repeat(64)}`, reasonCode: 'authenticated_check_run',
    }], nextCursor: null }),
  ]);
  assert.match(html, /CI verification/u);
  assert.match(html, /All required checks passed for this commit/u);
  assert.match(html, /Trusted workflow/u);
  assert.match(html, /Build/u);
  assert.match(html, /Unit tests/u);
  assert.match(html, /success · attempt 2/u);
  assert.match(html, /failure · attempt 2/u);
  assert.match(html, /href="#sha256:f{64}">Evidence receipt/u);
  assert.match(html, /Producer <code>github-actions@b{40}<\/code>/u);
});

test('verification states are explained without collapsing non-green outcomes', async t => {
  await t.test('failed', async st => {
    const html = await render(st, [
      Response.json({ state: 'ready', assessment: { ...assessment, verification: { ...assessment.verification, state: 'failed' } } }),
      Response.json({ items: [], nextCursor: null }),
    ]);
    assert.match(html, /At least one required check failed for this commit/u);
  });
  await t.test('incomplete', async st => {
    const html = await render(st, [
      Response.json({ state: 'ready', assessment: { ...assessment, verification: { ...assessment.verification, state: 'incomplete' } } }),
      Response.json({ items: [], nextCursor: null }),
    ]);
    assert.match(html, /Required checks are missing, pending, skipped/u);
  });
  await t.test('untrusted', async st => {
    const html = await render(st, [
      Response.json({ state: 'ready', assessment: { ...assessment, verification: { ...assessment.verification, state: 'untrusted' } } }),
      Response.json({ items: [], nextCursor: null }),
    ]);
    assert.match(html, /did not satisfy the trust policy/u);
  });
});

test('PAR-EG-122-003 keeps the impact visible when provenance is unavailable', async t => {
  const html = await render(t, [Response.json({ state: 'ready', assessment }), new Response(null, { status: 503 })]);
  assert.match(html, /Evidence details could not be loaded/u);
  assert.match(html, /Impact assessment/u);
});
test('PAR-EG-125-006 denies access without displaying change details', async t => {
  const html = await render(t, [new Response(null, { status: 404 })]);
  assert.match(html, /This change is unavailable for your account/u);
  assert.doesNotMatch(html, /Impact assessment/u);
});
test('PAR-EG-126-007 renders a generic service error without leaking upstream details', async t => {
  const html = await render(t, [new Error('fixture internal failure')]);
  assert.match(html, /The evidence service could not be reached/u);
  assert.doesNotMatch(html, /fixture internal failure/u);
});

test('only local Compose mode permits the fixed internal HTTP API address', async t => {
  const previous = { PARALLAX_LOCAL_COMPOSE: process.env.PARALLAX_LOCAL_COMPOSE, PARALLAX_API_URL: process.env.PARALLAX_API_URL };
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  const fetchApi = t.mock.method(globalThis, 'fetch', async endpoint => {
    assert.equal(endpoint.origin, 'http://api:3001');
    return Response.json({ state: 'pending' });
  });
  const page = async () => renderToStaticMarkup(await EvidencePage({ searchParams: Promise.resolve({ org: id, repo: id, change: id }) }));
  process.env.PARALLAX_API_URL = 'http://api:3001';
  delete process.env.PARALLAX_LOCAL_COMPOSE;
  assert.match(await page(), /The evidence service could not be reached/u);
  assert.equal(fetchApi.mock.callCount(), 0);

  process.env.PARALLAX_LOCAL_COMPOSE = 'true';
  assert.match(await page(), /Analysis is pending/u);
  assert.equal(fetchApi.mock.callCount(), 1);
  process.env.PARALLAX_API_URL = 'http://api:3002';
  assert.match(await page(), /The evidence service could not be reached/u);
  assert.equal(fetchApi.mock.callCount(), 1);
});

test('an unauthenticated visit offers sign-in only when browser sign-in is enabled', async t => {
  const previous = { PARALLAX_API_URL: process.env.PARALLAX_API_URL, PARALLAX_BROWSER_SIGN_IN: process.env.PARALLAX_BROWSER_SIGN_IN };
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    delete globalThis.__parallaxTestSession;
  });
  process.env.PARALLAX_API_URL = 'https://parallax.example.invalid';
  globalThis.__parallaxTestSession = '';
  const page = async () => renderToStaticMarkup(await EvidencePage({ searchParams: Promise.resolve({ org: id, repo: id, change: id }) }));
  delete process.env.PARALLAX_BROWSER_SIGN_IN;
  const disabled = await page();
  assert.match(disabled, /Sign in to view this change/u);
  assert.doesNotMatch(disabled, /href="\/v1\/auth\/start"/u);
  process.env.PARALLAX_BROWSER_SIGN_IN = 'enabled';
  const enabled = await page();
  assert.match(enabled, /Sign in to view this change/u);
  assert.match(enabled, /<form[^>]*action="\/v1\/auth\/start"[^>]*method="get"/u);
  assert.match(enabled, /<button type="submit">Sign in<\/button>/u);
});

test('PAR-EG-X-006 fixture labels appear in change impact, mapped paths and provenance', async t => {
  const responses = [];
  for (const mode of ['synthetic_fixture', 'hosted_verified']) {
    responses.push(Response.json({ state: 'ready', assessment: { ...assessment, mode, paths: [mappedPath] } }),
      Response.json({ items: [mode === 'synthetic_fixture' ? record : {
        ...record, evidenceClass: 'compiler_symbol', reasonCode: 'compiler_symbol_resolved',
      }], nextCursor: null }));
  }
  const fixture = await render(t, responses);
  assert.match(fixture, /Impact assessment<\/h2><p role="status">Synthetic fixture/u);
  assert.match(fixture, /Mapped paths · Synthetic fixture/u);
  assert.match(fixture, /Provenance · Synthetic fixture/u);
  const hosted = renderToStaticMarkup(await EvidencePage({ searchParams: Promise.resolve({ org: id, repo: id, change: id }) }));
  assert.match(hosted, /Impact assessment/u);
  assert.match(hosted, /Mapped paths<\/h3>/u);
  assert.match(hosted, /Provenance<\/h2>/u);
  assert.doesNotMatch(hosted, /Synthetic fixture/u);
});

test('PAR-EG-127-008 keyboard traversal opens the mapped path and focuses its provenance', {
  skip: process.env.PARALLAX_TEST_BROWSER !== '1',
}, async t => {
  const markup = await render(t, [
    Response.json({ state: 'ready', assessment: { ...assessment, paths: [mappedPath] } }),
    Response.json({ items: [record], nextCursor: null }),
  ]);
  const browser = await chromium.launch({ executablePath: process.env.PARALLAX_TEST_BROWSER_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const url = 'https://parallax.example.invalid/evidence';
  const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
  await page.route(url, route => route.fulfill({ contentType: 'text/html; charset=utf-8',
    body: `<!doctype html><html lang="en"><head><title>Change evidence</title><style>${css}</style></head><body>${markup}</body></html>` }));
  await page.goto(url);
  for (let step = 0; step < 5; step++) await page.keyboard.press('Tab');
  const path = page.locator('summary').filter({ hasText: 'Path 1' });
  assert.equal(await path.evaluate(element => element === document.activeElement), true);
  assert.equal(await path.evaluate(element => getComputedStyle(element).outlineStyle), 'solid');
  await page.keyboard.press('Enter');
  assert.equal(await path.evaluate(element => element.parentElement.open), true);
  await page.keyboard.press('Tab');
  assert.equal(await page.locator('a:focus').count(), 1);
  await page.keyboard.press('Enter');
  await page.locator('p[tabindex="-1"]').waitFor();
  assert.deepEqual(await page.locator('p[tabindex="-1"]').evaluate(element => ({
    open: element.closest('details').open,
    focused: element === document.activeElement,
    target: decodeURIComponent(location.hash.slice(1)),
  })), { open: true, focused: true, target: record.id });
});

test('PAR-EG-128-009 evidence text and links meet normal-text contrast in both theme palettes', () => {
  const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
  const themes = [...css.matchAll(/(?:^|\n):root(?:\[data-theme="light"\])?\s*\{([^}]+)\}/gu)].map(match => match[1]);
  const luma = hex => {
    const rgb = hex.match(/../gu).map(channel => parseInt(channel, 16) / 255)
      .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  assert.equal(themes.length, 2);
  for (const theme of themes) {
    const token = name => luma(theme.match(new RegExp(`--${name}:\\s*#([a-fA-F0-9]{6});`, 'u'))[1]);
    for (const foreground of ['text', 'accent']) {
      for (const background of ['bg', 'surface']) {
        const [lighter, darker] = [token(foreground), token(background)].sort((a, b) => b - a);
        assert.ok((lighter + 0.05) / (darker + 0.05) >= 4.5, `${foreground} on ${background}`);
      }
    }
  }
});
