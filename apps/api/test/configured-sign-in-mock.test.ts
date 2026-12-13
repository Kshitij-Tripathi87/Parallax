import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { test } from 'node:test';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import type { Pool } from 'pg';
import { createApi } from '../src/app.ts';
import { configuredSignIn } from '../src/sign-in.ts';

if (process.env.PARALLAX_LOCAL_MOCK_REHEARSAL === '1') {
  assert.equal(process.env.PARALLAX_AI_ENABLED, 'false');
  for (const name of [
    'PARALLAX_OPENAI_API_KEY', 'OPENAI_API_KEY', 'PARALLAX_EXPLANATION_PROVIDER_KEY',
    'PARALLAX_EXPLANATION_PROVIDER_URL', 'PARALLAX_EXPLANATION_PROVIDER_TOKEN',
    'PARALLAX_BROWSER_OIDC_CLIENT_SECRET', 'PARALLAX_BROWSER_OIDC_STATE_KEY',
    'PARALLAX_DATABASE_URL', 'PARALLAX_WORKER_DATABASE_URL', 'PARALLAX_TEST_DATABASE_URL',
    'PARALLAX_DB_PASSWORD', 'GOOGLE_APPLICATION_CREDENTIALS',
    'GITHUB_TOKEN', 'GH_TOKEN', 'AWS_SESSION_TOKEN', 'PARALLAX_REHEARSAL_UNKNOWN_TOKEN',
    'NODE_OPTIONS', 'NODE_PATH', 'HTTPS_PROXY', 'HTTP_PROXY',
  ]) assert.equal(process.env[name], undefined, name + ' must not reach the rehearsal process');
}

