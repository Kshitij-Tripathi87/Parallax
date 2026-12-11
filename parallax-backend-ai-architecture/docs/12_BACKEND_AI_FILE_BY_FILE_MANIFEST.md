# 12 — Backend and AI File-by-File Implementation Manifest

This manifest defines the target files, responsibility, expected public symbols/exports, side effects and mandatory tests. The code is not all present yet. Implement in dependency order; do not create empty modules merely to match this tree. Each file is complete when it implements its stated contract and has tests.

## 1. Target monorepo structure

```text
parallax-platform/
  apps/
    web/                         # existing dual-theme console; retain
    api/                         # Fastify API process
    worker/                      # pg-boss worker process
  packages/
    domain/                      # pure domain types, IDs, state machines
    contracts/                   # TypeBox/JSON Schema/OpenAPI contracts
    config/                      # env validation and typed config
    db/                          # Drizzle schema, SQL migrations, repositories
    auth/                         # identity/session/OIDC integration
    tenancy/                      # membership/role/RLS transaction context
    api-client/                  # frontend/CLI typed API client
    observability/               # logger, tracing, metrics
    security/                    # SSRF, redaction, secret detection, path rules
    github/                      # GitHub App, token, webhook, PR adapters
    openapi-engine/              # parse, validate, canonicalize and diff
    sdk-core/                    # adapter interfaces and registry
    sdk-adapter-typescript/      # TypeScript compiler bridge
    sdk-adapters/                # selected provider SDK adapters
    evidence-graph/              # node/edge/provenance model and graph queries
    impact-engine/               # deterministic impact and coverage calculation
    migration-engine/            # plans, patch validation and proposal states
    verification/                # CI report/check normalization and evaluation
    ai-core/                     # task contracts, routing, orchestration, validators
    ai-provider-openai/          # Responses API adapter
    ai-prompts/                  # immutable prompt templates and schemas
    notifications/               # in-app/email/Slack later
    testkit/                     # fixtures, DB harness and security test helpers
  contracts/
    parallax-api.v1.openapi.yaml
    ai/*.schema.json
    events/*.schema.json
  migrations/
  infra/
    compose.yaml
    aws/
    terraform/
  docs/
  evals/
  examples/
    github-actions/
```

## 2. API application files

| File | Exports / responsibility | Side effects | Required tests |
|---|---|---|---|
| `apps/api/src/main.ts` | Boot process, load validated config, start Fastify, graceful shutdown | Bind socket; close DB/queue on signal | startup failure; SIGTERM close |
| `apps/api/src/app.ts` | `buildApp(deps)` composition root | Register plugins/routes only | app injection smoke |
| `apps/api/src/plugins/request-context.ts` | request ID, correlation ID, AsyncLocalStorage trace context | none beyond request context | propagation and missing ID |
| `apps/api/src/plugins/security.ts` | security headers, CORS allowlist, rate limit | headers/limits | CORS negative tests |
| `apps/api/src/plugins/auth.ts` | verify session and attach `ActorContext` | identity provider/session read | expired/revoked/invalid session |
| `apps/api/src/plugins/db.ts` | DB pool, tenant transaction helper decorators | DB pool lifecycle | pool shutdown; no tenant leak |
| `apps/api/src/plugins/observability.ts` | OpenTelemetry Fastify hooks | spans/metrics | no secret attributes |
| `apps/api/src/plugins/error-handler.ts` | normalize known/unknown errors | safe logs | no stack/secret leak |
| `apps/api/src/routes/health.routes.ts` | `/health/live`, `/health/ready` | read dependencies for ready | DB down liveness vs readiness |
| `apps/api/src/routes/identity.routes.ts` | me/orgs/members routes | identity services | scope and role tests |
| `apps/api/src/routes/overview.routes.ts` | overview query | aggregate reads | filters, cache invalidation |
| `apps/api/src/routes/search.routes.ts` | tenant-scoped search | DB full-text/trigram query | no cross-tenant result |
| `apps/api/src/routes/github.routes.ts` | installation callback/list/revoke | GitHub app state | CSRF state, callback replay |
| `apps/api/src/routes/webhooks.routes.ts` | raw-body GitHub webhook ingress | delivery record + outbox | bad HMAC/replay/out-of-order |
| `apps/api/src/routes/repositories.routes.ts` | repository list/sync/config | queue job | selected repo authorization |
| `apps/api/src/routes/integrations.routes.ts` | integration CRUD and source attach | DB/outbox | composite tenant FKs |
| `apps/api/src/routes/contracts.routes.ts` | source/version/sync routes | enqueue contract jobs | SSRF/disabled source/idempotency |
| `apps/api/src/routes/changes.routes.ts` | change list/detail/ack/suppress | state transition/audit | pagination/filter/tenant |
| `apps/api/src/routes/analysis.routes.ts` | create/list/get runs/reports | queue/outbox | run/source/commit validation |
| `apps/api/src/routes/analysis-reports.routes.ts` | OIDC-authenticated report ingestion | report artifact + graph job | OIDC claims/digest/replay |
| `apps/api/src/routes/graph.routes.ts` | graph fragment/node/lineage | bounded graph reads | max depth/node caps |
| `apps/api/src/routes/migrations.routes.ts` | proposal/approve/reject/regenerate | AI job/GitHub job | stale approval and role |
| `apps/api/src/routes/verification.routes.ts` | run/check list/detail | read only | exact SHA and stale state |
| `apps/api/src/routes/ai.routes.ts` | explanation/Q&A/feedback requests | enqueue AI tasks | policy denied no provider call |
| `apps/api/src/routes/policies.routes.ts` | policy get/patch | new immutable policy + audit | revision conflict |
| `apps/api/src/routes/settings.routes.ts` | notification/workspace settings | DB update | allowlist, optimistic concurrency |
| `apps/api/src/routes/events.routes.ts` | org SSE stream | subscribe/close | org isolation, reconnect, disconnect |

