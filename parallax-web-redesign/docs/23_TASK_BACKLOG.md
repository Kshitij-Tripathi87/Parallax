# 23 — Implementation Backlog (Ticket-Ready)

Each ticket should be created as a GitHub issue with the listed dependency and acceptance criteria. Estimates are engineering-day ranges for a capable engineer; they are not calendar promises and exclude customer access delays.

## Stage 0 — Discovery and repo foundation

### PAR-000 — Create clean Parallax monorepo
**Estimate:** 0.5–1 day. **Depends:** none.  
Create `parallax-platform`, initialize npm workspaces, Node 26 engine policy, strict TypeScript, formatting, lint, test and CI. Do not copy the legacy starter wholesale.  
**Acceptance:** clean clone → `npm ci` → `npm run lint` → `npm run typecheck` → `npm test` succeeds; lockfile committed; all workspace names internal placeholders.

### PAR-010 — Customer and competitor discovery
**Estimate:** ongoing, 3–5 days of founder effort.  
Interview CTO/VP Engineering and integration/platform engineers. Collect incident/migration artifacts, source specs, SDK names and CI approach with permission. Run Bump/Speakeasy/Postman/Nango/Renovate comparison on identical cases.  
**Acceptance:** 15 qualified interviews target; evidence table records last incident, time spent, current workaround, frequency, buyer, willingness to run CLI and GitHub permission objections. No customer code stored without authorization.

### PAR-011 — Select first provider and SDK
**Estimate:** 0.5 day after interviews. **Depends:** PAR-010.  
Choose one SDK with customer demand, maintained typed declarations and a versioned API contract.  
**Acceptance:** selection memo records package/version range, operation mapping, contract source and limitations; at least one authorized repository/test fixture path exists.

### PAR-012 — Establish ground-truth corpus
**Estimate:** 1–2 days. **Depends:** PAR-011.  
Create positive/negative fixtures for known changes and source patterns.  
**Acceptance:** each case has expected structural change, expected graph edges, confidence and unresolved items; no customer secrets.

## Stage 1 — Local technical alpha

### PAR-100 — CLI bootstrap/config
**Estimate:** 1 day. **Depends:** PAR-000.  
Implement `parallax init`, config schema loading, `.parallax/` gitignore update and `doctor`.  
**Acceptance:** idempotent; `--force` protects overwrite; no network; config validation diagnostics.

### PAR-110 — Contract parser
**Estimate:** 1–2 days. **Depends:** PAR-000.  
Parse JSON/YAML, enforce size/depth, dialect detection, local ref resolution, reject remote refs.  
**Acceptance:** supported dialect matrix and adversarial fixtures pass; invalid input produces stable error code.

### PAR-111 — Canonicalizer and content identity
**Estimate:** 1 day. **Depends:** PAR-110.  
Retain raw SHA and canonical semantic SHA; version canonicalizer.  
**Acceptance:** property-order changes that are semantically irrelevant do not change canonical hash; semantically meaningful array/order changes are preserved.

### PAR-120 — Structural diff engine
**Estimate:** 2–3 days. **Depends:** PAR-111.  
Implement rule registry and first operation/property/requiredness/type/enum/auth rules only for tested dialect/features.  
**Acceptance:** all positive/negative rule fixtures pass; change IDs stable; application impact not inferred.

### PAR-130 — SDK adapter contract and registry
**Estimate:** 1 day. **Depends:** PAR-011.  
Define adapter manifest, version ranges, operation/type/property mappings and evidence requirements.  
**Acceptance:** adapter selected by package/version; ambiguous adapter selection returns unsupported.

### PAR-140 — TypeScript compiler API bridge spike
**Estimate:** 1–2 days. **Depends:** PAR-000.  
Test TypeScript 6 compatibility API on chosen repository; design `CompilerHostAdapter`; test TS 7.1 RC only in isolated branch.  
**Acceptance:** type/symbol queries work on real fixture; no analyzer rule imports compiler internals directly; version recorded in report.

### PAR-141 — Repository-safe file walker
**Estimate:** 0.5–1 day. **Depends:** PAR-000.  
Implement repo-root confinement, ignore rules, file-size/count limits, symlink containment.  
**Acceptance:** path traversal/symlink tests block escape; no package scripts or repository code execute.

### PAR-142 — SDK operation indexer
**Estimate:** 1–2 days. **Depends:** PAR-130, PAR-140, PAR-141.  
Index imports, package version, supported SDK calls and operation evidence.  
**Acceptance:** adapter fixtures include aliases, wrappers and negative lookalikes.

