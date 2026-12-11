import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { test } from 'node:test';
import { createApi } from '../src/app.ts';
import type { SignIn } from '../src/sign-in.ts';

test('browser login binds state to its secure cookie and exchanges an authorized code with PKCE context', async t => {
  const issued: string[] = [];
  const codes = new Set<string>();
  const provider: SignIn = { stateKey: randomBytes(32),
    authorize(login) {
      const url = new URL('https://identity.example.invalid/authorize');
      url.searchParams.set('state', login.state);
      url.searchParams.set('nonce', login.nonce);
      url.searchParams.set('code_challenge', createHash('sha256').update(login.verifier).digest('base64url'));
      return url;
    },
    async exchange(code, login) {
      if (codes.has(code)) throw new Error('reused');
      codes.add(code);
      assert.match(login.verifier, /^[A-Za-z0-9_-]{43}$/u);
      return { issuer: 'https://identity.example.invalid', subject: 'provisioned-user' };
    },
    async issue(issuer, subject, value) {
      assert.equal(issuer, 'https://identity.example.invalid');
      assert.equal(subject, 'provisioned-user');
      issued.push(value);
      return true;
    },
  };
  const app = createApi({ ready: async () => true, signIn: provider,
    verifyCi: async () => { throw new Error(); }, intake: { persist: async () => { throw new Error(); } } });
  t.after(() => app.close());
  const start = await app.inject('/v1/auth/start');
  assert.equal(start.statusCode, 302);
  const authorize = new URL(start.headers.location!);
  const state = authorize.searchParams.get('state');
  assert.ok(authorize.searchParams.get('code_challenge'));
  assert.match(String(start.headers['set-cookie']), /Secure; HttpOnly; SameSite=Lax/u);
  const cookie = String(start.headers['set-cookie']).split(';')[0];
  const wrong = await app.inject({ url: `/v1/auth/callback?code=first&state=${'X'.repeat(43)}`, headers: { cookie } });
  assert.equal(wrong.statusCode, 401);
  assert.equal(issued.length, 0);
  const ok = await app.inject({ url: `/v1/auth/callback?code=first&state=${state}`, headers: { cookie } });
  assert.equal(ok.statusCode, 303);
  assert.equal(ok.headers.location, '/evidence');
  const session = (ok.headers['set-cookie'] as string[])[1].match(/^__Host-parallax-session=([^;]+)/u)?.[1];
  assert.ok(session);
  assert.deepEqual(issued, [createHash('sha256').update(session).digest('hex')]);
  assert.equal((await app.inject({ url: `/v1/auth/callback?code=first&state=${state}`, headers: { cookie } })).statusCode, 401);
});
