# EGP-00-01 — Workspace inventory

**Status:** Locally verified baseline with an open lint finding.  
**Readiness:** Technical alpha in a controlled local environment. Release qualification remains open.  
**Programme:** PARALLAX-EGP-001 v1.0, reviewed 11 December 2026.

The current root npm workspace is the integration baseline. The independent CommonJS alpha described by the programme is a historical baseline. Its 30-test result belongs to that archive. The v2.1 implementation already present in this workspace has separate validation evidence.

## Source and baseline identity

- The 2,268-line plan and JSON manifest match the supplied SHA-256 list. The manifest has 14 workstreams and 89 task IDs. The programme headings match their manifest IDs and titles in order, and all listed task dependencies precede their dependents.
- The standalone handoff was supplied as Markdown. The checksum list covers the production package ZIP, plan and manifest. The ZIP and independent alpha source archives were unavailable in the supplied files and Downloads search.
- `git status --short --branch` reported that this directory is outside a Git repository. Branch, HEAD, working-tree diff and remote are unavailable. This inventory uses the provided folder as its source and does not initialize a repository or infer a commit.
- All clean-install build and test work used a disposable copy under `.parallax/`. The source and scratch copies had identical root manifest, lockfile and runtime pin bytes after installation.

| Identity | Observed value |
| --- | --- |
| Plan SHA-256 | `5e34655b2594b72e08ee6860a321da79612315a1f9333236fe08d431b5f8804d` |
| Task manifest SHA-256 | `8343cb74f96cc746b3207cf91d16bd4cfaf9bfc2d6141a3e0b1aef05fcf24f1f` |
| Observed handoff SHA-256 | `c6764a57f4a52de0e370bef8b642c9a07cc97b06db86f93e91deaeb9c675d4a5` |
| Root manifest SHA-256 | `a8343dd7f4fc8dc4e449765fb507e3eb4ea9d7faf0f223f1ac9a5244e009e3c9` |
| npm lockfile SHA-256 | `5cefb6c6e45dc796bf8776c0d53d6693baf90a1b14b8d1eefa03ab1b53792c6b` |
| npm lockfile format | Version 3 |
| Local native matrix artifact SHA-256 | `b956b90f5a93354a6cc3bacb30363fad8b51cf2d7466542142e57b4e3fcdbe0c` |

## Runtime and package ownership

Node.js **26.13.0** is pinned by [.node-version](../../.node-version) and the root `engines`. npm **11.20.0** is pinned by `engines` and `packageManager`. Both matched the runtime used here. The lockfile resolves TypeScript **6.0.3** and `@types/node` **22.20.7**. The clean build confirms the current compiler works with those declarations on Node 26. Compiler or declaration upgrades require a compatibility check.

| Workspace path | Package and version | Owner and entry point |
| --- | --- | --- |
| `apps-web` | `@parallax/console@0.3.0` | Next.js 16.5.1 and React 19.3.1. The root is the demo shell. `/evidence` is the server-rendered authorized evidence view when configured. |
| `apps/api` | `@parallax/api@0.1.0` | Fastify 5.12.8. Owns session and CI authentication, ingestion, graph reads, SSE invalidation and the explanation job API. |
| `apps/worker` | `@parallax/worker@0.1.0` | pg-boss 12.41.0 and pg 8.23.1. Owns outbox dispatch, independently reviewed graph promotion, explanation execution and the opt-in retention command. |
| `cli` | `@parallax/cli@0.1.0` | Owns offline OpenAPI parse/canonicalization/diff, bounded inventory and the public Stripe compiler qualification tool. |
| `packages/evidence-contracts` | `@parallax/evidence-contracts@0.1.0` | Owns graph/context/provenance types and versioned graph and assessment JSON Schemas. AJV 8.20.0 validates graph shapes. |
| `packages/evidence-graph` | `@parallax/evidence-graph@0.1.0` | Owns canonical bytes, identities, the synthetic graph builder and finalized graph invariants. |
| `packages/impact-engine` | `@parallax/impact-engine@0.1.0` | Owns deterministic traversal, structural rules and pure test/verification policy. |

