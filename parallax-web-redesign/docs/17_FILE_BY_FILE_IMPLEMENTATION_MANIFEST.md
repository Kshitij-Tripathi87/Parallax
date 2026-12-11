# 17 — File-by-File Implementation Manifest

**Authoritative exact inventory:** `docs/32_EXACT_FILE_AND_SYMBOL_MANIFEST.md`. This document explains module families and responsibilities; the exact manifest enumerates every planned file. Requirements map to files/tests in `docs/33_REQUIREMENT_TO_FILE_TRACEABILITY.md`.

This is the authoritative target repository map. Every file below has a planned responsibility and contract. Files marked **defer** must not be created merely to make the tree look complete. The initial implementation should create only Stage 0/1 files, then add files when their gate is reached.

## A. Root and engineering governance

| File | Responsibility / contents | Exports or contract | Required tests / notes |
|---|---|---|---|
| `package.json` | npm workspace root, scripts, engines, packageManager | `build`, `lint`, `typecheck`, `test`, `test:e2e`, `format:check` | Scripts run on clean clone |
| `package-lock.json` | Exact dependency graph | lockfile | `npm ci` succeeds; committed |
| `.nvmrc` | Node runtime baseline | `26` major line or approved exact | CI checks runtime |
| `.npmrc` | npm workspace/auth-safe defaults | no embedded tokens | secret scan |
| `.gitignore` | build, env, local report and tool outputs | ignore rules | `.parallax/`, `.env*`, `node_modules/`, artifacts |
| `.editorconfig` | consistent whitespace/encoding | editor settings | formatting check |
| `tsconfig.base.json` | strict compiler baseline | shared options | all packages typecheck |
| `eslint.config.mjs` | lint and security-aware rules | flat ESLint config | lint clean |
| `prettier.config.mjs` | formatter contract | formatting rules | format check |
| `vitest.workspace.ts` | unit/integration test project discovery | workspace config | all test projects discovered |
| `playwright.config.ts` | browser E2E environments | browser projects/base URL | smoke path passes |
| `SECURITY.md` | vulnerability reporting and response | private contact/process | reviewed before public repo |
| `CONTRIBUTING.md` | branch/PR/testing contribution flow | contributor checklist | instructions tested |
| `CODEOWNERS` | ownership for security/DB/release paths | GitHub reviewers | branch protection validates |
| `.github/workflows/ci.yml` | lint/type/test/build | CI jobs | clean PR passes |
| `.github/workflows/security.yml` | dependency/secret/SBOM scan | security workflow | workflow permissions minimal |
| `.github/workflows/release.yml` | package/container release | tagged release | staging release test |
| `.github/dependabot.yml` | dependency update policy | ecosystems/schedule | PR update tests |

## B. Apps

### `apps/web` — Parallax Console

| File | Responsibility / contents | Public contract | Required tests |
|---|---|---|---|
| `apps/web/package.json` | Next.js app scripts/dependencies | dev/build/start/lint | clean install/build |
| `apps/web/next.config.ts` | framework security/build configuration | config export | production build and header tests |
| `apps/web/tsconfig.json` | app compiler settings | TS config | typecheck |
| `apps/web/src/app/layout.tsx` | root HTML, fonts, global shell metadata | `RootLayout` | render/accessibility smoke |
| `apps/web/src/app/globals.css` | CSS tokens, resets, base typography | global CSS variables | visual regression |
| `apps/web/src/app/(auth)/login/page.tsx` | login screen | route | login success/error tests |
| `apps/web/src/app/(app)/layout.tsx` | authenticated application shell | `AuthenticatedLayout` | unauthenticated redirect |
| `apps/web/src/app/(app)/org/[orgSlug]/layout.tsx` | organization context/authorization | `OrganizationLayout` | cross-org access denial |
| `.../overview/page.tsx` | operational overview | overview route | empty/loading/error/live data |
| `.../changes/page.tsx` | filterable change inbox | changes route | URL filters and pagination |
| `.../changes/[changeId]/page.tsx` | structural diff + graph + impact | change detail | provenance and unresolved state |
| `.../integrations/page.tsx` | integrations/source inventory | list route | source statuses |
| `.../integrations/[integrationId]/page.tsx` | integration detail | detail route | access and state tests |
| `.../migrations/page.tsx` | migration queue | list route | status filters |
| `.../migrations/[migrationId]/page.tsx` | proposal/patch/PR view | detail route | approval and stale base tests |
| `.../verification/page.tsx` | verification history | route | exact SHA status tests |
| `.../settings/general/page.tsx` | org settings | route | owner/admin policy tests |
| `.../settings/github/page.tsx` | GitHub App connection | route | install callback UX |
| `.../settings/members/page.tsx` | member and role management | route | authorization matrix |
| `.../settings/policies/page.tsx` | migration/verification policy | route | policy validation |
| `apps/web/src/components/app-shell.tsx` | nav/sidebar/topbar | `AppShell` | responsive and keyboard tests |
| `apps/web/src/components/status-badge.tsx` | semantic state labels | `StatusBadge` | color-independent labels |
| `apps/web/src/components/confidence-badge.tsx` | impact confidence | `ConfidenceBadge` | all four confidence states |
| `apps/web/src/components/contract-diff-viewer.tsx` | before/after JSON/schema changes | `ContractDiffViewer` | nested pointer render |
| `apps/web/src/components/evidence-graph.tsx` | interactive evidence path | `EvidenceGraph` | keyboard alternative/provenance |
| `apps/web/src/components/source-reference.tsx` | file/line/commit details | `SourceReference` | path redaction and links |
| `apps/web/src/components/test-coverage-panel.tsx` | related tests and missing coverage | `TestCoveragePanel` | no-test state |
| `apps/web/src/components/migration-diff.tsx` | patch review | `MigrationDiff` | file allowlist display |
| `apps/web/src/components/verification-timeline.tsx` | CI/run states | `VerificationTimeline` | stale/incomplete state |
| `apps/web/src/components/data-state.tsx` | loading/empty/error/partial states | `DataState` | state matrix |
| `apps/web/src/lib/api-client.ts` | typed API requests/error mapping | `apiClient` | auth expiry/error tests |
| `apps/web/src/lib/auth.ts` | session and identity integration | auth helpers | session security tests |
| `apps/web/src/lib/organization-context.ts` | active org and authorized context | `getOrganizationContext` | tenant scope tests |
| `apps/web/src/lib/route-guards.ts` | server-side role checks | guard helpers | viewer/member/admin matrix |
| `apps/web/src/styles/tokens.css` | theme variables | CSS tokens | contrast checks |