test('mock OIDC issuer completes configuredSignIn code exchange, JWKS verification and PKCE without network access', async t => {
  const issuer = 'https://mock-identity.example.invalid';
  const authorizeUrl = issuer + '/authorize';
  const tokenUrl = issuer + '/token';
  const keysUrl = issuer + '/jwks';
  const clientId = 'parallax-local-mock';
  const clientSecret = 'fixture-only-client-secret';
  const subject = 'local-mock-user';
  const kid = 'parallax-local-mock-rsa-1';
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const { privateKey: unexpectedKey } = await generateKeyPair('RS256');
  const publicJwk = { ...(await exportJWK(publicKey)), kid, alg: 'RS256', use: 'sig' };
  const keySet = { keys: [publicJwk] };
  const stateKey = randomBytes(32);
  const issued: Array<{ issuer: string; subject: string; digest: string }> = [];
  let expectedNonce = '';
  let expectedChallenge = '';
  let expectedCode = 'mock-valid-code';
  const invalidTokens = ['issuer', 'audience', 'subject', 'nonce', 'expiry', 'signature'] as const;
  let invalidToken: typeof invalidTokens[number] | undefined;
  let tokenRequests = 0;
  let jwksRequests = 0;

  const pool = {
    async query(_sql: string, values?: unknown[]) {
      assert.ok(values);
      issued.push({ issuer: String(values[0]), subject: String(values[1]), digest: String(values[2]) });
      return { rows: [{ issued: true }] };
    },
  } as unknown as Pool;

  const config = {
    issuer, authorizeUrl, tokenUrl, keysUrl, clientId, clientSecret,
    publicOrigin: 'https://console.example.invalid', stateKey,
  };
  const fetchMock = t.mock.method(globalThis, 'fetch', async (input: string | URL | Request, init?: RequestInit) => {
    const url = input instanceof URL ? input : new URL(typeof input === 'string' ? input : input.url);
    assert.equal(url.origin, issuer, 'mock test must not call an external host');

    if (url.href === keysUrl) {
      jwksRequests++;
      return Response.json(keySet);
    }
    if (url.href === tokenUrl) {
      tokenRequests++;
      assert.equal(init?.method, 'POST');
      assert.equal(init?.redirect, 'error');
      const form = new URLSearchParams(init?.body as URLSearchParams);
      assert.equal(form.get('grant_type'), 'authorization_code');
      assert.equal(form.get('code'), expectedCode);
      assert.equal(form.get('client_id'), clientId);
      assert.equal(form.get('client_secret'), clientSecret);
      assert.equal(form.get('redirect_uri'), 'https://console.example.invalid/v1/auth/callback');
      const verifier = form.get('code_verifier');
      assert.match(verifier ?? '', /^[A-Za-z0-9_-]{43}$/u);
      assert.equal(createHash('sha256').update(verifier!).digest('base64url'), expectedChallenge);

      const now = Math.floor(Date.now() / 1000);
      const claims: Record<string, unknown> = {
        nonce: invalidToken === 'nonce' ? 'different-nonce' : expectedNonce,
        sub: invalidToken === 'subject' ? 7 : subject,
      };
      const idToken = await new SignJWT(claims)
        .setProtectedHeader({ alg: 'RS256', kid })
        .setIssuer(invalidToken === 'issuer' ? 'https://unexpected.example.invalid' : issuer)
        .setAudience(invalidToken === 'audience' ? 'different-client' : clientId)
        .setIssuedAt(now)
        .setExpirationTime(invalidToken === 'expiry' ? now - 1 : now + 120)
        .sign(invalidToken === 'signature' ? unexpectedKey : privateKey);
      return Response.json({ id_token: idToken });
    }
    assert.fail('Unexpected mock request: ' + url.href);
  });

  // Create the remote JWKS resolver only after fetch is mocked. jose captures
  // the fetch implementation when createRemoteJWKSet is constructed.
  const provider = configuredSignIn(pool, config);
  const app = createApi({
    ready: async () => true,
    signIn: provider,
    verifyCi: async () => { throw new Error('CI identity is not used by browser sign-in'); },
    intake: { persist: async () => { throw new Error('Report intake is not used by browser sign-in'); } },
  });
  t.after(() => app.close());

  async function exchange() {
    const start = await app.inject('/v1/auth/start');
    assert.equal(start.statusCode, 302);
    const authorization = new URL(start.headers.location!);
    assert.equal(authorization.origin, issuer);
    assert.equal(authorization.pathname, '/authorize');
    assert.equal(authorization.searchParams.get('client_id'), clientId);
    assert.equal(authorization.searchParams.get('redirect_uri'), 'https://console.example.invalid/v1/auth/callback');
    assert.equal(authorization.searchParams.get('code_challenge_method'), 'S256');
    expectedNonce = authorization.searchParams.get('nonce') ?? '';
    expectedChallenge = authorization.searchParams.get('code_challenge') ?? '';
    assert.match(expectedNonce, /^[A-Za-z0-9_-]{43}$/u);
    assert.match(expectedChallenge, /^[A-Za-z0-9_-]{43}$/u);
    const state = authorization.searchParams.get('state');
    assert.ok(state);
    assert.match(state, /^[A-Za-z0-9_-]{43}$/u);
    const startCookies = start.headers['set-cookie'];
    const startCookie = (Array.isArray(startCookies) ? startCookies[0] : String(startCookies)).split(';')[0];
    assert.match(String(startCookies), /Secure; HttpOnly; SameSite=Lax/u);
    const query = new URLSearchParams({ code: expectedCode, state });
    return app.inject({ url: '/v1/auth/callback?' + query, headers: { cookie: startCookie } });
  }

  const callback = await exchange();
  assert.equal(callback.statusCode, 303, callback.body);
  assert.equal(callback.headers.location, '/evidence');
  assert.equal(tokenRequests, 1);
  assert.equal(jwksRequests, 1);
  assert.equal(fetchMock.mock.callCount(), 2);
  assert.equal(issued.length, 1);
  assert.equal(issued[0].issuer, issuer);
  assert.equal(issued[0].subject, subject);
  assert.match(issued[0].digest, /^[a-f0-9]{64}$/u);

  const callbackCookies = callback.headers['set-cookie'];
  const cookies = Array.isArray(callbackCookies) ? callbackCookies : [String(callbackCookies)];
  assert.match(cookies[0], /^__Host-parallax-login=;.*Max-Age=0/u);
  assert.match(cookies[1], /^__Host-parallax-session=[A-Za-z0-9_-]{43}; Path=\/; Secure; HttpOnly; SameSite=Lax; Max-Age=28800$/u);
  const session = cookies[1].split(';', 1)[0].slice('__Host-parallax-session='.length);
  assert.equal(issued[0].digest, createHash('sha256').update(session).digest('hex'));
  assert.doesNotMatch(JSON.stringify(callback.headers), new RegExp(clientSecret, 'u'));

  for (const rejected of invalidTokens) {
    invalidToken = rejected;
    expectedCode = 'mock-invalid-' + rejected;
    const response = await exchange();
    assert.equal(response.statusCode, 401, rejected + ' must reject session issuance');
    assert.equal(response.json().error.code, 'SIGN_IN_FAILED');
    assert.doesNotMatch(String(response.headers['set-cookie']), /__Host-parallax-session/u);
  }
  assert.equal(tokenRequests, 1 + invalidTokens.length);
  assert.equal(issued.length, 1);
});