The root [workspace manifest](../../package.json) and [lockfile](../../package-lock.json) govern these seven packages. `parallax-web-redesign/apps/web` is outside that workspace. It is an earlier console snapshot. The SQL and CLI config files under `parallax-web-redesign` are active assets referenced by current code and CI. The canonical OpenAPI and event schemas live under `parallax-backend-ai-architecture/contracts`.

## Ownership and gaps

| Capability | Current owner | Gap or dependency |
| --- | --- | --- |
| CLI config and structural diff | [Config schema](../../parallax-web-redesign/contracts/parallax.config.schema.json) and [diff producer](../../cli/src/diff.ts) | The local diff still needs a shared wire contract and an exact adapter/contract join. |
| Analyzer report, graph, impact | [Evidence contracts](../../packages/evidence-contracts/src/index.ts), [graph](../../packages/evidence-graph/src/index.ts), [impact](../../packages/impact-engine/src/index.ts) | A standalone canonical analyzer report schema is absent. The hosted API currently accepts a graph snapshot envelope. Existing operations and identities need compatibility decisions before replacement. |
| External HTTP and event DTOs | [Canonical OpenAPI](../../parallax-backend-ai-architecture/contracts/parallax-api.v1.openapi.yaml) and [domain event schema](../../parallax-backend-ai-architecture/contracts/events/domain-event.v1.schema.json) | Existing graph URLs and typed errors need reconciliation with the EGP candidates. The event schema and queue envelope serve different boundaries. |
| Persistent data and tenant policies | [SQL migrations](../../parallax-web-redesign/packages/db/migrations), with restricted grants in the same DB directory | Ten ordered SQL migrations are active. Drizzle and a Drizzle migration owner are absent. EGP-06 must reconcile with the applied migration history. |
| Tenant authorization and sessions | [Graph read authorization](../../apps/api/src/reads.ts), [browser OIDC](../../apps/api/src/sign-in.ts), DB grants and forced RLS | API and worker use explicit transactions and transaction-local settings. A shared tenant-transaction helper is absent. Live sign-in requires staging verification. |
| CI identity and intake | [OIDC](../../apps/api/src/oidc.ts), [intake](../../apps/api/src/intake.ts), and `ci_report_intake` | Local tests use controlled signed identities. A production verification-attestation contract and policy-revision binding remain open. |
| Asynchronous jobs and audit | [Outbox dispatcher](../../apps/worker/src/outbox.ts), [graph promotion](../../apps/worker/src/promotion.ts), `outbox_events` and `audit_events` | Published jobs reuse the existing queue and scoped persistence. General outbox retry/dead-letter qualification is still open. |
| Browser and model providers | [Sign-in](../../apps/api/src/sign-in.ts), [explanation worker](../../apps/worker/src/explain-job.ts), [gateway adapter](../../apps/worker/src/provider.ts) | Local fixtures exercise worker outcomes and citation constraints. Real provider and gateway access remains pending. |

## Reproducible validation

Use a disposable checkout or copy with the seven npm workspaces, CLI config schema, SQL migrations and contract pack. Commands below use the project root unless stated otherwise. Equivalent Windows invocations use `rtk proxy npm.cmd`. No package lifecycle scripts are required by the CI install command.