## 3. Worker files

| File | Exports / responsibility | Side effects | Required tests |
|---|---|---|---|
| `apps/worker/src/main.ts` | load config, start pg-boss, register workers | queue connections | start/stop; partial failure |
| `apps/worker/src/registry.ts` | queue-to-handler registry | none | all queues registered |
| `apps/worker/src/handlers/contract-sync.handler.ts` | source fetch and version discovery | external HTTPS + DB + object storage | SSRF, 304, invalid source |
| `apps/worker/src/handlers/contract-parse.handler.ts` | parse/canonicalize/diff | bounded parser CPU/memory | oversized and malformed docs |
| `apps/worker/src/handlers/report-ingest.handler.ts` | validate/persist accepted report | object storage/DB | duplicate digest/atomic promotion |
| `apps/worker/src/handlers/graph-persist.handler.ts` | persist nodes/edges/evidence | DB transaction | same-run invariants |
| `apps/worker/src/handlers/impact.handler.ts` | compute affected paths/coverage | DB | deterministic replay |
| `apps/worker/src/handlers/ai-explain.handler.ts` | explanation workflow | external AI call | budget/policy/refusal |
| `apps/worker/src/handlers/ai-migration.handler.ts` | plan/patch workflow | external AI call | evidence/path/output validation |
| `apps/worker/src/handlers/github-pr.handler.ts` | create approved draft PR | GitHub write | duplicate PR/stale base/permissions |
| `apps/worker/src/handlers/notification.handler.ts` | send allowed notifications | email/provider calls | retry and dedupe |
| `apps/worker/src/handlers/retention.handler.ts` | expire artifacts and tenant data | DB/object delete | legal hold and idempotency |
| `apps/worker/src/health.ts` | worker heartbeat/readiness | DB/queue probe | stalled worker alert |

## 4. Domain, contract and data files

| File | Responsibility / main symbols | Required tests |
|---|---|---|
| `packages/domain/src/ids.ts` | opaque ID parse/create/type aliases | malformed IDs, stable serialization |
| `packages/domain/src/actor.ts` | UserActor, MachineActor, SystemActor | role/scope normalization |
| `packages/domain/src/analysis-state.ts` | analysis state enum and legal transitions | all allowed/denied transitions |
| `packages/domain/src/migration-state.ts` | migration state enum and approval binding | stale approval rejected |
| `packages/domain/src/verification-state.ts` | status evaluator inputs/output | skipped/stale/incomplete logic |
| `packages/domain/src/confidence.ts` | confirmed/probable/uncertain/unsupported | LLM cannot upgrade confidence |
| `packages/contracts/src/common.ts` | error/cursor/time schemas | schema round trip |
| `packages/contracts/src/overview.ts` | overview response schema | UI response compatibility |
| `packages/contracts/src/change.ts` | change/list/detail schemas | no raw source fields |
| `packages/contracts/src/integration.ts` | integration/source/version schemas | secret redaction |
| `packages/contracts/src/migration.ts` | proposal/patch/approval schemas | allowed paths and digest |
| `packages/contracts/src/verification.ts` | runs/checks schemas | exact SHA fields required |
| `packages/contracts/src/policy.ts` | full policy schema | reject unknown keys/defaults |
| `packages/contracts/src/events.ts` | outbox/SSE event envelope | event version and tenant required |
| `packages/config/src/env.ts` | typed env parser and redacted config | missing/invalid values fail startup |
| `packages/config/src/limits.ts` | payload, time, graph and AI limits | boundary tests |

