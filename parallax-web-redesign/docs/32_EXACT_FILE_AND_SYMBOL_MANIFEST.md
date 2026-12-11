# 32 — Exact File and Symbol Manifest

**Planned file count:** 365 explicit file paths, excluding generated lockfile, vendor/build outputs, deployment secrets and fixture files created only after provider selection where noted.

This is the authoritative file-by-file build plan. Paths marked `S1-after-discovery` are deliberately unresolved until customer discovery selects the first SDK/provider. `S4` means production infrastructure/runbook work after the customer MVP gate. No placeholder files should be created ahead of their work item.

| Path | Stage | Responsibility | Contract / side effects | Required tests |
|---|---|---|---|---|
| `packages/contracts/package.json` | S1/S2 | Shared schema and API DTO package workspace manifest | package exports, internal dependencies, scripts and type entry points; no runtime side effects at import | clean workspace build and package boundary test |
| `packages/domain/package.json` | S1/S2 | Pure domain primitive/state package workspace manifest | package exports, internal dependencies, scripts and type entry points; no runtime side effects at import | clean workspace build and package boundary test |
| `packages/db/package.json` | S1/S2 | Drizzle schema and repository package workspace manifest | package exports, internal dependencies, scripts and type entry points; no runtime side effects at import | clean workspace build and package boundary test |
| `packages/openapi/package.json` | S1/S2 | OpenAPI parsing and canonicalization package workspace manifest | package exports, internal dependencies, scripts and type entry points; no runtime side effects at import | clean workspace build and package boundary test |
| `packages/change-engine/package.json` | S1/S2 | Deterministic structural diff package workspace manifest | package exports, internal dependencies, scripts and type entry points; no runtime side effects at import | clean workspace build and package boundary test |
| `packages/sdk-core/package.json` | S1/S2 | SDK adapter contract package workspace manifest | package exports, internal dependencies, scripts and type entry points; no runtime side effects at import | clean workspace build and package boundary test |
| `packages/sdk-adapters/package.json` | S1/S2 | Provider-specific SDK adapter package workspace manifest | package exports, internal dependencies, scripts and type entry points; no runtime side effects at import | clean workspace build and package boundary test |
| `packages/typescript-analyzer/package.json` | S1/S2 | TypeScript source analysis package workspace manifest | package exports, internal dependencies, scripts and type entry points; no runtime side effects at import | clean workspace build and package boundary test |
| `packages/evidence-graph/package.json` | S1/S2 | Evidence graph package workspace manifest | package exports, internal dependencies, scripts and type entry points; no runtime side effects at import | clean workspace build and package boundary test |
| `packages/impact-engine/package.json` | S1/S2 | Impact assessment package workspace manifest | package exports, internal dependencies, scripts and type entry points; no runtime side effects at import | clean workspace build and package boundary test |
| `packages/migration-engine/package.json` | S1/S2 | Bounded migration proposal package workspace manifest | package exports, internal dependencies, scripts and type entry points; no runtime side effects at import | clean workspace build and package boundary test |
| `packages/github/package.json` | S1/S2 | GitHub App/OIDC integration package workspace manifest | package exports, internal dependencies, scripts and type entry points; no runtime side effects at import | clean workspace build and package boundary test |
| `packages/verification/package.json` | S1/S2 | CI verification package workspace manifest | package exports, internal dependencies, scripts and type entry points; no runtime side effects at import | clean workspace build and package boundary test |
| `packages/security/package.json` | S1/S2 | Security primitives package workspace manifest | package exports, internal dependencies, scripts and type entry points; no runtime side effects at import | clean workspace build and package boundary test |
| `packages/observability/package.json` | S1/S2 | Logging/tracing/metrics package workspace manifest | package exports, internal dependencies, scripts and type entry points; no runtime side effects at import | clean workspace build and package boundary test |
| `packages/application/package.json` | S1/S2 | Application use-case orchestration package workspace manifest | package exports, internal dependencies, scripts and type entry points; no runtime side effects at import | clean workspace build and package boundary test |
| `package.json` | S0 | npm workspaces, scripts and engine policy | scripts: build, lint, typecheck, test, test:e2e, format:check; workspace list; engines | clean npm ci and all root scripts |
| `package-lock.json` | S0 | reproducible dependency graph | npm lockfile; exact transitive versions | npm ci from clean clone |
| `.nvmrc` | S0 | Node runtime selection | Node 26 major or pinned patch policy | CI and local runtime check |
| `.npmrc` | S0 | npm workspace and registry behavior | no embedded auth tokens; strict peer handling policy | secret scan; npm config check |
| `.gitignore` | S0 | exclude local outputs and secrets | node_modules, .env*, .parallax, coverage, build outputs | git check-ignore fixtures |
| `.editorconfig` | S0 | consistent editor behavior | UTF-8, LF, final newline, indentation | format check |
| `tsconfig.base.json` | S0 | shared strict TypeScript settings | strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes, declaration settings | all packages typecheck |
| `eslint.config.mjs` | S0 | lint/security rules | flat config; no-floating-promises and unsafe any policy | lint fixture and root lint |
| `prettier.config.mjs` | S0 | formatting policy | quote, semicolon, line width and trailing comma policy | format check |
| `vitest.workspace.ts` | S0 | test project discovery | unit/integration projects and coverage thresholds | all projects discovered |
| `playwright.config.ts` | S2 | browser E2E setup | base URL, retries, browser matrix | auth and change-detail E2E |
| `README.md` | S0 | product, setup, architecture, commands and limitations | install/config/quick-start links | follow instructions on clean machine |
| `SECURITY.md` | S2 | vulnerability reporting and disclosure | private reporting process, supported versions | security owner review |
| `CONTRIBUTING.md` | S0 | development workflow | branch, commit, lint/test/PR checklist | new contributor dry run |
| `CODEOWNERS` | S2 | required reviews for risky areas | DB/security/release owners | branch protection validation |
| `.github/dependabot.yml` | S2 | dependency update automation | npm and GitHub Actions schedules | workflow syntax and sample PR |
| `.github/workflows/ci.yml` | S0 | lint/type/test/build pipeline | least privilege; no untrusted secrets | PR workflow on test branch |
| `.github/workflows/security.yml` | S2 | secret/dependency/SBOM scanning | pinned actions; minimal permissions | workflow run; fixture detection |
| `.github/workflows/release.yml` | S3 | tagged CLI/container release | provenance, signing, npm publish gates | staging release dry run |
| `apps/web/package.json` | S2 | Next.js web application package | dev/build/start/typecheck scripts | npm workspace build |
| `apps/web/next.config.ts` | S2 | Next security and runtime config | headers, allowed image hosts if any, output policy | production build/header tests |
| `apps/web/tsconfig.json` | S2 | web TS config | extends strict root config | web typecheck |
| `apps/web/src/app/layout.tsx` | S2 | root document, metadata, fonts | RootLayout; no tenant data | render/accessibility test |
| `apps/web/src/app/globals.css` | S2 | global reset and semantic CSS tokens | imports tokens.css; no per-page palette drift | visual regression |
| `apps/web/src/app/(auth)/login/page.tsx` | S2 | login route | server action/identity redirect; generic error state | login success/failure/CSRF E2E |
| `apps/web/src/app/onboarding/page.tsx` | S2 | first org/GitHub/source setup | step state from API; resumable onboarding | new user, skipped permission, resume tests |
| `apps/web/src/app/(app)/layout.tsx` | S2 | authenticated shell | requires valid session | unauthenticated redirect |
| `apps/web/src/app/(app)/org/[orgSlug]/layout.tsx` | S2 | resolve org and membership | OrganizationLayout; tenant context server-side | cross-org route denial |
| `apps/web/src/app/(app)/org/[orgSlug]/overview/page.tsx` | S2 | operational overview | API-sourced metrics/action queue only | loading/empty/error/partial/live data |
| `apps/web/src/app/(app)/org/[orgSlug]/changes/page.tsx` | S2 | change inbox | URL-backed filters, sorting and cursor | filter/pagination/access tests |
| `apps/web/src/app/(app)/org/[orgSlug]/changes/[changeId]/page.tsx` | S2 | contract diff, graph, impact detail | change detail query; evidence provenance | pointer selection/unresolved state |
| `apps/web/src/app/(app)/org/[orgSlug]/integrations/page.tsx` | S2 | integration/source inventory | provider, contract source and repository mappings | sync status and empty state |
| `apps/web/src/app/(app)/org/[orgSlug]/integrations/[integrationId]/page.tsx` | S2 | integration details and source config | read and admin-gated edit actions | role and stale source tests |
| `apps/web/src/app/(app)/org/[orgSlug]/migrations/page.tsx` | S2 | migration queue | proposal state filters | queue status tests |
| `apps/web/src/app/(app)/org/[orgSlug]/migrations/[migrationId]/page.tsx` | S2 | proposal diff, PR and verification | base SHA, allowed paths, policy state | approval, stale base and patch tests |
| `apps/web/src/app/(app)/org/[orgSlug]/verification/page.tsx` | S2 | verification run history | exact tested SHA and required checks | incomplete/stale/failure state tests |
| `apps/web/src/app/(app)/org/[orgSlug]/settings/general/page.tsx` | S2 | organization settings | owner/admin writes | role matrix |
| `apps/web/src/app/(app)/org/[orgSlug]/settings/github/page.tsx` | S2 | GitHub App installation management | begin/cancel/revoke installation | OAuth state and revocation tests |
| `apps/web/src/app/(app)/org/[orgSlug]/settings/members/page.tsx` | S2 | member and role management | owner/admin only mutations | authorization matrix |
| `apps/web/src/app/(app)/org/[orgSlug]/settings/policies/page.tsx` | S2 | change/migration/verification policy | versioned policy update | invalid policy and audit test |
| `apps/web/src/components/app-shell.tsx` | S2 | responsive shell/sidebar/topbar | AppShell props; keyboard navigation | responsive and keyboard test |
| `apps/web/src/components/sidebar.tsx` | S2 | primary navigation | active route and role visibility | keyboard/mobile tests |
| `apps/web/src/components/org-switcher.tsx` | S2 | authorized organization switcher | list from /me memberships | no unauthorized orgs |
| `apps/web/src/components/page-header.tsx` | S2 | standard title/breadcrumb/actions | typed title/actions | snapshot/accessibility |
| `apps/web/src/components/status-badge.tsx` | S2 | status semantics | label+status mapping; text not color-only | all status variants |
| `apps/web/src/components/confidence-badge.tsx` | S2 | confidence rendering | confirmed/probable/uncertain/unsupported | all confidence states |
| `apps/web/src/components/stat-card.tsx` | S2 | API-backed overview metric | value + source route + state | no fake/static metrics |
| `apps/web/src/components/change-table.tsx` | S2 | change table | rows, filters, selection, pagination | empty/error/partial and sort tests |
| `apps/web/src/components/filter-bar.tsx` | S2 | change filters | URL serialization | round-trip query tests |
| `apps/web/src/components/contract-diff-viewer.tsx` | S2 | before/after schema comparison | JSON Pointer selection | nested arrays and long content |
| `apps/web/src/components/json-pointer.tsx` | S2 | pointer label/navigation | escaped JSON Pointer display | tilde/slash escaping |
| `apps/web/src/components/evidence-graph.tsx` | S2 | evidence graph visualization | graph nodes/edges; node/edge selection | keyboard list alternative |
| `apps/web/src/components/evidence-node-panel.tsx` | S2 | selected node details | source/contract links and attributes | redaction and unknown node types |
| `apps/web/src/components/provenance-list.tsx` | S2 | why an edge exists | rule/adapter/version/evidence | missing provenance blocked |
| `apps/web/src/components/source-reference.tsx` | S2 | repository path/line/commit | commit-pinned GitHub URL | path redaction/link validation |
| `apps/web/src/components/test-coverage-panel.tsx` | S2 | relevant tests and coverage gaps | covered/partial/not found/not analyzed | unknown never shown as uncovered |
| `apps/web/src/components/impact-summary.tsx` | S2 | separate structural/impact/confidence/coverage | server-calculated fields only | no recomputed client severity |
| `apps/web/src/components/migration-diff.tsx` | S2 | patch review | file changes, validation, allowed paths | forbidden path never rendered as approvable |
| `apps/web/src/components/patch-scope-list.tsx` | S2 | patch file allowlist | explicit paths and reasons | path traversal display tests |
| `apps/web/src/components/pull-request-card.tsx` | S2 | GitHub PR state | draft/open/closed/merged metadata | no merge action |
| `apps/web/src/components/verification-timeline.tsx` | S2 | verification history | exact SHA and state transitions | stale commit regression |
| `apps/web/src/components/check-run-table.tsx` | S2 | required CI checks | name/conclusion/status/url/SHA | missing/skipped/neutral cases |
| `apps/web/src/components/data-state.tsx` | S2 | loading/empty/error/partial/stale | discriminated state props | all states render |
| `apps/web/src/components/permission-gate.tsx` | S2 | role/action visibility | server authorization remains authoritative | hidden UI cannot bypass API |
| `apps/web/src/lib/api-client.ts` | S2 | typed API fetch/error handling | apiClient; correlation/error parsing | 401/429/5xx handling |
| `apps/web/src/lib/auth.ts` | S2 | session helper | server-only auth methods | cookie flags/expiry |
| `apps/web/src/lib/organization-context.ts` | S2 | active org resolution | authorized slug-to-id context | non-member access denied |
| `apps/web/src/lib/route-guards.ts` | S2 | server role guards | requireRole and requireMembership | viewer/member/admin tests |
| `apps/web/src/styles/tokens.css` | S2 | design token CSS variables | maps design/tokens.json | contrast and visual token test |
| `apps/api/package.json` | S2 | Fastify API package | dev/build/start/health scripts | clean build and startup |
| `apps/api/src/server.ts` | S2 | compose Fastify plugins/routes/lifecycle | buildServer/startServer/closeServer | startup/shutdown hooks |
| `apps/api/src/config/env.ts` | S2 | validated environment config | AppConfig schema; fail-fast | missing/invalid secrets rejected |
| `apps/api/src/plugins/auth.ts` | S2 | session and machine identity auth | decorate request user/machine identity | invalid/expired credentials |
| `apps/api/src/plugins/tenant.ts` | S2 | membership and tenant context | derive org from identity+membership | cross-tenant access denied |
| `apps/api/src/plugins/rate-limit.ts` | S2 | per-route/per-tenant throttling | rate-limit configuration | 429/Retry-After tests |
| `apps/api/src/middleware/error-handler.ts` | S2 | stable sanitized error envelope | AppError to API mapping | no stack/token/source leaks |
| `apps/api/src/routes/health.ts` | S2 | liveness/readiness | /health/live and /health/ready | DB/queue unavailable returns 503 |
| `apps/api/src/routes/v1/index.ts` | S2 | register versioned route modules | route plugin | route inventory contract test |
| `apps/api/src/routes/v1/identity.ts` | S2 | GET /me and org discovery | identity response DTO | membership-based listing |
| `apps/api/src/routes/v1/organizations.ts` | S2 | org create/read/member routes | owner/admin checks | atomic org+owner membership |
| `apps/api/src/routes/v1/github.ts` | S2 | installation callback/list/revocation | state nonce + installation metadata | CSRF/state/permission tests |
| `apps/api/src/routes/v1/repositories.ts` | S2 | repository list/sync | installation-scoped repos | deleted/uninstalled repo handling |
| `apps/api/src/routes/v1/integrations.ts` | S2 | integration CRUD | provider mapping registry | tenant and duplicate tests |
| `apps/api/src/routes/v1/contracts.ts` | S2 | source CRUD/sync/version listing | source types allowlist | SSRF, upload and sync idempotency |
| `apps/api/src/routes/v1/changes.ts` | S2 | change inbox/detail | cursor pagination, filters and graph fragment | not-found outside tenant |
| `apps/api/src/routes/v1/analysis.ts` | S2 | run creation/status/report ingestion | user route + GitHub OIDC machine route | SHA/repository/workflow binding |
| `apps/api/src/routes/v1/migrations.ts` | S2 | proposal and explicit PR approval | policy and role checks | no bypass of review policy |
| `apps/api/src/routes/v1/verification.ts` | S2 | CI run/check history | exact commit linkage | stale SHA evaluation |
| `apps/api/src/routes/v1/ci-identity.ts` | S2 | optional OIDC diagnostic validation | no reusable token response | claim mismatch diagnostics sanitized |
| `apps/api/src/routes/webhooks/github.ts` | S2 | GitHub raw body webhook receiver | HMAC, delivery ID and durable receipt | positive/negative HMAC and replay |
| `apps/api/src/services/identity.service.ts` | S2 | identity and org membership use cases | listMemberships/createOrganization | org discovery/atomic creation tests |
| `apps/api/src/services/github-installation.service.ts` | S2 | GitHub installation lifecycle | connect/list/revoke | revoked installation disables jobs |
| `apps/api/src/services/repository.service.ts` | S2 | repository inventory | sync/list/authorize repository | installation scope tests |
| `apps/api/src/services/integration.service.ts` | S2 | integration registry use cases | create/update/list | duplicate/tenant tests |
| `apps/api/src/services/contract-source.service.ts` | S2 | contract source lifecycle | create/sync/listVersions | failure != unchanged |
| `apps/api/src/services/change.service.ts` | S2 | change inbox/detail use cases | list/get detail | cursor and provenance tests |
| `apps/api/src/services/analysis.service.ts` | S2 | analysis/report lifecycle | create run/ingest/get report | idempotency and trust tests |
| `apps/api/src/services/migration.service.ts` | S2 | migration proposal and PR approval | request/approve | state/policy/permission tests |
| `apps/api/src/services/verification.service.ts` | S2 | verification history/evaluation | ingest/reconcile/list | exact SHA and ordering |
| `apps/api/src/services/audit.service.ts` | S2 | security-sensitive audit events | append event; no update/delete API | append-only grant tests |
| `apps/worker/package.json` | S2 | worker runtime package | start/health/test scripts | clean build |
| `apps/worker/src/main.ts` | S2 | start workers and graceful shutdown | startWorker/stopWorker | queue drain and shutdown test |
| `apps/worker/src/queue/registry.ts` | S2 | job schemas/retry/concurrency | registered job definitions | unknown job and retry policy tests |
| `apps/worker/src/jobs/contract-sync.job.ts` | S2 | fetch/parse/persist contract version and changes | idempotent job handler | fetch/parse timeout and duplicate tests |
| `apps/worker/src/jobs/report-ingest.job.ts` | S2 | validate/persist report receipt and graph | idempotent job handler | bad provenance/duplicate report |
| `apps/worker/src/jobs/notification.job.ts` | S3 | deliver notification | P1 job; idempotent | provider timeout and dedupe |
| `apps/worker/src/outbox/dispatcher.ts` | S2 | publish outbox events to pg-boss | claim/publish/ack loop | concurrent claim and crash retry |
| `packages/cli/package.json` | S1 | publishable CLI package | binary parallax; ESM; Node >=26 | pack/install/invoke tests |
| `packages/cli/bin/parallax.js` | S1 | node executable shim | import main and map fatal exit | invocation smoke |
| `packages/cli/src/main.ts` | S1 | Commander command tree and top-level error boundary | register commands/help/version | help snapshot/unknown command |
| `packages/cli/src/commands/init.ts` | S1 | initialize config and gitignore | idempotent; no network | existing config/force/symlink tests |
| `packages/cli/src/commands/doctor.ts` | S1 | runtime/project/config diagnostics | JSON/text output; no env dump | missing config/runtime/adapter |
| `packages/cli/src/commands/contract/validate.ts` | S1 | validate and hash contract | text/JSON result | invalid/unsupported schema |
| `packages/cli/src/commands/contract/diff.ts` | S1 | deterministic contract diff | base/head report | golden IDs/order |
| `packages/cli/src/commands/scan.ts` | S1 | local repository scan | read-only; adapter required | path traversal and no exec |
| `packages/cli/src/commands/analyze.ts` | S1 | end-to-end local evidence analysis | contract pair + repo + report | golden graph output |
| `packages/cli/src/commands/check.ts` | S1 | CI policy exit code | exit 0/1/2/3/4 contract | all exit status paths |
| `packages/cli/src/commands/report.ts` | S1 | convert report JSON/Markdown/SARIF | schema validated serializers | SARIF/JSON validation |
| `packages/cli/src/config/load.ts` | S1 | load and validate parallax.config.json | config schema v1 | invalid config/path and defaults |
| `packages/cli/src/output/format.ts` | S1 | stable deterministic output | JSON/Markdown/SARIF renderers | golden snapshots |
| `packages/cli/src/runtime/diagnostics.ts` | S1 | sanitized user diagnostics | stable codes/remediation | secret and absolute path redaction |
| `packages/contracts/src/config.ts` | S1 | TypeBox/JSON Schema validated CLI and service config types | TypeBox/JSON Schema validated CLI and service config types; explicit public exports defined in docs/21; pure modules must not access process/network/DB | schema parity |
| `packages/contracts/src/report.ts` | S1 | Analysis report DTO validators | Analysis report DTO validators; explicit public exports defined in docs/21; pure modules must not access process/network/DB | JSON schema round trip |
| `packages/contracts/src/events.ts` | S1 | event envelope validators | event envelope validators; explicit public exports defined in docs/21; pure modules must not access process/network/DB | version compatibility |
| `packages/contracts/src/api.ts` | S1 | API request/response DTO validators | API request/response DTO validators; explicit public exports defined in docs/21; pure modules must not access process/network/DB | OpenAPI parity |
| `packages/contracts/src/index.ts` | S1 | package public exports only | package public exports only; explicit public exports defined in docs/21; pure modules must not access process/network/DB | package boundary test |
| `packages/domain/src/ids.ts` | S1 | branded IDs and parsers | branded IDs and parsers; explicit public exports defined in docs/21; pure modules must not access process/network/DB | invalid ID/property tests |
| `packages/domain/src/states.ts` | S1 | domain state enums | domain state enums; explicit public exports defined in docs/21; pure modules must not access process/network/DB | serialization tests |
| `packages/domain/src/state-machines/contract-source.ts` | S1 | source state transition rules | source state transition rules; explicit public exports defined in docs/21; pure modules must not access process/network/DB | transition matrix |
| `packages/domain/src/state-machines/analysis.ts` | S1 | analysis state transitions | analysis state transitions; explicit public exports defined in docs/21; pure modules must not access process/network/DB | invalid transition rejection |
| `packages/domain/src/state-machines/migration.ts` | S1 | proposal/PR transitions | proposal/PR transitions; explicit public exports defined in docs/21; pure modules must not access process/network/DB | no direct merge/deploy |
| `packages/domain/src/state-machines/verification.ts` | S1 | verification transitions | verification transitions; explicit public exports defined in docs/21; pure modules must not access process/network/DB | stale SHA transitions |
| `packages/domain/src/errors.ts` | S1 | domain error code types | domain error code types; explicit public exports defined in docs/21; pure modules must not access process/network/DB | error serialization |
| `packages/domain/src/index.ts` | S1 | stable public domain exports | stable public domain exports; explicit public exports defined in docs/21; pure modules must not access process/network/DB | API surface test |
| `packages/db/drizzle.config.ts` | S2 | Drizzle migration generation and schema discovery | points to `src/schema`; uses environment URL only at invocation; never embeds credentials | drizzle generate/check and migration parity |
| `packages/db/src/client.ts` | S2 | PostgreSQL/Drizzle connection lifecycle | PostgreSQL/Drizzle connection lifecycle; explicit public exports defined in docs/21; pure modules must not access process/network/DB | pool shutdown/limits |
| `packages/db/src/rls.ts` | S2 | transaction-local user/org context | transaction-local user/org context; explicit public exports defined in docs/21; pure modules must not access process/network/DB | missing context and pool reuse |
| `packages/db/src/schema/identity.ts` | S2 | users/organizations/memberships | users/organizations/memberships; explicit public exports defined in docs/21; pure modules must not access process/network/DB | migration parity |
| `packages/db/src/schema/github.ts` | S2 | installations/repositories/trusted workflows | installations/repositories/trusted workflows; explicit public exports defined in docs/21; pure modules must not access process/network/DB | migration parity |
| `packages/db/src/schema/contracts.ts` | S2 | integrations/source/version/change | integrations/source/version/change; explicit public exports defined in docs/21; pure modules must not access process/network/DB | migration parity |
| `packages/db/src/schema/analysis.ts` | S2 | runs/reports/graph/impact/test evidence | runs/reports/graph/impact/test evidence; explicit public exports defined in docs/21; pure modules must not access process/network/DB | migration parity |
| `packages/db/src/schema/migrations.ts` | S2 | proposal/patch/pull request/verification | proposal/patch/pull request/verification; explicit public exports defined in docs/21; pure modules must not access process/network/DB | migration parity |
| `packages/db/src/schema/audit.ts` | S2 | policy/audit/idempotency/outbox/webhook tables | policy/audit/idempotency/outbox/webhook tables; explicit public exports defined in docs/21; pure modules must not access process/network/DB | migration parity |
| `packages/db/src/repositories/organizations.ts` | S2 | tenant-safe organization and membership queries | tenant-safe organization and membership queries; explicit public exports defined in docs/21; pure modules must not access process/network/DB | membership scope |
| `packages/db/src/repositories/repositories.ts` | S2 | GitHub repository persistence | GitHub repository persistence; explicit public exports defined in docs/21; pure modules must not access process/network/DB | org composite key |
| `packages/db/src/repositories/contracts.ts` | S2 | source/version/change persistence | source/version/change persistence; explicit public exports defined in docs/21; pure modules must not access process/network/DB | hash/idempotency tests |
| `packages/db/src/repositories/analysis.ts` | S2 | run/report/evidence persistence | run/report/evidence persistence; explicit public exports defined in docs/21; pure modules must not access process/network/DB | exact commit and uniqueness |
| `packages/db/src/repositories/migrations.ts` | S2 | proposal/patch/PR persistence | proposal/patch/PR persistence; explicit public exports defined in docs/21; pure modules must not access process/network/DB | immutable base SHA |
| `packages/db/src/repositories/verification.ts` | S2 | run/check persistence | run/check persistence; explicit public exports defined in docs/21; pure modules must not access process/network/DB | SHA constraints |
| `packages/db/src/repositories/audit.ts` | S2 | append-only audit write/read | append-only audit write/read; explicit public exports defined in docs/21; pure modules must not access process/network/DB | no mutation permissions |
| `packages/db/migrations/0001_core.sql` | S2 | core relational schema | core relational schema; explicit public exports defined in docs/21; pure modules must not access process/network/DB | clean DB migration |
| `packages/db/migrations/0002_composite_tenant_fks.sql` | S2 | cross-tenant relational constraints | cross-tenant relational constraints; explicit public exports defined in docs/21; pure modules must not access process/network/DB | cross-org inserts rejected |
| `packages/db/migrations/0003_tenant_rls.sql` | S2 | tenant and identity RLS | tenant and identity RLS; explicit public exports defined in docs/21; pure modules must not access process/network/DB | role and pool tests |
| `packages/openapi/src/parse.ts` | S1 | bounded JSON/YAML parse | bounded JSON/YAML parse; explicit public exports defined in docs/21; pure modules must not access process/network/DB | size/depth/invalid syntax |
| `packages/openapi/src/validate.ts` | S1 | supported dialect and feature validation | supported dialect and feature validation; explicit public exports defined in docs/21; pure modules must not access process/network/DB | version matrix |
| `packages/openapi/src/resolve-local-refs.ts` | S1 | local JSON Pointer ref resolver only | local JSON Pointer ref resolver only; explicit public exports defined in docs/21; pure modules must not access process/network/DB | cycle/escape/depth tests |
| `packages/openapi/src/canonicalize.ts` | S1 | deterministic semantic canonicalization | deterministic semantic canonicalization; explicit public exports defined in docs/21; pure modules must not access process/network/DB | golden hash invariants |
| `packages/openapi/src/diagnostics.ts` | S1 | stable diagnostics and unsupported features | stable diagnostics and unsupported features; explicit public exports defined in docs/21; pure modules must not access process/network/DB | code stability |
| `packages/openapi/src/index.ts` | S1 | public exports | public exports; explicit public exports defined in docs/21; pure modules must not access process/network/DB | API surface |
| `packages/change-engine/src/compare.ts` | S1 | rule registry execution and sort/dedupe | rule registry execution and sort/dedupe; explicit public exports defined in docs/21; pure modules must not access process/network/DB | stable output |
| `packages/change-engine/src/identity.ts` | S1 | stable change ID construction | stable change ID construction; explicit public exports defined in docs/21; pure modules must not access process/network/DB | canonical identity tests |
| `packages/change-engine/src/registry.ts` | S1 | rule version/capability registry | rule version/capability registry; explicit public exports defined in docs/21; pure modules must not access process/network/DB | unknown rule rejected |
| `packages/change-engine/src/rules/operations.ts` | S1 | add/remove/rename operation rules | add/remove/rename operation rules; explicit public exports defined in docs/21; pure modules must not access process/network/DB | operation fixtures |
| `packages/change-engine/src/rules/properties.ts` | S1 | add/remove property rules | add/remove property rules; explicit public exports defined in docs/21; pure modules must not access process/network/DB | property fixtures |
| `packages/change-engine/src/rules/requiredness.ts` | S1 | required/optional request property rule | required/optional request property rule; explicit public exports defined in docs/21; pure modules must not access process/network/DB | directional semantics |
| `packages/change-engine/src/rules/types.ts` | S1 | type compatibility rules | type compatibility rules; explicit public exports defined in docs/21; pure modules must not access process/network/DB | type matrix |
| `packages/change-engine/src/rules/enums.ts` | S1 | enum value changes | enum value changes; explicit public exports defined in docs/21; pure modules must not access process/network/DB | addition/removal cases |
| `packages/change-engine/src/rules/security.ts` | S1 | security scheme changes | security scheme changes; explicit public exports defined in docs/21; pure modules must not access process/network/DB | scheme fixtures |
| `packages/change-engine/src/rules/deprecation.ts` | S1 | deprecation lifecycle changes | deprecation lifecycle changes; explicit public exports defined in docs/21; pure modules must not access process/network/DB | deprecated fields |
| `packages/change-engine/src/index.ts` | S1 | public exports | public exports; explicit public exports defined in docs/21; pure modules must not access process/network/DB | API surface |
| `packages/sdk-core/src/adapter.ts` | S1 | SdkAdapter interfaces | SdkAdapter interfaces; explicit public exports defined in docs/21; pure modules must not access process/network/DB | adapter contract tests |
| `packages/sdk-core/src/registry.ts` | S1 | adapter registration/selection | adapter registration/selection; explicit public exports defined in docs/21; pure modules must not access process/network/DB | ambiguous/no match |
| `packages/sdk-core/src/versions.ts` | S1 | semver range matching | semver range matching; explicit public exports defined in docs/21; pure modules must not access process/network/DB | pre-release/version boundaries |
| `packages/sdk-core/src/evidence.ts` | S1 | adapter mapping evidence schema | adapter mapping evidence schema; explicit public exports defined in docs/21; pure modules must not access process/network/DB | provenance required |
| `packages/sdk-core/src/index.ts` | S1 | public exports | public exports; explicit public exports defined in docs/21; pure modules must not access process/network/DB | API surface |
| `packages/typescript-analyzer/src/compiler/bridge.ts` | S1 | sole compiler-specific API adapter | sole compiler-specific API adapter; explicit public exports defined in docs/21; pure modules must not access process/network/DB | TS version golden corpus |
| `packages/typescript-analyzer/src/project/load-project.ts` | S1 | tsconfig/project/reference loading | tsconfig/project/reference loading; explicit public exports defined in docs/21; pure modules must not access process/network/DB | path aliases/references |
| `packages/typescript-analyzer/src/indexer/imports.ts` | S1 | package and import evidence | package and import evidence; explicit public exports defined in docs/21; pure modules must not access process/network/DB | aliases and re-exports |
| `packages/typescript-analyzer/src/indexer/calls.ts` | S1 | SDK call expression indexing | SDK call expression indexing; explicit public exports defined in docs/21; pure modules must not access process/network/DB | wrapper/alias fixtures |
| `packages/typescript-analyzer/src/indexer/types.ts` | S1 | type and symbol provenance | type and symbol provenance; explicit public exports defined in docs/21; pure modules must not access process/network/DB | generics/unions/unknown types |
| `packages/typescript-analyzer/src/indexer/properties.ts` | S1 | typed property read mapping | typed property read mapping; explicit public exports defined in docs/21; pure modules must not access process/network/DB | same-name unrelated property negatives |
| `packages/typescript-analyzer/src/indexer/tests.ts` | S1 | test declaration and reference discovery | test declaration and reference discovery; explicit public exports defined in docs/21; pure modules must not access process/network/DB | framework-specific fixtures |
| `packages/typescript-analyzer/src/files/safe-walk.ts` | S1 | root-confined safe source enumeration | root-confined safe source enumeration; explicit public exports defined in docs/21; pure modules must not access process/network/DB | symlink/traversal/file limits |
| `packages/typescript-analyzer/src/index.ts` | S1 | scanner public API | scanner public API; explicit public exports defined in docs/21; pure modules must not access process/network/DB | API surface and no compiler leak |
| `packages/evidence-graph/src/nodes.ts` | S1 | stable node constructors and keys | stable node constructors and keys; explicit public exports defined in docs/21; pure modules must not access process/network/DB | deterministic node ID |
| `packages/evidence-graph/src/edges.ts` | S1 | provenance-backed edge constructor | provenance-backed edge constructor; explicit public exports defined in docs/21; pure modules must not access process/network/DB | missing provenance rejected |
| `packages/evidence-graph/src/build.ts` | S1 | assemble and validate graph | assemble and validate graph; explicit public exports defined in docs/21; pure modules must not access process/network/DB | referential integrity |
| `packages/evidence-graph/src/query.ts` | S1 | bounded graph traversal | bounded graph traversal; explicit public exports defined in docs/21; pure modules must not access process/network/DB | depth and cycle limits |
| `packages/evidence-graph/src/serialize.ts` | S1 | canonical graph serialization | canonical graph serialization; explicit public exports defined in docs/21; pure modules must not access process/network/DB | stable serialization |
| `packages/evidence-graph/src/index.ts` | S1 | public exports | public exports; explicit public exports defined in docs/21; pure modules must not access process/network/DB | API surface |
| `packages/impact-engine/src/assess.ts` | S1 | correlate changes to graph paths | correlate changes to graph paths; explicit public exports defined in docs/21; pure modules must not access process/network/DB | adjudicated examples |
| `packages/impact-engine/src/confidence.ts` | S1 | deterministic confidence policy | deterministic confidence policy; explicit public exports defined in docs/21; pure modules must not access process/network/DB | no LLM confidence upgrade |
| `packages/impact-engine/src/coverage.ts` | S1 | test evidence coverage state | test evidence coverage state; explicit public exports defined in docs/21; pure modules must not access process/network/DB | unknown vs absent |
| `packages/impact-engine/src/policy.ts` | S1 | severity/impact thresholds policy | severity/impact thresholds policy; explicit public exports defined in docs/21; pure modules must not access process/network/DB | policy matrix |
| `packages/impact-engine/src/index.ts` | S1 | public exports | public exports; explicit public exports defined in docs/21; pure modules must not access process/network/DB | API surface |
| `packages/migration-engine/src/provider.ts` | S2 | LLM provider interface and metadata | LLM provider interface and metadata; explicit public exports defined in docs/21; pure modules must not access process/network/DB | provider contract |
| `packages/migration-engine/src/context.ts` | S2 | minimal evidence-linked bounded context | minimal evidence-linked bounded context; explicit public exports defined in docs/21; pure modules must not access process/network/DB | source minimization/redaction |
| `packages/migration-engine/src/schema.ts` | S2 | strict proposal schema | strict proposal schema; explicit public exports defined in docs/21; pure modules must not access process/network/DB | malformed output rejected |
| `packages/migration-engine/src/generate.ts` | S2 | proposal generation only | proposal generation only; explicit public exports defined in docs/21; pure modules must not access process/network/DB | no direct filesystem/network mutation |
| `packages/migration-engine/src/validate-patch.ts` | S2 | patch path/preimage/content validator | patch path/preimage/content validator; explicit public exports defined in docs/21; pure modules must not access process/network/DB | traversal/secrets/size tests |
| `packages/migration-engine/src/policy.ts` | S2 | proposal eligibility and approval policy | proposal eligibility and approval policy; explicit public exports defined in docs/21; pure modules must not access process/network/DB | policy state tests |
| `packages/migration-engine/src/index.ts` | S2 | public exports | public exports; explicit public exports defined in docs/21; pure modules must not access process/network/DB | API surface |
| `packages/github/src/app-auth.ts` | S2 | GitHub App JWT and installation tokens | GitHub App JWT and installation tokens; explicit public exports defined in docs/21; pure modules must not access process/network/DB | expiry/permissions/revocation |
| `packages/github/src/client.ts` | S2 | Octokit wrapper | Octokit wrapper; explicit public exports defined in docs/21; pure modules must not access process/network/DB | rate limit/retry/redaction |
| `packages/github/src/webhook-signature.ts` | S2 | raw-body HMAC validation | raw-body HMAC validation; explicit public exports defined in docs/21; pure modules must not access process/network/DB | valid/invalid/timing-safe path |
| `packages/github/src/events.ts` | S2 | payload normalization | payload normalization; explicit public exports defined in docs/21; pure modules must not access process/network/DB | fixture compatibility |
| `packages/github/src/oidc.ts` | S2 | GitHub Actions OIDC issuer/JWKS claims validator | GitHub Actions OIDC issuer/JWKS claims validator; explicit public exports defined in docs/21; pure modules must not access process/network/DB | claim/key-rotation/replay tests |
| `packages/github/src/index.ts` | S2 | public exports | public exports; explicit public exports defined in docs/21; pure modules must not access process/network/DB | API surface |
| `packages/verification/src/normalize-check.ts` | S2 | GitHub check suite/run normalization | GitHub check suite/run normalization; explicit public exports defined in docs/21; pure modules must not access process/network/DB | status mapping |
| `packages/verification/src/evaluate.ts` | S2 | required checks + exact SHA evaluator | required checks + exact SHA evaluator; explicit public exports defined in docs/21; pure modules must not access process/network/DB | missing/failed/stale cases |
| `packages/verification/src/policy.ts` | S2 | verification policy validation | verification policy validation; explicit public exports defined in docs/21; pure modules must not access process/network/DB | required check policy |
| `packages/verification/src/index.ts` | S2 | public exports | public exports; explicit public exports defined in docs/21; pure modules must not access process/network/DB | API surface |
| `packages/security/src/ssrf.ts` | S2 | URL, DNS, IP and redirect controls | URL, DNS, IP and redirect controls; explicit public exports defined in docs/21; pure modules must not access process/network/DB | private/link-local/dns rebinding |
| `packages/security/src/redact.ts` | S2 | secret/path/report redaction | secret/path/report redaction; explicit public exports defined in docs/21; pure modules must not access process/network/DB | known-secret fixtures |
| `packages/security/src/idempotency.ts` | S2 | stable idempotency/replay keys | stable idempotency/replay keys; explicit public exports defined in docs/21; pure modules must not access process/network/DB | race/duplicate |
| `packages/security/src/limits.ts` | S2 | request/file/parse resource limits | request/file/parse resource limits; explicit public exports defined in docs/21; pure modules must not access process/network/DB | oversize/decompression bomb |
| `packages/security/src/tenant.ts` | S2 | tenant and resource authorization helpers | tenant and resource authorization helpers; explicit public exports defined in docs/21; pure modules must not access process/network/DB | cross-org access |
| `packages/security/src/index.ts` | S2 | public exports | public exports; explicit public exports defined in docs/21; pure modules must not access process/network/DB | API surface |
| `packages/observability/src/logger.ts` | S2 | structured redacted logging | structured redacted logging; explicit public exports defined in docs/21; pure modules must not access process/network/DB | secret redaction |
| `packages/observability/src/tracing.ts` | S2 | request-job-commit span propagation | request-job-commit span propagation; explicit public exports defined in docs/21; pure modules must not access process/network/DB | correlation link |
| `packages/observability/src/metrics.ts` | S2 | bounded-cardinality metrics | bounded-cardinality metrics; explicit public exports defined in docs/21; pure modules must not access process/network/DB | no org ID metric labels |
| `packages/observability/src/index.ts` | S2 | public exports | public exports; explicit public exports defined in docs/21; pure modules must not access process/network/DB | API surface |
| `packages/application/src/identity.ts` | S2 | identity/org membership use cases | identity/org membership use cases; explicit public exports defined in docs/21; pure modules must not access process/network/DB | membership/atomic create |
| `packages/application/src/github.ts` | S2 | installation/repository use cases | installation/repository use cases; explicit public exports defined in docs/21; pure modules must not access process/network/DB | scoped installs |
| `packages/application/src/contracts.ts` | S2 | contract source/sync use cases | contract source/sync use cases; explicit public exports defined in docs/21; pure modules must not access process/network/DB | sync idempotency |
| `packages/application/src/changes.ts` | S2 | change listing/detail use cases | change listing/detail use cases; explicit public exports defined in docs/21; pure modules must not access process/network/DB | tenant pagination |
| `packages/application/src/analysis.ts` | S2 | analysis/report use cases | analysis/report use cases; explicit public exports defined in docs/21; pure modules must not access process/network/DB | commit/report identity |
| `packages/application/src/migrations.ts` | S2 | proposal/approval use cases | proposal/approval use cases; explicit public exports defined in docs/21; pure modules must not access process/network/DB | approval authorization |
| `packages/application/src/verification.ts` | S2 | verification history use cases | verification history use cases; explicit public exports defined in docs/21; pure modules must not access process/network/DB | exact SHA |
| `packages/application/src/audit.ts` | S2 | security-sensitive audit orchestration | security-sensitive audit orchestration; explicit public exports defined in docs/21; pure modules must not access process/network/DB | append-only |
| `packages/application/src/index.ts` | S2 | public exports | public exports; explicit public exports defined in docs/21; pure modules must not access process/network/DB | API surface |
| `packages/sdk-adapters/README.md` | S1 | SDK adapter authoring guide and certification checklist | manifest schema, evidence rules, version policy | adapter conformance suite |
| `packages/sdk-adapters/src/<selected-provider>/manifest.ts` | S1-after-discovery | provider package/version/capability declaration | selected provider decided from interviews; no placeholder shipped | adapter version and capability tests |
| `packages/sdk-adapters/src/<selected-provider>/map-operation.ts` | S1-after-discovery | OpenAPI operation to SDK method mapping | typed operation mapping result with evidence | known/alias/wrapper/negative fixtures |
| `packages/sdk-adapters/src/<selected-provider>/map-types.ts` | S1-after-discovery | SDK response type to contract schema mapping | type mapping with source and contract provenance | type version fixtures |
| `packages/sdk-adapters/src/<selected-provider>/map-property.ts` | S1-after-discovery | typed response property access mapping | property mapping with symbol/type chain evidence | positive and false-positive cases |
| `tests/fixtures/contracts/openapi-30-base.yaml` | S1 | base contract fixture | valid OAS 3.0 baseline | parser/diff |
| `tests/fixtures/contracts/openapi-31-candidate.yaml` | S1 | candidate contract fixture with intentional changes | removed response property/type/required changes | diff golden |
| `tests/fixtures/contracts/unsupported-remote-ref.yaml` | S1 | remote reference rejection fixture | external $ref | blocked without network |
| `tests/fixtures/contracts/cyclic-local-ref.yaml` | S1 | local reference cycle fixture | cycle and max depth | bounded failure |
| `tests/fixtures/repositories/sdk-positive/tsconfig.json` | S1 | positive SDK repository fixture config | project paths | scanner positive |
| `tests/fixtures/repositories/sdk-positive/src/customer.ts` | S1 | typed SDK operation use | property path known | graph golden |
| `tests/fixtures/repositories/sdk-negative/src/unrelated.ts` | S1 | same property name unrelated type | negative matching case | no false positive |
| `tests/fixtures/repositories/sdk-ambiguous/src/dynamic.ts` | S1 | dynamic/untyped SDK wrapper | uncertain mapping | no confirmed edge |
| `tests/golden/contract-diff.json` | S1 | expected deterministic structural diff | stable rule IDs/order | golden compare |
| `tests/golden/evidence-graph.json` | S1 | expected evidence graph fragment | nodes, edges, provenance | graph compare |
| `tests/golden/analysis-report.json` | S1 | expected analysis report | report schema version | JSON schema validation |
| `tests/unit/openapi/parse.test.ts` | S1 | contract parsing tests | JSON/YAML, size/depth, invalid | vitest |
| `tests/unit/openapi/canonicalize.test.ts` | S1 | canonical hash tests | order invariance/semantic differences | vitest |
| `tests/unit/change-engine/rules.test.ts` | S1 | structural rule tests | positive/negative matrices | vitest |
| `tests/unit/typescript-analyzer/bridge.test.ts` | S1 | compiler facade tests | version and symbol query | golden corpus |
| `tests/unit/evidence-graph/build.test.ts` | S1 | graph integrity tests | provenance and deterministic IDs | vitest |
| `tests/unit/impact-engine/assess.test.ts` | S1 | impact/confidence tests | adjudicated case set | vitest |
| `tests/unit/cli/commands.test.ts` | S1 | CLI command contracts | exit/status/stdout/stderr | execa CLI tests |
| `tests/integration/db/tenant-isolation.test.ts` | S2 | Postgres RLS and composite key tests | actual runtime roles | Testcontainers |
| `tests/integration/github/webhook.test.ts` | S2 | GitHub webhook receipt tests | raw HMAC/replay/order | test app fixture |
| `tests/integration/github/oidc.test.ts` | S2 | GitHub OIDC trusted workflow tests | JWT claims/JWKS/key rotation | signed token fixtures |
| `tests/integration/migrations/pr-lifecycle.test.ts` | S3 | draft PR creation workflow | branch race/idempotency/base SHA | GitHub sandbox app |
| `tests/integration/verification/exact-sha.test.ts` | S2 | check reconciliation and SHA binding | stale/missing/failed | fixtures |
| `tests/security/ssrf.test.ts` | S2 | SSRF and DNS rebinding suite | private IP/metadata/redirect | security test runner |
| `tests/security/patch-scope.test.ts` | S3 | migration patch allowlist attacks | path traversal/symlink/secrets | security test runner |
| `tests/security/tenant-escape.test.ts` | S2 | cross tenant attack matrix | A->B reads/writes | Postgres roles |
| `tests/e2e/onboarding.spec.ts` | S2 | first org/repo onboarding | install and source configure | Playwright |
| `tests/e2e/change-to-evidence.spec.ts` | S2 | change to impact detail journey | diff/graph/provenance | Playwright |
| `tests/e2e/migration-verification.spec.ts` | S3 | proposal to PR/CI journey | human approval/exact SHA | staging GitHub app |
| `infra/compose.yaml` | S0 | local PostgreSQL only | healthcheck/volume/port; local dev only | compose up/down and migration test |
| `infra/docker/web.Dockerfile` | S3 | web production container | non-root/minimal runtime | image scan/health |
| `infra/docker/api.Dockerfile` | S3 | API production container | non-root/minimal runtime | image scan/health |
| `infra/docker/worker.Dockerfile` | S3 | worker production container | non-root/graceful shutdown | image scan/drain |
| `infra/terraform/modules/database/main.tf` | S4 | managed PostgreSQL module | private network/encryption/backup | terraform validate/plan/security review |
| `infra/terraform/modules/object-storage/main.tf` | S4 | private object store module | encryption/lifecycle/public access blocked | policy test |
| `infra/terraform/modules/secrets/main.tf` | S4 | secret storage/KMS module | rotation/access policy | access review |
| `infra/terraform/environments/staging/main.tf` | S4 | staging composition | region/network/outputs | plan review |
| `infra/terraform/environments/production/main.tf` | S4 | production composition | approval-protected deployment | plan review and cost review |
| `docs/runbooks/database-unavailable.md` | S4 | DB outage response | triage/rollback/escalation | tabletop drill |
| `docs/runbooks/queue-backlog.md` | S4 | queue lag response | drain/retry/replay/limits | tabletop drill |
| `docs/runbooks/github-app-key-rotation.md` | S4 | GitHub key rotation | overlap/validation/rollback | staging exercise |
| `docs/runbooks/webhook-failure.md` | S4 | webhook delivery recovery | dedupe/re-fetch/replay | tabletop drill |
| `docs/runbooks/model-provider-outage.md` | S4 | AI provider unavailability | disable migration AI; preserve reports | failure injection |
| `docs/runbooks/suspected-tenant-data-exposure.md` | S4 | security incident response | contain/preserve/notify/investigate | tabletop drill |
| `docs/runbooks/customer-data-deletion.md` | S4 | customer deletion workflow | DB/object store/backups/legal hold | deletion verification |
| `docs/runbooks/restore-drill.md` | S4 | backup restore procedure | RPO/RTO evidence | restore drill |

