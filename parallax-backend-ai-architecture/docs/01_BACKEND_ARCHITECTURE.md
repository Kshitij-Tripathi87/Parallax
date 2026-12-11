# 01 — Backend Architecture and Service Design

## 1. Architecture target

Use a **modular monolith for synchronous application logic** and a **separately deployable worker for asynchronous processing**. This is the right compromise for a small team: clear domain boundaries without microservice network overhead, distributed transactions or premature orchestration.

### Deployable processes

| Process | Responsibilities | Must not do |
|---|---|---|
| `web` | Render console, user interaction, server-side authenticated reads, client query cache | Hold GitHub private key, model API key or database superuser credentials |
| `api` | REST, SSE, auth/session validation, tenant authorization, webhook intake, request validation, application services | Run repository scripts, call LLMs in request path, do large graph scans inline |
| `worker` | Contract fetch, parsing, diff jobs, report normalization, AI requests, PR creation jobs, notifications, cleanup | Accept unauthenticated public job payloads as authority; assume one delivery only |
| `cli` | Local config, contract parsing, source scan, report creation, local patch application/validation | Send full source tree by default; execute repository lifecycle hooks |

### Reference topology

```mermaid
flowchart TB
  Browser[Parallax Console] -->|HTTPS + session| Edge[WAF / Load Balancer]
  Edge --> Web[Next.js Web]
  Edge --> API[Fastify API]
  Web -->|Authenticated REST/SSE| API
  API --> PG[(PostgreSQL 18)]
  API --> Store[(Private Object Storage)]
  API --> GitHub[GitHub API]
  API --> IdP[OIDC / Identity Provider]
  PG --> Queue[pg-boss queues]
  Queue --> Worker[Worker Process]
  Worker --> PG
  Worker --> Store
  Worker --> GitHub
  Worker --> Model[Approved AI Provider]
  GitHub -->|Signed Webhooks| API
  Runner[Customer GitHub Actions / Local CLI] -->|OIDC + sanitized report| API
  Runner -->|Customer-owned tests| Repo[Customer Repository]
```

## 2. Backend module boundaries

Business logic must live in application/domain modules, never in route handlers, React components or queue adapters.

| Module | Owns | Public operations |
|---|---|---|
| `identity` | Users, sessions, OIDC identities, memberships | `getCurrentUser`, `listOrganizations`, `createOrganization` |
| `tenancy` | Organization scope, role checks, DB tenant context | `requireMembership`, `requireRole`, `withTenantTransaction` |
| `workspace` | Workspace profile, preferences | `getOverview`, `updateWorkspace` |
| `github` | GitHub App installation, token minting, webhook normalization | `completeInstall`, `getInstallationToken`, `ingestWebhook` |
| `repositories` | Linked GitHub repositories and selected refs | `list`, `syncMetadata`, `setDefaultBranch` |
| `integrations` | Provider identity and repo mapping | `create`, `mapRepository`, `getHealth` |
| `contracts` | Contract source configuration, fetch policy, snapshots, hashes | `addSource`, `syncSource`, `listVersions` |
| `changes` | Deterministic change records and state | `list`, `getDetail`, `acknowledge`, `suppress` |
| `analysis` | Analysis runs, report ingestion, run state | `createRun`, `ingestReport`, `getRun` |
| `graph` | Graph nodes/edges/provenance query | `getChangeSubgraph`, `getSymbolLineage` |
| `impact` | Impact assessment, coverage and confidence | `evaluate`, `getImpact` |
| `migration` | Plan/patch proposal, approval, PR state | `requestProposal`, `validatePatch`, `approveDraftPr` |
| `verification` | CI run/check normalization and freshness | `ingestCheck`, `evaluateVerification`, `markStale` |
| `policies` | Versioned policies and enforcement decisions | `getPolicy`, `updatePolicy`, `evaluateAction` |
| `ai` | Model routing, prompt registry, execution metadata | `explainChange`, `planMigration`, `proposePatch` |
| `notifications` | In-app notifications and delivery preferences | `create`, `list`, `markRead` |
| `audit` | Append-only security and business event records | `record`, `list` |
| `billing` | Later phase only | Not MVP |

