import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/u.test(specifier)) return next(`${specifier}.ts`, context);
    return next(specifier, context);
  },
});
const { resolveApiBase } = await import('../lib/api-target.ts');
const { proxyApi } = await import('../lib/api-proxy.ts');
hooks.deregister();

function withEnvironment(t, values) {
  const previous = Object.fromEntries(Object.keys(values).map(key => [key, process.env[key]]));
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
}

test('the API destination policy allows HTTPS, loopback HTTP, and only the fixed Compose service', () => {
  assert.equal(resolveApiBase(undefined, false), null);
  assert.equal(resolveApiBase('not a url', false), null);
  assert.equal(resolveApiBase('https://parallax.example.invalid', false)?.origin, 'https://parallax.example.invalid');
  assert.equal(resolveApiBase('http://localhost:3001', false)?.origin, 'http://localhost:3001');
  assert.equal(resolveApiBase('http://127.0.0.1:3001', false)?.origin, 'http://127.0.0.1:3001');
  assert.equal(resolveApiBase('http://api:3001', false), null);
  assert.equal(resolveApiBase('http://api:3001', true)?.origin, 'http://api:3001');
  assert.equal(resolveApiBase('http://api:3002', true), null);
  assert.equal(resolveApiBase('http://user:pass@api:3001', true), null);
  assert.equal(resolveApiBase('ftp://api:3001', true), null);
});

test('the same-origin proxy forwards only /v1 requests to the validated API origin', async t => {
  withEnvironment(t, { PARALLAX_API_URL: 'https://parallax.example.invalid', PARALLAX_LOCAL_COMPOSE: undefined });
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url: String(url), init });
    return new Response('{"status":"ok"}', {
      status: 200,
      headers: { 'content-type': 'application/json', 'set-cookie': '__Host-parallax-session=a; Path=/; Secure' },
    });
  });
  const request = new Request('http://console.local/v1/health/ready?probe=1', {
    headers: { cookie: '__Host-parallax-session=a', 'x-not-forwarded': 'yes' },
  });
  const response = await proxyApi(request, ['health', 'ready']);
  assert.equal(response.status, 200);
  assert.equal(await response.text(), '{"status":"ok"}');
  assert.equal(response.headers.get('set-cookie'), '__Host-parallax-session=a; Path=/; Secure');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://parallax.example.invalid/v1/health/ready?probe=1');
  assert.equal(calls[0].init.headers.get('cookie'), '__Host-parallax-session=a');
  assert.equal(calls[0].init.headers.get('x-not-forwarded'), null);
});

test('the proxy rejects methods, empty paths, traversal segments, and unconfigured targets', async t => {
  withEnvironment(t, { PARALLAX_API_URL: 'https://parallax.example.invalid', PARALLAX_LOCAL_COMPOSE: undefined });
  const fetchApi = t.mock.method(globalThis, 'fetch', async () => Response.json({}));
  const reply = async (method, segments) => proxyApi(new Request('http://console.local/v1/x', { method }), segments);
  assert.equal((await reply('DELETE', ['x'])).status, 405);
  assert.equal((await reply('GET', [])).status, 404);
  assert.equal((await reply('GET', ['..', 'admin'])).status, 404);
  assert.equal((await reply('GET', ['a'])).status, 200);
  assert.equal(fetchApi.mock.callCount(), 1);
  process.env.PARALLAX_API_URL = 'http://api:3001';
  assert.equal((await reply('GET', ['a'])).status, 404);
  process.env.PARALLAX_LOCAL_COMPOSE = 'true';
  assert.equal((await reply('GET', ['a'])).status, 200);
  assert.equal(fetchApi.mock.callCount(), 2);
});

test('the proxy returns a generic 502 when the API is unreachable', async t => {
  withEnvironment(t, { PARALLAX_API_URL: 'https://parallax.example.invalid' });
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('fixture connection refused'); });
  const response = await proxyApi(new Request('http://console.local/v1/health/live'), ['health', 'live']);
  assert.equal(response.status, 502);
  assert.doesNotMatch(await response.text(), /fixture connection refused/u);
});

test('the proxy preserves OIDC redirects and every Set-Cookie header without following the redirect', async t => {
  withEnvironment(t, { PARALLAX_API_URL: 'https://parallax.example.invalid', PARALLAX_LOCAL_COMPOSE: undefined });
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url: String(url), init });
    const headers = new Headers({ location: 'https://identity.example.invalid/authorize?client_id=local-fixture' });
    headers.append('set-cookie', '__Host-parallax-state=state-a; Path=/; Secure; HttpOnly; SameSite=Lax');
    headers.append('set-cookie', '__Host-parallax-nonce=nonce-a; Path=/; Secure; HttpOnly; SameSite=Lax');
    return new Response(null, { status: 302, headers });
  });

  const response = await proxyApi(new Request('http://console.local/v1/auth/start'), ['auth', 'start']);

  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), 'https://identity.example.invalid/authorize?client_id=local-fixture');
  assert.deepEqual(response.headers.getSetCookie(), [
    '__Host-parallax-state=state-a; Path=/; Secure; HttpOnly; SameSite=Lax',
    '__Host-parallax-nonce=nonce-a; Path=/; Secure; HttpOnly; SameSite=Lax',
  ]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].init.redirect, 'manual');
  assert.equal(calls[0].url, 'https://parallax.example.invalid/v1/auth/start');
});