### PAR-143 — Typed response/property indexer
**Estimate:** 1–3 days. **Depends:** PAR-142.  
Map response values to type symbols and property reads.  
**Acceptance:** `confirmed` only for declared adapter-supported typed mapping; generic/dynamic/unknown stays lower confidence.

### PAR-150 — Evidence graph builder
**Estimate:** 1–2 days. **Depends:** PAR-120, PAR-142, PAR-143.  
Create stable nodes/edges with provenance and explainable reason codes.  
**Acceptance:** deterministic IDs and referential integrity; each edge has source/contract evidence.

### PAR-160 — Impact assessment
**Estimate:** 1–2 days. **Depends:** PAR-150.  
Join change rules with graph paths; classify confidence and test coverage separately.  
**Acceptance:** no LLM; adjudicated cases match expected confirmed/probable/uncertain/unsupported results.

### PAR-170 — Report serialization
**Estimate:** 0.5–1 day. **Depends:** PAR-160.  
Emit schema-valid JSON, Markdown and SARIF 2.1.0 where supported.  
**Acceptance:** report validates; no absolute path leak by default; SARIF validation/upload constraints documented.

### PAR-180 — CI exit policy
**Estimate:** 0.5 day. **Depends:** PAR-170.  
Implement deterministic exit codes and policy config.  
**Acceptance:** golden tests cover all exit paths; incomplete analysis returns non-zero.

### PAR-190 — Alpha qualification report
**Estimate:** 1–2 days. **Depends:** PAR-170.  
Run golden corpus and authorized repository analysis; manually adjudicate findings.  
**Acceptance:** report includes sample size, precision by confidence, false positives, false negatives and limitations; decision gate recorded.

## Stage 2 — Hosted foundations

### PAR-200 — Domain schemas and state machines
**Estimate:** 1 day. **Depends:** Gate B.  
Implement shared IDs, enums, transition guards and API DTOs.  
**Acceptance:** invalid transitions rejected; schemas versioned.

### PAR-210 — PostgreSQL/Drizzle foundation
**Estimate:** 2 days. **Depends:** PAR-200.  
Implement schema/migrations, repositories, connection lifecycle, RLS context.  
**Acceptance:** clean database migration, tenant query tests, rollback/recovery notes.

### PAR-211 — Tenant RLS migration
**Estimate:** 1–2 days. **Depends:** PAR-210.  
Add RLS policies and transaction-scoped tenant ID.  
**Acceptance:** cross-tenant read/write tests fail closed; pool reuse cannot leak context.

### PAR-220 — Identity and organization membership
**Estimate:** 1–2 days. **Depends:** PAR-210.  
Implement OIDC/GitHub login adapter, org creation, membership roles.  
**Acceptance:** session expiry, CSRF, role matrix and org-scope tests pass.

### PAR-230 — Fastify API baseline
**Estimate:** 1–2 days. **Depends:** PAR-200, PAR-210.  
Create typed routes, auth/tenant plugins, error envelope and health probes.  
**Acceptance:** readiness checks DB/queue/config; service layer holds all business rules.

### PAR-240 — Outbox and pg-boss
**Estimate:** 1–2 days. **Depends:** PAR-210.  
Implement transactional outbox dispatcher, job registry and retry policies.  
**Acceptance:** crash/retry/duplicate tests; job payload has tenant/correlation/idempotency context and no secret.

### PAR-250 — Contract source registry
**Estimate:** 1 day. **Depends:** PAR-230.  
CRUD source configuration, type and status.  
**Acceptance:** only upload/GitHub file/approved HTTPS source types; source status correctly stale/failed/unsupported.

### PAR-251 — Safe contract sync connector
**Estimate:** 1–2 days. **Depends:** PAR-250.  
Fetch allowed GitHub/HTTPS sources under SSRF controls.  
**Acceptance:** DNS/private IP/redirect/timeout/size tests pass; failures never appear as unchanged.

### PAR-260 — GitHub App read-only connection
**Estimate:** 2 days. **Depends:** PAR-220, PAR-230.  
Install callback, token broker, repo inventory and revocation handling.  
**Acceptance:** least permissions, scoped token, one-hour expiry handling, installation deletion disables actions.

### PAR-261 — Webhook receiver
**Estimate:** 1 day. **Depends:** PAR-260.  
Raw-body signature validation and delivery dedupe.  
**Acceptance:** valid/invalid HMAC, duplicate/out-of-order delivery tests.

