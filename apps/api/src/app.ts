import { randomUUID } from 'node:crypto';
import Fastify from 'fastify';
import { CiIdentityUnavailable, type CiIdentity } from './oidc.ts';
import { IntakeError, validateSubmission, type IntakeStore } from './intake.ts';
import type { GraphRead } from './reads.ts';
import { registerSignIn, type SignIn } from './sign-in.ts';
import type { postgresExplanationJobs } from './explanation-jobs.ts';
import { evidenceStreamFrame, type EvidenceRevision } from './evidence-stream.ts';

export type AppOptions = {
  verifyCi: (token: string) => Promise<CiIdentity>;
  intake: IntakeStore;
  ready: () => Promise<boolean>;
  readGraph?: (query: GraphRead) => Promise<unknown>;
  signIn?: SignIn;
  explanationJobs?: ReturnType<typeof postgresExplanationJobs>;
  evidenceRevision?: EvidenceRevision;
  workspaceReads?: {
    organizations(cookie: string | undefined): Promise<unknown>;
    repositories(organizationId: string, cookie: string | undefined): Promise<unknown>;
    changes(organizationId: string, repositoryId: string, cookie: string | undefined): Promise<unknown>;
  };
};

export function createApi(options: AppOptions) {
  const app = Fastify({
    logger: {
      level: process.env.PARALLAX_LOG_LEVEL ?? 'info',
      redact: {
        paths: ['req.headers.authorization', 'req.headers.cookie', 'req.headers.set-cookie',
          'res.headers.set-cookie', 'req.body'],
        censor: '[REDACTED]',
      },
    },
    disableRequestLogging: true,
    genReqId: () => randomUUID(), requestIdHeader: false, bodyLimit: 512 * 1024,
    requestTimeout: 10_000, connectionTimeout: 15_000,
  });
  const identities = new WeakMap<object, CiIdentity>();
  app.addHook('onResponse', async (request, reply) => {
    request.log.info({
      event: 'api_request_completed',
      requestId: request.id,
      method: request.method,
      route: request.routeOptions.url ?? 'unmatched',
      statusCode: reply.statusCode,
    }, 'API request completed');
  });
  app.addHook('onError', async (request, _reply, error) => {
    request.log.warn({
      event: 'api_request_error',
      requestId: request.id,
      route: request.routeOptions.url ?? 'unmatched',
      errorName: error.name,
      errorCode: error instanceof IntakeError ? error.message : 'UNEXPECTED_ERROR',
    }, 'API request failed');
  });
  app.setErrorHandler((error, req, reply) => {
    const known = error instanceof IntakeError;
    const reported = error && typeof error === 'object' && 'statusCode' in error ? error.statusCode : undefined;
    const status = known ? error.status : reported === 400 || reported === 413 || reported === 415 ? reported : 500;
    const code = known ? error.message : status < 500 ? 'VALIDATION_FAILED' : 'INTERNAL_ERROR';
    reply.code(status).send({ error: { code, message: status < 500 ? 'Request rejected' : 'Request could not be completed',
      correlationId: req.id } });
  });
  app.get('/v1/health/live', async () => ({ status: 'ok' }));
  if (options.signIn) registerSignIn(app, options.signIn);
  app.get('/v1/health/ready', async (_request, reply) => {
    const ready = await options.ready().catch(() => false);
    return reply.code(ready ? 200 : 503).send({ status: ready ? 'ok' : 'not_ready' });
  });
  app.post<{ Params: { orgId: string } }>('/v1/organizations/:orgId/analysis-reports', {
    onRequest: async (req, reply) => {
      const header = req.headers.authorization;
      const token = typeof header === 'string' && /^Bearer [A-Za-z0-9._-]{1,8192}$/u.test(header) ? header.slice(7) : null;
      if (!token) throw new IntakeError(401, 'CI_IDENTITY_INVALID');
      try {
        identities.set(req, await options.verifyCi(token));
      } catch (error) {
        if (error instanceof CiIdentityUnavailable) {
          reply.header('Retry-After', '5');
          throw new IntakeError(503, 'CI_IDENTITY_PROVIDER_UNAVAILABLE');
        }
        throw new IntakeError(401, 'CI_IDENTITY_INVALID');
      }
    },
  }, async (req, reply) => {
    const identity = identities.get(req);
    if (!identity) throw new IntakeError(401, 'CI_IDENTITY_INVALID');
    const header = req.headers['idempotency-key'];
    const idempotencyKey = typeof header === 'string' ? header : '';
    const body = validateSubmission(req.body, identity, req.params.orgId, idempotencyKey);
    const receipt = await options.intake.persist(req.params.orgId, identity, body, idempotencyKey, req.id);
    return reply.code(202).send(receipt);
  });
  const workspaceReads = options.workspaceReads;
  if (workspaceReads) {
    app.get('/v1/organizations', async (req, reply) => {
      reply.header('Cache-Control', 'private, no-store');
      return workspaceReads.organizations(req.headers.cookie);
    });
    app.get<{ Params: { orgId: string } }>('/v1/organizations/:orgId/repositories', async (req, reply) => {
      reply.header('Cache-Control', 'private, no-store');
      return workspaceReads.repositories(req.params.orgId, req.headers.cookie);
    });
    app.get<{ Params: { orgId: string; repoId: string } }>(
      '/v1/organizations/:orgId/repositories/:repoId/changes', async (req, reply) => {
        reply.header('Cache-Control', 'private, no-store');
        return workspaceReads.changes(req.params.orgId, req.params.repoId, req.headers.cookie);
      });
  }
  const base = '/v1/organizations/:orgId/repositories/:repoId';
  const revision = options.evidenceRevision;
  if (revision) {
    app.get<{ Params: { orgId: string }; Querystring: { repositoryId?: unknown } }>('/v1/organizations/:orgId/events/stream',
      async (req, reply) => {
        reply.header('Cache-Control', 'private, no-store').header('Vary', 'Cookie, Last-Event-ID');
        if (typeof req.query.repositoryId !== 'string' || Object.keys(req.query).length !== 1) {
          throw new IntakeError(422, 'VALIDATION_FAILED');
        }
        const previous = req.headers['last-event-id'];
        if (Array.isArray(previous)) throw new IntakeError(422, 'VALIDATION_FAILED');
        const frame = await evidenceStreamFrame({
          organizationId: req.params.orgId, repositoryId: req.query.repositoryId, cookie: req.headers.cookie,
        }, previous, revision);
        return reply.type('text/event-stream; charset=utf-8').send(frame);
      });
  }
  const graph = `${base}/analysis-runs/:runId/graph`;
  const change = `${base}/changes/:changeId`;
  const jobs = options.explanationJobs;
  if (jobs) {
    type ExplanationParams = { orgId: string; repoId: string; changeId: string; taskId: string };
    app.post<{ Params: ExplanationParams }>(`${change}/explanations`, async (req, reply) => {
      const { orgId, repoId, changeId } = req.params;
      const task = await jobs.request({ organizationId: orgId, repositoryId: repoId, changeId, cookie: req.headers.cookie },
        req.headers.origin, req.id);
      return reply.header('Cache-Control', 'private, no-store').code(202).send(task);
    });
    app.get<{ Params: ExplanationParams }>(`${change}/explanations/:taskId`, async (req, reply) => {
      const { orgId, repoId, changeId, taskId } = req.params;
      reply.header('Cache-Control', 'private, no-store');
      return jobs.read({ organizationId: orgId, repositoryId: repoId, changeId, cookie: req.headers.cookie }, taskId);
    });
  }
  const readGraph = options.readGraph;
  if (readGraph) {
    type RunParams = { orgId: string; repoId: string; runId: string; nodeId?: string };
    type ChangeParams = { orgId: string; repoId: string; changeId: string };
    for (const [suffix, kind] of [['', 'summary'], ['/nodes/:nodeId', 'node'], ['/edges', 'edges']] as const) {
      app.get<{ Params: RunParams; Querystring: Record<string, unknown> }>(`${graph}${suffix}`, async (req, reply) => {
        reply.header('Cache-Control', 'private, no-store');
        const { orgId, repoId, runId, nodeId } = req.params;
        return readGraph({ organizationId: orgId, repositoryId: repoId, runId, nodeId, kind, query: req.query, cookie: req.headers.cookie });
      });
    }
    for (const kind of ['impact', 'evidence'] as const) {
      app.get<{ Params: ChangeParams; Querystring: Record<string, unknown> }>(`${change}/${kind}`, async (req, reply) => {
        reply.header('Cache-Control', 'private, no-store');
        const { orgId, repoId, changeId } = req.params;
        return readGraph({ organizationId: orgId, repositoryId: repoId, changeId, kind, query: req.query, cookie: req.headers.cookie });
      });
    }
  }
  return app;
}