### `apps/api` — Fastify control-plane API

| File | Responsibility / contents | Public contract | Required tests |
|---|---|---|---|
| `apps/api/package.json` | Fastify service dependencies/scripts | dev/build/start | clean build |
| `apps/api/src/server.ts` | compose plugins/routes/lifecycle | `buildServer`, `startServer` | startup/shutdown integration |
| `apps/api/src/config/env.ts` | parse env using schema | `AppConfig` | missing/invalid env |
| `apps/api/src/plugins/auth.ts` | session/OIDC verification | auth decorator | invalid/expired session |
| `apps/api/src/plugins/tenant.ts` | tenant context and membership | `tenantContext` | cross-tenant denial |
| `apps/api/src/plugins/rate-limit.ts` | per-route/tenant throttling | plugin | burst/rate tests |
| `apps/api/src/routes/health.ts` | liveness/readiness | `/health/*` | dependency failure gives 503 |
| `apps/api/src/routes/v1/index.ts` | register versioned routes | route plugin | route inventory |
| `apps/api/src/routes/v1/organizations.ts` | org endpoints | REST operations | role tests |
| `apps/api/src/routes/v1/repositories.ts` | connected repos | REST operations | installation scope tests |
| `apps/api/src/routes/v1/integrations.ts` | integration registry | REST operations | org isolation |
| `apps/api/src/routes/v1/contracts.ts` | sources/versions/sync | REST operations | invalid source/duplicate sync |
| `apps/api/src/routes/v1/changes.ts` | changes and impact detail | REST operations | pagination/filters |
| `apps/api/src/routes/v1/analysis.ts` | run/report ingestion with GitHub OIDC trust | REST operations | report schema/commit/repo/workflow binding |
| `apps/api/src/routes/v1/migrations.ts` | proposal/PR approval | REST operations | state transition/policy |
| `apps/api/src/routes/v1/verification.ts` | checks and verification history | REST operations | stale SHA |
| `apps/api/src/routes/webhooks/github.ts` | raw body signature validation | webhook route | HMAC/replay tests |
| `apps/api/src/middleware/error-handler.ts` | normalized API errors | error envelope | no stack/secret leaks |

### `apps/worker` — async processing

| File | Responsibility / contents | Public contract | Required tests |
|---|---|---|---|
| `apps/worker/package.json` | worker scripts/dependencies | build/start | startup smoke |
| `apps/worker/src/main.ts` | queue startup, workers, graceful shutdown | `startWorker` | shutdown drain |
| `apps/worker/src/jobs/contract-sync.job.ts` | sync configured source | handler | timeout/invalid source |
| `apps/worker/src/jobs/report-ingest.job.ts` | validate/persist report receipt and evidence | handler | duplicate report, OIDC provenance mismatch |
| `apps/worker/src/jobs/notification.job.ts` | notifications after P1 | handler | idempotent delivery |
| `apps/worker/src/outbox/dispatcher.ts` | publish durable outbox records | dispatcher | duplicate publishing |
| `apps/worker/src/queue/registry.ts` | job names/retry policies | queue registry | policy snapshot |