### PAR-270 — Analysis report ingestion
**Estimate:** 1–2 days. **Depends:** PAR-170, PAR-230, PAR-210.  
Accept versioned minimized reports from customer CI.  
**Acceptance:** tenant/repo/SHA/report validation, idempotency, size limits and schema compatibility.

## Stage 3 — Web Console

### PAR-300 — Design system and app shell
**Estimate:** 1–2 days. **Depends:** PAR-220.  
Implement tokens, responsive nav, page header, data states and accessibility base.  
**Acceptance:** responsive, keyboard usable, no fake data in production paths.

### PAR-301 — Overview screen
**Estimate:** 1 day. **Depends:** PAR-270.  
Live counts and action queue.  
**Acceptance:** values sourced from API; each metric links to underlying records.

### PAR-302 — Changes inbox
**Estimate:** 1–2 days. **Depends:** PAR-270.  
Filter/paginate change rows.  
**Acceptance:** URL-persisted filters; stale/failed sources explicit.

### PAR-303 — Impact detail and graph
**Estimate:** 2–3 days. **Depends:** PAR-150, PAR-160, PAR-270.  
Render graph, diff, source refs and provenance.  
**Acceptance:** edge explains why it exists; keyboard accessible alternative.

### PAR-304 — Integrations screen
**Estimate:** 1 day. **Depends:** PAR-250, PAR-260.  
Show sources, mappings, adapter coverage and sync.  
**Acceptance:** unsupported and stale are explicit.

### PAR-305 — Migration/verification screens
**Estimate:** 1–2 days. **Depends:** PAR-330, PAR-340.  
Show proposal, patch, PR and checks.  
**Acceptance:** exact tested SHA is visible; stale and incomplete states correctly shown.

## Stage 4 — Migration and PR automation

### PAR-310 — Migration proposal schema/context
**Estimate:** 1 day. **Depends:** Gate B, PAR-160.  
Create bounded context builder and proposal schema.  
**Acceptance:** source selection minimal, evidence-linked, no secret inclusion.

### PAR-311 — Model provider adapter
**Estimate:** 1–2 days. **Depends:** PAR-310.  
Implement configured model provider with timeout/retry/budget controls.  
**Acceptance:** provider metadata, prompt version, cost controls, no confidence change.

### PAR-312 — Patch validator
**Estimate:** 1–2 days. **Depends:** PAR-310.  
Validate paths, file type, preimages, patch size and syntax.  
**Acceptance:** path traversal, secrets, unrelated file, generated code and base-sha mismatch rejected.

### PAR-320 — Draft PR creation
**Estimate:** 2 days. **Depends:** PAR-260, PAR-312.  
Branch/commit/PR creation after explicit permission and approval.  
**Acceptance:** idempotent, draft, no merge, no deployment, race-safe.

### PAR-330 — Verification event ingestion
**Estimate:** 1–2 days. **Depends:** PAR-261, PAR-320.  
Normalize workflow/check events and reconcile out-of-order deliveries.  
**Acceptance:** exact commit, missing checks incomplete, updated SHA stale.

### PAR-331 — Verification evaluator
**Estimate:** 1 day. **Depends:** PAR-330.  
Apply configured required check policy.  
**Acceptance:** no green success if required checks missing, skipped or stale.

## Stage 5 — Production qualification

### PAR-400 — Security test suite
**Estimate:** 2–4 days. **Depends:** hosted MVP.  
Tenant isolation, SSRF, webhook, secret, prompt-injection and patch tests.  
**Acceptance:** no critical/high exploitable open finding before production gate.

### PAR-410 — Operational observability
**Estimate:** 1–2 days.  
Trace request/job/CI paths; dashboards/alerts; redaction.  
**Acceptance:** queue lag, webhook failure, GitHub rate limit and DB dependency visible.

### PAR-420 — Backup/restore and incident runbooks
**Estimate:** 1–2 days.  
Test restore, key rotation and incident simulation.  
**Acceptance:** recorded restore drill and reviewed runbooks.

### PAR-430 — Staging customer pilot
**Estimate:** 1–2 weeks depending on customer.  
Onboard authorized design partners and capture outcomes.  
**Acceptance:** real use, measurable time saved, one paid pilot target or decision to revise.

## Definition of done for every issue

- Code reviewed; no single-author self-approval for critical security/DB changes once a second reviewer exists.
- Unit and relevant integration tests added.
- Types/lint/format pass.
- API/schema/event changes versioned.
- Logs/metrics updated where useful; no secrets/source text logged.
- Security and privacy impact considered.
- User-facing states and limitations documented.
- Migration/rollback and feature-flag plan documented where state/data changes.
- Acceptance criteria linked to test evidence.
