# 13 — Backend and AI Implementation Backlog

## 1. Delivery sequence

The goal is a real controlled-customer MVP. This plan is deliberately not a claim that all production qualification can be completed in one sprint.

## Phase 0 — Foundation and product-data contract (3–5 days)

Tasks:
- Import existing dual-theme frontend into canonical monorepo.
- Create pnpm workspace, TypeScript project references and shared lint/format config.
- Create API/worker package shells and validated config.
- Lock Node, Fastify, PostgreSQL and dependency versions.
- Add PostgreSQL local compose and migration runner.
- Add CI: lint, typecheck, unit tests, OpenAPI/schema validation, secret/dependency scan.
- Add typed API client and remove one page's demo data behind adapter.
- Add architecture decision records for auth provider, AI provider, hosting and data egress.

Acceptance:
- Clean checkout can install using frozen lockfile.
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm contracts:check` pass.
- Local DB starts; migration applies and rollback/restore test runs.
- Web app calls `/health` and handles auth/error state.

## Phase 1 — Backend foundation and identity (5–7 days)

Tasks:
- Fastify composition root/plugins.
- OIDC login/session integration (provider choice frozen before coding).
- Users, organizations, memberships, roles.
- Tenant transaction helper and RLS.
- Error envelope, correlation, audit service.
- Overview read-model skeleton.

Acceptance:
- Anonymous request cannot access tenant API.
- Member can access only assigned organization.
- Runtime DB role cannot bypass RLS.
- Cross-tenant direct ID lookup returns safe not-found.
- Tenant context does not leak across pooled connection reuse.
- Owner/member/viewer role tests pass.

## Phase 2 — Contract management and deterministic change engine (5–8 days)

Tasks:
- Providers, integrations, sources and version tables.
- Upload/local/GitHub spec ingestion.
- Safe remote fetch with SSRF rules.
- OpenAPI parsing/canonicalization/local refs.
- Version hash and change diff.
- Source health and sync state.
- Contract/changes UI connected to API.

Acceptance:
- Same source versions generate deterministic hashes/change IDs.
- Invalid/unsupported spec states surfaced clearly.
- External refs never fetched automatically.
- Redirect/DNS/private IP SSRF tests pass.
- Failed source fetch never becomes “no changes”.
- UI displays live contract source/version/status.

## Phase 3 — CLI report ingestion and evidence graph (7–10 days)

Tasks:
- Select one SDK/provider based on design partner data.
- Complete TypeScript compiler bridge and supported SDK adapter.
- Build operation/type/symbol mapping evidence.
- Generate report schema and local CLI artifact.
- GitHub Actions OIDC trust registration/verification.
- Report ingestion, digest and idempotent graph persistence.
- Impact/coverage engine.
- Changes and impact detail API/UI.

Acceptance:
- Analyze at least three authorized real repositories.
- Every graph edge has evidence record and analyzer/adapter versions.
- Confirmed/probable/uncertain/unsupported correctly distinguished.
- High-confidence impact precision target >=90% on manually labelled pilot corpus before product claim.
- Report SHA matches GitHub OIDC identity.
- Report upload is tenant/commit/workflow bound and replay-safe.
- No source body is uploaded by default.

## Phase 4 — AI explanation and contextual intelligence (4–6 days)

Tasks:
- AI provider adapter and model router.
- Provider/organization config and secret reference.
- Policy gate, source egress consent, budgets.
- Prompt registry and strict output schemas.
- Evidence bundle builder and redactor.
- Change explanation task and UI display.
- Usage/cost metadata.
- Golden eval dataset and promptfoo config.

Acceptance:
- Feature disabled means zero provider requests.
- All generated evidence IDs must belong to input bundle; otherwise output rejected.
- 100% valid output schema or explicit failed/refused/incomplete status.
- No raw prompt/source body in logs.
- Organization data/retention setting enforced.
- Model provider outage does not break deterministic analysis.

## Phase 5 — Migration planning and patch workflow (7–10 days)

Tasks:
- Migration proposal state machine and tables.
- Plan prompt and plan validator.
- Patch prompt/schema and path validator.
- Customer-controlled patch apply/test step in GitHub Actions.
- GitHub App permission upgrade for PR creation.
- Draft PR creation and approval binding.
- Migration screen live data.

Acceptance:
- Patch references exact base SHA and contract hashes.
- Path traversal, forbidden files, binary and out-of-scope changes rejected.
- No shell execution in Parallax API/worker.
- Customer approval bound to patch hash + base SHA + policy revision.
- PR creation idempotent and draft by default.
- No merge endpoint/tool exists.

## Phase 6 — Verification and production hardening (7–14 days)

Tasks:
- GitHub check suite/workflow run webhooks.
- Verification evaluator and stale SHA rules.
- Evidence view/export.
- SSE and polling fallback.
- Load, security, recovery and retention tests.
- Backups/restore, runbooks, alerting and deployment release jobs.
- Pilot onboarding and paid pilot test.

Acceptance:
- Exact tested SHA stored and checked.
- Changed head SHA invalidates prior passed state.
- Missing required check cannot be passed.
- Duplicate/out-of-order webhooks safe.
- Tenant, SSRF, prompt injection, secret, patch-scope and OIDC red-team tests pass.
- Restore drill meets agreed RPO/RTO.
- Customer can install, connect repo, add contract, see change, generate PR and inspect exact CI evidence.

## 2. MVP definition of done

1. Customer can sign in and create workspace.
2. Customer can install GitHub App read-only and select repositories.
3. Customer can add supported OpenAPI source.
4. Source versioning and deterministic change detection work.
5. CLI can run in customer CI and produce sanitized report.
6. OIDC report identity is validated; no long-lived Parallax API secret in GitHub by default.
7. Graph maps at least one supported real SDK to application source and test references.
8. Console overview/changes/integrations/runs display live backend data.
9. AI change explanation is policy-gated and evidence-cited.
10. User can request migration plan and, if enabled, candidate patch.
11. Patch validation and customer CI occur before draft PR approval/creation.
12. Verification state is exact-SHA bound and shows incomplete/failed/stale correctly.
13. Security and operations release gates pass.

## 3. Scope reduction if schedule is constrained

Protect the core differentiator, cut breadth:
- Keep one SDK adapter.
- Keep one contract source type (uploaded or GitHub spec) before arbitrary URL fetch.
- Keep one AI provider.
- Keep change explanation and migration plan; defer patch generation if reliability not proven.
- Keep 4 screens first: Overview, Changes/Impact, Integrations, Verification. Migrations and Settings become limited but functional.
- Defer Slack, advanced search, billing and enterprise SSO.

Never cut tenant isolation, patch path validation, exact-SHA verification, source egress consent or security tests.