## 5. Database files

| File | Responsibility | Required tests |
|---|---|---|
| `packages/db/src/schema/identity.ts` | users/orgs/memberships/sessions | unique/composite refs |
| `packages/db/src/schema/github.ts` | installations/repos/workflows/webhooks | repo/install tenant binding |
| `packages/db/src/schema/contracts.ts` | provider/integration/source/version/change | same source/base/candidate |
| `packages/db/src/schema/analysis.ts` | runs/reports/nodes/edges/evidence/impact/tests | same-run graph rules |
| `packages/db/src/schema/migration.ts` | proposals/patches/PR/verification | exact patch/base/tested SHA |
| `packages/db/src/schema/ai.ts` | task/usage/output/feedback/providers | metadata-only prompt logging |
| `packages/db/src/schema/operations.ts` | policy/audit/outbox/idempotency/notifications | immutable/version invariants |
| `packages/db/src/tenant-transaction.ts` | `withTenantTransaction` | pool context isolation |
| `packages/db/src/repositories/*.ts` | parameterized SQL/read/write methods | tenant predicates/RLS |
| `packages/db/migrations/*.sql` | forward-only DDL/RLS/indexes | clean/upgrade/restore tests |

## 6. Intelligence package files

| File | Responsibility / main symbols | Required tests |
|---|---|---|
| `packages/openapi-engine/src/load.ts` | bounded parse/local file validation | limits, invalid docs |
| `packages/openapi-engine/src/ref-resolver.ts` | local `$ref` resolution only | block network refs, cycles |
| `packages/openapi-engine/src/canonicalize.ts` | canonical JSON and semantic hash | stable hash tests |
| `packages/openapi-engine/src/operation-index.ts` | operation/schema pointer index | path/method coverage |
| `packages/openapi-engine/src/diff.ts` | deterministic structural diff | golden diff corpus |
| `packages/openapi-engine/src/rules/*.ts` | versioned compatibility rules | per-rule positive/negative |
| `packages/sdk-core/src/adapter.ts` | adapter interfaces/capabilities | contract tests |
| `packages/sdk-core/src/registry.ts` | adapter registration and lookup | unsupported result |
| `packages/sdk-adapter-typescript/src/compiler-bridge.ts` | isolated TypeScript API wrapper | supported version matrix |
| `packages/sdk-adapter-typescript/src/project-loader.ts` | bounded tsconfig/package load | no script execution |
| `packages/sdk-adapter-typescript/src/symbol-index.ts` | AST/type symbol index | source location correctness |
| `packages/sdk-adapters/src/<provider>/...` | selected SDK operation/type map | real SDK integration fixtures |
| `packages/evidence-graph/src/builder.ts` | nodes/edges/evidence construction | provenance on every edge |
| `packages/evidence-graph/src/ids.ts` | stable graph IDs | determinism/collision tests |
| `packages/evidence-graph/src/query.ts` | bounded subgraph/lineage query | depth and node caps |
| `packages/impact-engine/src/evaluate.ts` | deterministic impact statuses | confidence rules |
| `packages/impact-engine/src/coverage.ts` | test mapping coverage | missing vs not analyzed |

## 7. AI package files