| Command or check | Result | Evidence and boundary |
| --- | --- | --- |
| `npm ci --prefer-offline --ignore-scripts --no-audit --no-fund --fetch-retries=0` | Pass | Clean installation of 430 packages from the locked dependency graph. The offline-only attempt failed on an uncached `xtend@4.0.2` tarball. The retry fetched the missing package. |
| `npm run build` | Pass | The Next.js production build and TypeScript checks completed for all seven workspaces. |
| `npm exec --workspace @parallax/console -- tsc --project tsconfig.json --noEmit` | Pass | Console typecheck completed after the production build generated route types. The other six workspace build scripts run `tsc --project tsconfig.json`. |
| `npm test --workspace @parallax/cli` | Pass | 12 passed. Covers offline contract normalization/diff, CLI integration, repository checks and compiler call classification. |
| `npm test` | Pass with a skip | 80 passed, one skipped. The native DB suite is skipped without `PARALLAX_TEST_DATABASE_URL`. The console suite runs under the matrix script. |
| `npm run lint --workspace @parallax/console` | **Fail** | ESLint 9.39.5 cannot find a flat configuration. No root lint script is defined. |
| `python parallax-backend-ai-architecture/scripts/validate_contracts.py` | Pass | Python 3.12.10. 76 operations, 67 paths and nine JSON schemas passed static checks. |
| `npm run test:matrix` with PostgreSQL and browser enabled | Pass | PostgreSQL 18.7 and headless Edge. All ten migrations and three SQL test files passed. 100 tests passed with zero failures or skips, attesting 164 named cases and 3,000 synthetic combinations. Local artifact is `.parallax/egp-workspace-baseline-matrix.json`. |
| `node cli/src/stripe-qualification.ts .parallax/qualification/vercel-stripe .parallax/qualification/stripe-sdk .parallax/qualification/stripe-baseline.json .parallax/qualification/stripe-candidate.json` | Pass | The pinned local public corpus reproduced two labeled Stripe 14.25.0 call sites. Its scope is static mapping for two operations on a public sample. |
| GitHub Actions, real staging sign-in and gateway | Blocked | The [workflow](../../.github/workflows/ci.yml) is present. A connected source checkout and staging access are still required. |

For native matrix qualification, follow the [CI database job](../../.github/workflows/ci.yml). Apply `migrations/*.sql` in lexical order and then `tests/*.sql` to a disposable PostgreSQL 18 database named `parallax_test`. Set `PARALLAX_TEST_DATABASE_URL` to that database, `PARALLAX_TEST_BROWSER=1` and `PARALLAX_MATRIX_REQUIRE_ALL=1`, then run `npm run test:matrix`. CI provisions Chromium with `npx --no-install playwright-core install --with-deps chromium`. Locally, an installed Chromium browser can be selected through `PARALLAX_TEST_BROWSER_PATH`.

Git 2.56.1.windows.2 and GitHub CLI 2.103.3 are available. Docker and `psql` are absent from PATH. Local native qualification uses the existing isolated embedded PostgreSQL installation. The Python contract validator ran against the installed dependencies.

## Handoff

| Task | Recorded disposition |
| --- | --- |
| EGP-00-01 | Inventory and local validation delivered. Repository check-in and review pending. |
| EGP-00-02 | Current contract owners and field mapping recorded. Standalone alpha report comparison pending. |
| EGP-00-03 | Current runtime reuse and missing boundaries recorded. |
| EGP-00-04 | Candidate file dispositions recorded. Original alpha source, fixtures and tests are needed to verify them. |
| EGP-00-05 | Queued for completion after source reconciliation and owner review of the decisions affecting persisted and wire formats. |

- **Files changed:** This inventory and the EGP-00 reconciliation documents. Existing manifests, migrations, application source and wire formats were preserved during reconnaissance.
- **Open decisions:** Schema ownership approval, versioned canonical identity and compatibility, and SQL/Drizzle migration stewardship. The [contract ownership map](CONTRACT_OWNERSHIP.md) and [architecture reuse map](ARCHITECTURE_REUSE.md) record the compatibility questions.
- **Review and release:** The local baseline is reproducible. Check-in and reviewer acceptance require the canonical repository. The missing lint configuration is a recorded baseline defect. `WS-01-T01` remains queued pending GitHub CI, live identity-provider sign-in and live gateway verification.