| `design/tokens.json` | `S2` | `source-of-truth design token set` | `color, spacing, radius and typography consumed by CSS` | `JSON parse and contrast review` |
| `design/archive/v1-light-wireframes/overview.svg` | `S2` | `overview page layout wireframe` | `illustrative layout only; no live data claim` | `SVG XML parse and viewport review` |
| `design/archive/v1-light-wireframes/changes.svg` | `S2` | `changes inbox wireframe` | `filters/table/empty state layout` | `SVG XML parse and viewport review` |
| `design/archive/v1-light-wireframes/impact-detail.svg` | `S2` | `signature impact detail wireframe` | `contract diff/evidence graph/provenance layout` | `SVG XML parse and viewport review` |
| `design/archive/v1-light-wireframes/migration-verification.svg` | `S2` | `migration and verification wireframe` | `patch/PR/check evidence layout` | `SVG XML parse and viewport review` |
| `architecture/system-context.mmd` | `S0` | `system context diagram` | `trust boundaries and deployable processes` | `Mermaid render review` |
| `architecture/change-to-evidence-sequence.mmd` | `S0` | `change-to-evidence sequence diagram` | `ordered processing interactions` | `Mermaid render review` |
| `architecture/deployment-topology.mmd` | `S2` | `deployment topology diagram` | `customer execution vs Parallax control plane` | `Mermaid render review` |
| `architecture/trust-boundaries.mmd` | `S2` | `trust boundary diagram` | `data and identity flows` | `Mermaid render review` |
| `contracts/parallax.config.schema.json` | `S1` | `versioned CLI configuration schema` | `JSON Schema draft 2020-12` | `valid/invalid config fixtures` |
| `contracts/analysis-report.schema.json` | `S1` | `canonical local and hosted analysis report schema` | `version 1; no source upload by default` | `valid/invalid report fixtures` |
| `contracts/event-envelope.schema.json` | `S2` | `internal outbox event schema` | `event name/schema/idempotency/correlation` | `compatibility tests` |
| `contracts/parallax-api.v1.openapi.yaml` | `S2` | `HTTP control-plane API contract` | `all v1 routes and auth schemes` | `OpenAPI lint and generated client parity` |
| `examples/github-actions/parallax-analysis.yml` | `S2` | `customer-controlled CI example` | `OIDC read-only workflow; placeholder pins must be replaced` | `actionlint and OIDC integration test` |
| `.env.example` | `S0` | `document configuration names without secrets` | `all values placeholders` | `secret scan; env schema comparison` |
| `reference/legacy-ire-starter-reference.zip` | `S0` | `archived predecessor prototype` | `read-only historical reference; not authoritative source` | `archive integrity hash` |