## C. Packages

| File / path | Responsibility / public symbols | Required tests / notes |
|---|---|---|
| `packages/domain/src/ids.ts` | branded IDs and parsers | invalid ID tests |
| `packages/domain/src/states.ts` | canonical enums | serialization tests |
| `packages/domain/src/state-machines/contract-source.ts` | valid source transitions | transition matrix |
| `packages/domain/src/state-machines/analysis.ts` | analysis state machine | invalid transitions rejected |
| `packages/domain/src/state-machines/migration.ts` | proposal/PR transitions | no direct merge transition |
| `packages/domain/src/state-machines/verification.ts` | verification transitions | stale SHA transitions |
| `packages/contracts/src/config.ts` | config TypeBox schema | JSON schema parity |
| `packages/contracts/src/report.ts` | report envelope/schema | backward compatibility fixtures |
| `packages/contracts/src/events.ts` | event envelope schema | invalid payload tests |
| `packages/contracts/src/api.ts` | API DTO schemas | OpenAPI parity |
| `packages/db/src/client.ts` | PostgreSQL pool/Drizzle | connection/retry tests |
| `packages/db/src/schema/*.ts` | Drizzle table declarations including trusted workflows and report receipts | schema migration parity |
| `packages/db/src/rls.ts` | transaction-local tenant context | leakage tests |
| `packages/db/src/repositories/*.ts` | SQL persistence by domain | tenant-scoped query tests |
| `packages/db/migrations/0001_core.sql` | initial DDL | apply/rollback-on-fresh-DB |
| `packages/db/migrations/0002_composite_tenant_fks.sql` | enforce same-organization parent references | cross-tenant FK tests |
| `packages/db/migrations/0003_tenant_rls.sql` | enable RLS and scoped policies | missing-context and pool-reuse tests |
| `packages/openapi/src/parse.ts` | bounded JSON/YAML parser | invalid/large/depth tests |
| `packages/openapi/src/validate.ts` | dialect/schema validation | supported matrix tests |
| `packages/openapi/src/resolve-local-refs.ts` | safe local refs | cycle/path traversal tests |
| `packages/openapi/src/canonicalize.ts` | deterministic semantic normalization | golden hash tests |
| `packages/change-engine/src/rules/*.ts` | one module per rule class | positive/negative fixtures |
| `packages/change-engine/src/identity.ts` | stable change identity | property-order invariance |
| `packages/change-engine/src/compare.ts` | run rule engine | rule ordering and dedupe |
| `packages/sdk-core/src/adapter.ts` | `SdkAdapter` interface | contract tests |
| `packages/sdk-core/src/registry.ts` | register/select adapter by package/version | ambiguity/no adapter tests |
| `packages/sdk-adapters/README.md` | adapter authoring standard | docs review |
| `packages/sdk-adapters/<selected>/manifest.ts` | package/version/operation mappings | version coverage |
| `packages/sdk-adapters/<selected>/map-operation.ts` | map API operation to SDK method | known method tests |
| `packages/sdk-adapters/<selected>/map-types.ts` | map SDK response type to contract schema | version tests |
| `packages/sdk-adapters/<selected>/fixtures/*` | positive/negative customer-safe fixtures | golden graph tests |
| `packages/typescript-analyzer/src/compiler/bridge.ts` | stable compiler facade | compiler version tests |
| `packages/typescript-analyzer/src/project/load-project.ts` | tsconfig/program discovery | paths/project refs |
| `packages/typescript-analyzer/src/indexer/imports.ts` | package/import graph | alias tests |
| `packages/typescript-analyzer/src/indexer/calls.ts` | call expression indexing | wrapper/dynamic tests |
| `packages/typescript-analyzer/src/indexer/types.ts` | TypeChecker type provenance | unresolved generic tests |
| `packages/typescript-analyzer/src/indexer/properties.ts` | typed property accesses | unrelated-field negatives |
| `packages/typescript-analyzer/src/indexer/tests.ts` | test declaration/reference discovery | framework adapters |
| `packages/typescript-analyzer/src/files/safe-walk.ts` | repo-confined file enumeration | symlink traversal tests |
| `packages/evidence-graph/src/nodes.ts` | graph node constructors/IDs | deterministic IDs |
| `packages/evidence-graph/src/edges.ts` | provenance-backed edges | required evidence validation |
| `packages/evidence-graph/src/build.ts` | assemble graph fragment | graph golden tests |
| `packages/evidence-graph/src/query.ts` | graph traversal | bounded traversal tests |
| `packages/impact-engine/src/assess.ts` | change-to-graph correlation | adjudicated findings |
| `packages/impact-engine/src/confidence.ts` | evidence-based confidence policy | no LLM upgrade tests |
| `packages/impact-engine/src/coverage.ts` | affected test evidence | unknown coverage state |
| `packages/migration-engine/src/provider.ts` | model-provider interface | provider contract tests |
| `packages/migration-engine/src/context.ts` | bounded context assembly | secret/minimization tests |
| `packages/migration-engine/src/schema.ts` | strict proposal output | malformed model output |
| `packages/migration-engine/src/validate-patch.ts` | scope/path/preimage validator | traversal/secret/generated tests |
| `packages/github/src/app-auth.ts` | JWT/app auth and installation tokens | expiry/scope tests |
| `packages/github/src/client.ts` | typed Octokit wrapper | rate limit/retry tests |
| `packages/github/src/webhook-signature.ts` | HMAC verification | timing-safe negative tests |
| `packages/github/src/events.ts` | normalize GitHub payloads | fixture compatibility |
| `packages/verification/src/normalize-check.ts` | check suite/run normalization | status mapping |
| `packages/verification/src/evaluate.ts` | required checks + exact SHA | missing/stale checks |
| `packages/security/src/ssrf.ts` | URL/IP/redirect guard | private IP/DNS rebind tests |
| `packages/security/src/redact.ts` | secrets/path/payload redaction | known-secret fixtures |
| `packages/security/src/idempotency.ts` | stable idempotency keys | duplicate race tests |
| `packages/observability/src/logger.ts` | structured redacted logs | secret-redaction test |
| `packages/observability/src/tracing.ts` | trace context propagation | API-job span linkage |

