import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { FastifyInstance, FastifyReply } from 'fastify';
import type { Pool } from 'pg';

const stateCookie = '__Host-parallax-login';
const sessionCookie = '__Host-parallax-session';
const secure = 'Path=/; Secure; HttpOnly; SameSite=Lax';
const random = () => randomBytes(32).toString('base64url');
const hash = (value: string) => createHash('sha256').update(value);
const statePattern = /^[A-Za-z0-9_-]{43}$/u;
type Login = { state: string; nonce: string; verifier: string; expiresAt: number };

export type SignIn = {
  stateKey: Buffer;
  authorize(login: Login): URL;
  exchange(code: string, login: Login): Promise<{ issuer: string; subject: string }>;
  issue(issuer: string, subject: string, digest: string): Promise<boolean>;
};

function seal(key: Buffer, value: Login): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(stateCookie));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url');
}
function unseal(key: Buffer, value: string): Login {
  if (!/^[A-Za-z0-9_-]{32,1024}$/u.test(value)) throw new Error('BAD_LOGIN');
  const bytes = Buffer.from(value, 'base64url');
  const cipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12));
  cipher.setAAD(Buffer.from(stateCookie));
  cipher.setAuthTag(bytes.subarray(12, 28));
  const decoded: Login = JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString('utf8'));
  if (![decoded.state, decoded.nonce, decoded.verifier].every(value => typeof value === 'string' && statePattern.test(value)) ||
    !Number.isSafeInteger(decoded.expiresAt) || decoded.expiresAt <= Date.now()) throw new Error('BAD_LOGIN');
  return decoded;
}

function headers(reply: FastifyReply) {
  return reply.header('Cache-Control', 'private, no-store').header('Referrer-Policy', 'no-referrer');
}

export function registerSignIn(app: FastifyInstance, provider: SignIn): void {
  app.get('/v1/auth/start', async (_req, reply) => {
    const login = { state: random(), nonce: random(), verifier: random(), expiresAt: Date.now() + 300_000 };
    headers(reply).header('Set-Cookie', `${stateCookie}=${seal(provider.stateKey, login)}; ${secure}; Max-Age=300`);
    return reply.redirect(provider.authorize(login).href);
  });
  app.get<{ Querystring: Record<string, unknown> }>('/v1/auth/callback', async (req, reply) => {
    const clear = `${stateCookie}=; ${secure}; Max-Age=0`;
    headers(reply);
    try {
      const values = [...(req.headers.cookie ?? '').matchAll(/(?:^|;\s*)__Host-parallax-login=([A-Za-z0-9_-]{32,1024})(?=;|$)/gu)];
      const { state, code } = req.query;
      if (values.length !== 1 || typeof state !== 'string' || !statePattern.test(state) ||
        typeof code !== 'string' || !code.length || code.length > 4096 || req.query.error !== undefined) throw new Error('BAD_LOGIN');
      const login = unseal(provider.stateKey, values[0][1]);
      if (!timingSafeEqual(Buffer.from(login.state), Buffer.from(state))) throw new Error('BAD_LOGIN');
      const identity = await provider.exchange(code, login);
      const token = random();
      if (!await provider.issue(identity.issuer, identity.subject, hash(token).digest('hex'))) throw new Error('ACCOUNT_NOT_PROVISIONED');
      reply.header('Set-Cookie', [clear, `${sessionCookie}=${token}; ${secure}; Max-Age=28800`]);
      return reply.redirect('/evidence', 303);
    } catch {
      return reply.header('Set-Cookie', clear).code(401)
        .send({ error: { code: 'SIGN_IN_FAILED', message: 'Sign-in could not be completed', correlationId: req.id } });
    }
  });
}

function https(value: string): URL {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw new Error('INVALID_BROWSER_OIDC_URL');
  return url;
}

type Configuration = {
  issuer: string; authorizeUrl: string; tokenUrl: string; keysUrl: string;
  clientId: string; clientSecret: string; publicOrigin: string; stateKey: Buffer;
};
export function configuredSignIn(pool: Pool, config: Configuration): SignIn {
  const issuer = https(config.issuer);
  const authorizeUrl = https(config.authorizeUrl);
  const tokenUrl = https(config.tokenUrl);
  const keysUrl = https(config.keysUrl);
  if ([authorizeUrl, tokenUrl, keysUrl].some(url => url.origin !== issuer.origin) ||
    config.stateKey.length !== 32 || !config.clientId || !config.clientSecret) throw new Error('INVALID_BROWSER_OIDC_CONFIG');
  const callback = new URL('/v1/auth/callback', https(config.publicOrigin)).href;
  const keys = createRemoteJWKSet(keysUrl, { timeoutDuration: 3000, cooldownDuration: 30000 });
  return {
    stateKey: config.stateKey,
    authorize(login) {
      const url = new URL(authorizeUrl);
      url.search = new URLSearchParams({ response_type: 'code', client_id: config.clientId, redirect_uri: callback,
        scope: 'openid', state: login.state, nonce: login.nonce,
        code_challenge: hash(login.verifier).digest('base64url'), code_challenge_method: 'S256' }).toString();
      return url;
    },
    async exchange(code, login) {
      const response = await fetch(tokenUrl, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(4500),
        body: new URLSearchParams({ grant_type: 'authorization_code', code, client_id: config.clientId,
          client_secret: config.clientSecret, code_verifier: login.verifier, redirect_uri: callback }) });
      if (!response.ok || !response.body) throw new Error('OIDC_EXCHANGE_FAILED');
      const buffers: Uint8Array[] = [];
      let size = 0;
      for await (const bytes of response.body as unknown as AsyncIterable<Uint8Array>) {
        size += bytes.length;
        if (size > 64 * 1024) throw new Error('OIDC_RESPONSE_TOO_LARGE');
        buffers.push(bytes);
      }
      const body = JSON.parse(Buffer.concat(buffers).toString('utf8'));
      if (typeof body.id_token !== 'string' || body.id_token.length > 16384) throw new Error('OIDC_ID_TOKEN_MISSING');
      const { payload } = await jwtVerify(body.id_token, keys, { issuer: config.issuer, audience: config.clientId,
        algorithms: ['RS256'], maxTokenAge: '5m', requiredClaims: ['iss', 'aud', 'sub', 'exp', 'iat', 'nonce'] });
      if (payload.nonce !== login.nonce || payload.aud !== config.clientId ||
        (payload.azp !== undefined && payload.azp !== config.clientId) ||
        typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 512) throw new Error('BAD_ID_TOKEN');
      return { issuer: config.issuer, subject: payload.sub };
    },
    async issue(issuerId, subject, digest) {
      const result = await pool.query<{ issued: boolean }>(
        'SELECT create_console_session($1,$2,$3::char(64)) AS issued', [issuerId, subject, digest]);
      return result.rows[0]?.issued === true;
    },
  };
}