## 3. Fastify structure

Use Fastify plugins for resource and trust boundaries. Register infrastructure plugins first, then application services/decorators, then routes. Use route-level JSON Schema for validation and serialization. JSON Schemas are application code; never compile user-supplied schemas with Fastify/Ajv. The OpenAPI upload parser validates documents in an isolated parser path with limits, not by registering customer schema as a Fastify route schema.

### Plugin registration order

1. Runtime config and structured logger.
2. Request ID/correlation and OpenTelemetry.
3. Helmet/security headers, CORS allowlist, rate limiter, compression.
4. Cookie/session and identity plugin.
5. Database pool and tenant transaction helper.
6. Domain repositories and application services.
7. Public routes (`/health/*`, webhooks where required).
8. Authenticated `/v1` routes.
9. Error handler and not-found handler.

### Request flow

`HTTP request → parse → schema validation → authenticate → resolve organization membership → authorize resource/action → application service → tenant transaction → persist + outbox → response`.

Route handlers must not contain SQL, LLM prompts, graph traversal, GitHub API calls, file writes or state transition logic.

## 4. Synchronous versus asynchronous work

### Synchronous API work

- Read list/detail and summaries.
- Validate small configuration changes.
- Create idempotent request records.
- Return job/run/proposal IDs.
- Approve/reject an already generated proposal.
- Read verification state.

### Asynchronous worker work

- Fetch and parse remote contract sources.
- Canonicalize and diff specifications.
- Normalize CLI reports and persist graph artifacts.
- Run impact evaluation over graph records.
- Call model provider.
- Build and validate migration proposal artifacts.
- Interact with GitHub to create branch/commit/PR.
- Send notifications.
- Retention/deletion jobs.

The API returns `202 Accepted` with `jobId` or `runId` for long-running operations. The UI follows via query invalidation and SSE/polling.

## 5. Tenant authorization and data access

- Authenticate user/machine identity before resolving tenant.
- A path `orgId` is a selector, not proof of access.
- Every tenant route checks membership and resource parent organization.
- Every tenant transaction sets `app.organization_id` transaction-locally.
- Runtime DB role is not table owner, superuser or `BYPASSRLS`.
- Use `FORCE ROW LEVEL SECURITY` where applicable.
- Never carry tenant context across pooled connections outside a transaction.
- Background jobs contain tenant ID but re-check parent records before execution.
- Cross-tenant admin/support access requires a separate audited support mode, not a normal application query path.

Identity bootstrap is special: listing organizations can query only memberships for the authenticated subject; it does not run with a caller-supplied org context.

## 6. Caching

- Cache only stable read models and public metadata.
- Tenant-owned cache keys always contain `orgId` and resource version.
- Never use a cross-tenant cache for graph evidence, source snippets or AI output.
- Overview aggregates may be cached for 15–30 seconds after measurement; mutation outbox events invalidate the relevant key.
- Contract parse results may be content-addressed by raw hash + canonicalizer version; tenant object metadata remains scoped.
- AI cache key includes org scope, policy version, provider/model, prompt version, schema version, complete input digest and source commit/hash. Cache only tasks approved for caching; TTL is bounded.

## 7. API process sizing and scaling

Start with one API service and one worker deployment. Scale API replicas on CPU/requests; scale workers on queue depth and job age. Separate worker pools by queue class (contract sync, analysis report, AI, GitHub PR, notifications) through concurrency controls. Do not add Redis/Kafka unless measurements show PostgreSQL-backed queue contention or workload isolation needs.

## 8. Frontend runtime integration

The current UI can remain a Next.js app. Use a typed API client and TanStack Query (or the existing app's chosen fetch/cache layer after review). Server Components should fetch directly from an internal API client rather than calling their own Next Route Handlers; client components use the public API host with secure session semantics. Disable shared caching for tenant-specific requests. Next.js production guidance recommends deliberate server/client boundaries and intentional data cache behavior. See `docs/02_FRONTEND_BACKEND_INTEGRATION.md`.
