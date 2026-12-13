import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey, type JWTPayload } from 'jose';
import { gitObjectIdPattern } from '@parallax/evidence-contracts';

const issuer = 'https://token.actions.githubusercontent.com';
const host = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks`), {
  timeoutDuration: 3000, cooldownDuration: 30000, cacheMaxAge: 300000,
});

export type CiIdentity = {
  repositoryId: string;
  ownerId: string;
  repository: string;
  workflowRef: string;
  workflowSha: string;
  jobWorkflowRef: string | null;
  ref: string;
  commitSha: string;
  subject: string;
  audience: string;
  runId: string;
  runAttempt: number;
};

export class CiIdentityUnavailable extends Error {
  constructor() {
    super('CI_IDENTITY_PROVIDER_UNAVAILABLE');
    this.name = 'CiIdentityUnavailable';
  }
}

function isJwksUnavailable(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const candidate = error as Error & { code?: unknown };
  const code = typeof candidate.code === 'string' ? candidate.code : '';
  return ['JWKSTimeout', 'FetchFailed'].includes(candidate.name) ||
    /^(?:ECONNRESET|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|EHOSTUNREACH|UND_ERR_CONNECT_TIMEOUT|UND_ERR_SOCKET)$/u.test(code) ||
    candidate.name === 'TypeError' && /fetch failed|network error|failed to fetch/iu.test(candidate.message) ||
    /(?:JWKS|JSON Web Key Set).*(?:HTTP response|timeout|network|fetch)/iu.test(candidate.message);
}

const numericId = /^[1-9][0-9]{0,19}$/u;
const repositoryName = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/u;
const gitRef = /^refs\/(?:heads|tags)\/[A-Za-z0-9._/-]+$/u;
function claim(payload: JWTPayload, name: string, max: number, pattern?: RegExp): string {
  const value = payload[name];
  if (typeof value !== 'string' || !value.length || value.length > max ||
    /[\x00-\x1f\x7f]/u.test(value) || (pattern && !pattern.test(value))) throw new Error('CI_IDENTITY_INVALID');
  return value;
}

export function createCiVerifier(audience: string, keys: JWTVerifyGetKey = host, date?: Date) {
  if (!audience || audience.length > 256) throw new Error('OIDC audience configuration missing');
  return async (token: string): Promise<CiIdentity> => {
    if (token.length > 8192 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/u.test(token)) {
      throw new Error('CI_IDENTITY_INVALID');
    }
    const guardedKeys: JWTVerifyGetKey = async (header, jwt) => {
      try {
        return await keys(header, jwt);
      } catch (error) {
        if (isJwksUnavailable(error)) throw new CiIdentityUnavailable();
        throw error;
      }
    };
    const { payload, protectedHeader } = await jwtVerify(token, guardedKeys, {
      issuer, audience, algorithms: ['RS256'], clockTolerance: 15, maxTokenAge: '5m',
      requiredClaims: ['iss', 'aud', 'sub', 'iat', 'nbf', 'exp'], currentDate: date,
    });
    if (payload.aud !== audience || !protectedHeader.kid || protectedHeader.kid.length > 128) {
      throw new Error('CI_IDENTITY_INVALID');
    }
    const attempt = Number(claim(payload, 'run_attempt', 10, numericId));
    if (attempt > 2147483647) throw new Error('CI_IDENTITY_INVALID');
    return {
      repositoryId: claim(payload, 'repository_id', 20, numericId),
      ownerId: claim(payload, 'repository_owner_id', 20, numericId),
      repository: claim(payload, 'repository', 256, repositoryName),
      workflowRef: claim(payload, 'workflow_ref', 512),
      workflowSha: claim(payload, 'workflow_sha', 64, gitObjectIdPattern),
      jobWorkflowRef: payload.job_workflow_ref === undefined ? null : claim(payload, 'job_workflow_ref', 512),
      ref: claim(payload, 'ref', 256, gitRef),
      commitSha: claim(payload, 'sha', 64, gitObjectIdPattern),
      subject: claim(payload, 'sub', 512),
      audience,
      runId: claim(payload, 'run_id', 20, numericId),
      runAttempt: attempt,
    };
  };
}