| File | Responsibility / main symbols | Required tests |
|---|---|---|
| `packages/ai-core/src/task.ts` | task types, deadlines and budgets | task validation |
| `packages/ai-core/src/provider.ts` | provider-neutral `AiProvider` interface | fake provider contract |
| `packages/ai-core/src/router.ts` | task/model profile routing | allowlist/capability matching |
| `packages/ai-core/src/policy-gate.ts` | feature/data/provider/budget enforcement | zero egress when denied |
| `packages/ai-core/src/evidence-bundle.ts` | minimal evidence assembly | no cross-org or irrelevant source |
| `packages/ai-core/src/redaction.ts` | path/secret/content filtering | seeded secret fixtures |
| `packages/ai-core/src/output-validator.ts` | schema + evidence reference validation | hallucinated IDs rejected |
| `packages/ai-core/src/orchestrator.ts` | bounded task state workflow | max calls/timeout/cancel |
| `packages/ai-core/src/cache-key.ts` | tenant/policy/input cache digest | no cross-org collision |
| `packages/ai-core/src/usage-meter.ts` | tokens/cost reservation/reconciliation | concurrency budget tests |
| `packages/ai-provider-openai/src/client.ts` | Responses API call adapter | SDK errors/refusal/incomplete |
| `packages/ai-provider-openai/src/responses.ts` | structured output/tool item parser | strict schema + tool correlation |
| `packages/ai-provider-openai/src/errors.ts` | normalize provider errors | retryable/permanent classification |
| `packages/ai-prompts/src/registry.ts` | prompt IDs and version lookup | unknown version fail closed |
| `packages/ai-prompts/src/change-explanation.v1.ts` | prompt definition | golden eval |
| `packages/ai-prompts/src/migration-plan.v1.ts` | prompt definition | golden eval |
| `packages/ai-prompts/src/patch-proposal.v1.ts` | prompt definition | patch/path eval |
| `packages/migration-engine/src/patch-parser.ts` | parse/apply diff safely | traversal/binary/path attacks |
| `packages/migration-engine/src/patch-policy.ts` | allowed-path and file-class gate | excluded file tests |
| `packages/migration-engine/src/plan-validator.ts` | validate plan refs and scope | missing evidence rejected |
| `packages/verification/src/evaluator.ts` | required CI check and SHA evaluation | stale/missing/cancelled tests |
| `packages/verification/src/github-normalizer.ts` | normalize check suite/run events | out-of-order event handling |

## 8. Frontend integration files

| File | Responsibility |
|---|---|
| `apps/web/lib/api/client.ts` | typed API base client with session and correlation ID |
| `apps/web/lib/api/query-keys.ts` | tenant-aware TanStack Query keys |
| `apps/web/lib/api/hooks/use-overview.ts` | overview query |
| `apps/web/lib/api/hooks/use-changes.ts` | list/detail/invalidation |
| `apps/web/lib/api/hooks/use-integrations.ts` | provider/source queries and mutations |
| `apps/web/lib/api/hooks/use-migrations.ts` | proposal lifecycle and approval |
| `apps/web/lib/api/hooks/use-verification.ts` | checks and evidence queries |
| `apps/web/lib/api/hooks/use-runs.ts` | analysis run state |
| `apps/web/lib/api/hooks/use-policies.ts` | versioned policy query/mutation |
| `apps/web/lib/api/hooks/use-events.ts` | SSE + polling fallback |
| `apps/web/lib/api/errors.ts` | error envelope normalization |
| `apps/web/lib/permissions.ts` | display affordances only; not authorization |

## 9. Configuration and deployment files

| File | Responsibility |
|---|---|
| `.env.example` | names and descriptions only, no secret values |
| `infra/compose.yaml` | local PostgreSQL, object-store emulator if needed, API, worker, web |
| `infra/docker/api.Dockerfile` | non-root API image |
| `infra/docker/worker.Dockerfile` | non-root worker image |
| `infra/docker/web.Dockerfile` | Next standalone image |
| `infra/aws/terraform/*` | network, RDS, S3, KMS, secrets, ECS, ALB/WAF |
| `.github/workflows/ci.yml` | lint/typecheck/unit/contract/security tests |
| `.github/workflows/release.yml` | build, SBOM, scan, sign, deploy gates |
| `evals/promptfooconfig.yaml` | prompt/model eval runner config |
| `evals/datasets/*.jsonl` | non-sensitive golden cases |
| `runbooks/*.md` | operational incident procedures |

## 10. Definition of file completion

A file is not complete when it merely exists. It is complete when:
1. its exports are documented and type-safe;
2. it implements its stated behavior and invariants;
3. all network/DB/FS side effects are explicit and bounded;
4. error states are part of the contract;
5. unit/integration/security tests cover its failure modes;
6. logs contain correlation but no secrets/content;
7. it is included in requirement-to-file traceability.