## D. CLI files

| File | Responsibility / symbols | Required tests |
|---|---|---|
| `packages/cli/bin/parallax.js` | executable entry and error boundary | invocation smoke |
| `packages/cli/src/main.ts` | command composition | help/version snapshot |
| `packages/cli/src/commands/init.ts` | config/bootstrap | idempotency/force |
| `packages/cli/src/commands/doctor.ts` | environment diagnostics | missing tools/config |
| `packages/cli/src/commands/contract/validate.ts` | validate command | invalid/unsupported docs |
| `packages/cli/src/commands/contract/diff.ts` | diff command | golden output |
| `packages/cli/src/commands/scan.ts` | local scan command | path safety |
| `packages/cli/src/commands/analyze.ts` | integrated analysis | graph output |
| `packages/cli/src/commands/check.ts` | CI exit policy | exit code matrix |
| `packages/cli/src/commands/report.ts` | JSON/MD/SARIF outputs | schema/SARIF validity |
| `packages/cli/src/config/load.ts` | safe config loading | schema errors |
| `packages/cli/src/output/format.ts` | stable serializers | golden formatting |
| `packages/cli/src/runtime/diagnostics.ts` | errors/help/remediation | no secret leak |

## E. Infrastructure, tests and docs

| File / path | Responsibility | Acceptance |
|---|---|---|
| `infra/compose.yaml` | local Postgres/object-store emulator | one-command local stack |
| `infra/docker/api.Dockerfile` | API image | non-root, health check |
| `infra/docker/web.Dockerfile` | web image | immutable build |
| `infra/docker/worker.Dockerfile` | worker image | graceful shutdown |
| `infra/terraform/modules/*` | managed infra after cloud choice | plan/review/security scan |
| `tests/fixtures/contracts/*` | OpenAPI fixture corpus | rule coverage |
| `tests/fixtures/repositories/*` | minimal SDK fixture repos | license-safe, secret-free |
| `tests/golden/*` | expected JSON graph/report output | stable diff tests |
| `tests/security/*` | SSRF, tenant, webhook, patch attacks | all threat cases |
| `tests/e2e/*` | customer workflow | full workflow on staging |
| `docs/adr/ADR-001-monorepo.md` | monorepo rationale | approved |
| `docs/adr/ADR-002-local-first-cli.md` | local/privacy boundary | approved |
| `docs/adr/ADR-003-evidence-graph.md` | evidence-first architecture | approved |
| `docs/adr/ADR-004-typescript-api-bridge.md` | TS6 API/TS7 native split | reviewed at TS7.1 stable |
| `docs/adr/ADR-005-customer-controlled-execution.md` | no shared-host code execution | security review |
| `docs/adr/ADR-006-postgres-queue.md` | pg-boss before Redis/Kafka | throughput re-evaluate |
| `docs/runbooks/*` | incidents/restore/key rotation | exercised before prod |

## 2. File creation order

Create files only when their dependency gates are met. First commit contains root, domain, contracts, openapi, change-engine, SDK core, analyzer bridge, graph, CLI and test fixtures. Backend/web/infra files follow only after alpha gate passes. This prevents a broad empty scaffold from being mistaken for implemented capability.