| `docs/00_EXECUTIVE_DECISIONS.md` | S0/S2 | executive product and architecture decisions | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/01_PRODUCT_CHARTER.md` | S0/S2 | vision, ICP, product promise and non-goals | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/02_MVP_SCOPE_AND_ACCEPTANCE.md` | S0/S2 | P0/P1/P2 scope and exit criteria | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/03_USER_JOURNEYS_AND_STATES.md` | S0/S2 | user flows and state transitions | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/04_SYSTEM_ARCHITECTURE.md` | S0/S2 | deployable process and trust boundary architecture | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/05_DOMAIN_MODEL_AND_EVIDENCE_GRAPH.md` | S0/S2 | graph nodes, edges, provenance and confidence semantics | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/06_CLI_SPECIFICATION.md` | S0/S2 | CLI command, config, privacy and exit-code contract | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/07_FRONTEND_AND_VISUAL_SYSTEM.md` | S0/S2 | visual direction, routes, screen/component UX | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/08_BACKEND_API_CONTRACT.md` | S0/S2 | HTTP route, auth and service layer contract | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/09_DATABASE_AND_PERSISTENCE.md` | S0/S2 | relational model, storage, indexes and lifecycle | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/10_GITHUB_APP_AND_CI_INTEGRATION.md` | S0/S2 | GitHub App, webhook and customer CI integration | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/11_MIGRATION_ENGINE.md` | S0/S2 | proposal eligibility, context and patch safety | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/12_VERIFICATION_AND_EVIDENCE.md` | S0/S2 | exact SHA, check evaluation and evidence semantics | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/13_SECURITY_THREAT_MODEL.md` | S0/S2 | assets, threats, privacy and controls | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/14_TEST_STRATEGY.md` | S0/S2 | unit/integration/security/e2e test strategy | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/15_DEPLOYMENT_AND_OPERATIONS.md` | S0/S2 | runtime, deployment, observability and recovery | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/16_ROADMAP_AND_RELEASE_GATES.md` | S0/S2 | staged roadmap and release qualification | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/17_FILE_BY_FILE_IMPLEMENTATION_MANIFEST.md` | S0/S2 | module-level file responsibility overview | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/18_BRAND_AND_PRODUCT_NAMING.md` | S0/S2 | working brand and product naming convention | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/19_LEGACY_PROTOTYPE_RECONCILIATION.md` | S0/S2 | prior IRE starter disposition and reuse limits | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/20_RESEARCH_AND_TECHNOLOGY_BASELINE.md` | S0/S2 | version-sensitive technical baseline and references | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/21_SYMBOL_LEVEL_CONTRACTS.md` | S0/S2 | public TypeScript interfaces and function signatures | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/22_OPEN_QUESTIONS_AND_GATES.md` | S0/S2 | unresolved customer/product/security decisions | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/23_TASK_BACKLOG.md` | S0/S2 | ticket-level implementation tasks and acceptance criteria | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/24_LINE_BY_LINE_EXECUTION_RULES.md` | S0/S2 | function/query/route/component code review specification | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/25_TARGET_REPOSITORY_TREE.md` | S0/S2 | exact planned repository tree | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/26_DEPENDENCY_MATRIX_AND_VERSION_POLICY.md` | S0/S2 | runtime/dependency versions and upgrade controls | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/27_DATABASE_RLS_AND_ACCESS_CONTROL.md` | S0/S2 | tenant isolation, roles and RLS test requirements | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/28_FUNCTIONAL_REQUIREMENTS_CATALOG.md` | S0/S2 | FR-001 through FR-050 requirements | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/29_API_ERROR_AND_STATE_CATALOG.md` | S0/S2 | stable errors, HTTP mappings and domain state invariants | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/30_UI_COMPONENT_STATE_MATRIX.md` | S0/S2 | loading/empty/error/stale/permission UI behavior | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/31_RELEASE_ACCEPTANCE_CHECKLIST.md` | S0/S2 | release readiness gates and evidence checklist | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/32_EXACT_FILE_AND_SYMBOL_MANIFEST.md` | S0/S2 | authoritative exact file inventory | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/33_REQUIREMENT_TO_FILE_TRACEABILITY.md` | S0/S2 | FR-to-source/test mapping | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/34_DATABASE_SECURITY_CONTEXT_DECISIONS.md` | S0/S2 | RLS identity context and organization discovery | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/35_CI_OIDC_TRUST_CONTRACT.md` | S0/S2 | GitHub Actions OIDC trust and report ingestion | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/36_IMPLEMENTATION_ALGORITHM_SPEC.md` | S0/S2 | algorithmic, deterministic and failure behavior contracts | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/37_API_ROUTE_SERVICE_PERSISTENCE_MATRIX.md` | S0/S2 | route-to-service-to-repository/auth/test mapping | implementation specification; update in the same PR as code contract changes | document links and referenced artifacts reviewed |
| `docs/adr/ADR-001-monorepo.md` | S0/S2 | architecture decision: npm monorepo and package boundaries | context, decision, consequences and supersession status | ADR review and linked implementation tasks |
| `docs/adr/ADR-002-local-first-cli.md` | S0/S2 | architecture decision: local-first CLI and privacy boundary | context, decision, consequences and supersession status | ADR review and linked implementation tasks |
| `docs/adr/ADR-003-evidence-graph.md` | S0/S2 | architecture decision: evidence-backed graph as core asset | context, decision, consequences and supersession status | ADR review and linked implementation tasks |
| `docs/adr/ADR-004-typescript-api-bridge.md` | S0/S2 | architecture decision: compiler API bridge and TypeScript version strategy | context, decision, consequences and supersession status | ADR review and linked implementation tasks |
| `docs/adr/ADR-005-customer-controlled-execution.md` | S0/S2 | architecture decision: customer-controlled execution boundary | context, decision, consequences and supersession status | ADR review and linked implementation tasks |
| `docs/adr/ADR-006-postgres-queue.md` | S0/S2 | architecture decision: PostgreSQL-backed jobs before dedicated broker | context, decision, consequences and supersession status | ADR review and linked implementation tasks |



| `examples/github-actions/README.md` | S2 | customer workflow setup and trust configuration guide | instructions to pin reviewed actions and configure OIDC audience/registered workflow | follow setup against GitHub test repository |
| `design/archive/v1-light-wireframes/overview.png` | S2 | rendered overview wireframe preview | PNG export of overview.svg; illustrative only | image review against SVG source |
| `design/archive/v1-light-wireframes/changes.png` | S2 | rendered changes inbox wireframe preview | PNG export of changes.svg; illustrative only | image review against SVG source |
| `design/archive/v1-light-wireframes/impact-detail.png` | S2 | rendered impact detail wireframe preview | PNG export of impact-detail.svg; illustrative only | image review against SVG source |
| `design/archive/v1-light-wireframes/migration-verification.png` | S2 | rendered migration verification wireframe preview | PNG export of migration-verification.svg; illustrative only | image review against SVG source |

| `docs/38_BLUEPRINT_VALIDATION_REPORT.md` | S0 | validation report for planning artifacts | documents what was statically validated and what remains unqualified | checks rerun after any contract/schema/tree change |

| `PARALLAX_MASTER_IMPLEMENTATION_BLUEPRINT.md` | S0 | compiled reading copy of all planning documents | derived from docs/00–38 and ADRs; source bundle remains authoritative for machine-readable contracts and diagrams | regenerate after any included document changes |

## Generation and naming rules

- Test file names mirror implementation modules and use `.test.ts` or `.spec.ts` suffixes.
- `src/index.ts` is the only supported package entry point unless a package intentionally exposes a separate CLI binary.
- Internal modules are not exported by deep import; package exports are declared in `package.json`.
- A new file must be added to this manifest in the same PR that introduces it.
- A deleted/renamed file requires this manifest, target tree and requirement traceability to be updated.
- No generated source or temporary migration file may be committed without a named owner and reproducible generation command.
- SDK adapter directory names are selected only after the first provider is validated; no fake `selected-provider` directory is committed.
