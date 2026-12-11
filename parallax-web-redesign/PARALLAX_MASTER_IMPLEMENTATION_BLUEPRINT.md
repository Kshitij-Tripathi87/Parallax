# PARALLAX — Master Implementation Blueprint v1.0

**Plan date:** 10 December 2026  
**Product:** API Dependency Intelligence & Reliability  
**Core asset:** Contract-to-Code Evidence Graph  
**Status:** Implementation specification and planning pack; not implemented software or production qualification.

> This compiled handbook is the reading copy. The ZIP is the source bundle containing machine-readable schemas, OpenAPI contract, SQL migrations, design wireframes, diagrams, workflow examples and archived prototype reference.

---

# Bundle index and project boundaries

# PARALLAX — Master Implementation Blueprint v1.0

**Product:** API Dependency Intelligence & Reliability  
**Brand:** PARALLAX (selected working identity; public trademark/domain clearance remains separate)  
**Repository slug:** `parallax-platform`  
**CLI command:** `parallax` (package/binary namespace must be checked before public publication)  
**Status:** Detailed implementation plan; not a claim that the platform is implemented or production-ready.  
**Plan date:** 10 December 2026.

## Compiled reading copy

- `PARALLAX_MASTER_IMPLEMENTATION_BLUEPRINT.md` — consolidated handbook containing the full product, architecture, file manifest, algorithms, API route map, security model, roadmap and ADRs.

## What PARALLAX is

PARALLAX detects supported upstream API contract changes, establishes which customer SDK operations and application code are connected to those changes, reports impact with provenance and uncertainty, proposes controlled migrations, and records the exact CI evidence for the commit tested.

The central product asset is the **Contract-to-Code Evidence Graph**. Deterministic parsers, SDK adapters and source-analysis rules create its evidence. AI may propose a migration, but it cannot create or upgrade evidence confidence.

## Read order

1. `docs/00_EXECUTIVE_DECISIONS.md`
2. `docs/01_PRODUCT_CHARTER.md`
3. `docs/02_MVP_SCOPE_AND_ACCEPTANCE.md`
4. `docs/03_USER_JOURNEYS_AND_STATES.md`
5. `docs/04_SYSTEM_ARCHITECTURE.md`
6. `docs/05_DOMAIN_MODEL_AND_EVIDENCE_GRAPH.md`
7. `docs/06_CLI_SPECIFICATION.md`
8. `docs/07_FRONTEND_AND_VISUAL_SYSTEM.md`
9. `docs/08_BACKEND_API_CONTRACT.md`
10. `docs/09_DATABASE_AND_PERSISTENCE.md`
11. `docs/10_GITHUB_APP_AND_CI_INTEGRATION.md`
12. `docs/11_MIGRATION_ENGINE.md`
13. `docs/12_VERIFICATION_AND_EVIDENCE.md`
14. `docs/13_SECURITY_THREAT_MODEL.md`
15. `docs/14_TEST_STRATEGY.md`
16. `docs/15_DEPLOYMENT_AND_OPERATIONS.md`
17. `docs/16_ROADMAP_AND_RELEASE_GATES.md`
18. `docs/17_FILE_BY_FILE_IMPLEMENTATION_MANIFEST.md`
19. `docs/18_BRAND_AND_PRODUCT_NAMING.md`
20. `docs/19_LEGACY_PROTOTYPE_RECONCILIATION.md`
21. `docs/20_RESEARCH_AND_TECHNOLOGY_BASELINE.md`
22. `docs/21_SYMBOL_LEVEL_CONTRACTS.md`
23. `docs/22_OPEN_QUESTIONS_AND_GATES.md`
24. `docs/23_TASK_BACKLOG.md`
25. `docs/24_LINE_BY_LINE_EXECUTION_RULES.md`
26. `docs/25_TARGET_REPOSITORY_TREE.md`
27. `docs/26_DEPENDENCY_MATRIX_AND_VERSION_POLICY.md`
28. `docs/27_DATABASE_RLS_AND_ACCESS_CONTROL.md`
29. `docs/28_FUNCTIONAL_REQUIREMENTS_CATALOG.md`
30. `docs/29_API_ERROR_AND_STATE_CATALOG.md`
31. `docs/30_UI_COMPONENT_STATE_MATRIX.md`
32. `docs/31_RELEASE_ACCEPTANCE_CHECKLIST.md`
33. `docs/32_EXACT_FILE_AND_SYMBOL_MANIFEST.md`
34. `docs/33_REQUIREMENT_TO_FILE_TRACEABILITY.md`
35. `docs/34_DATABASE_SECURITY_CONTEXT_DECISIONS.md`
36. `docs/35_CI_OIDC_TRUST_CONTRACT.md`
37. `docs/36_IMPLEMENTATION_ALGORITHM_SPEC.md`
38. `docs/37_API_ROUTE_SERVICE_PERSISTENCE_MATRIX.md`
39. `docs/38_BLUEPRINT_VALIDATION_REPORT.md`

## Contracts and diagrams

- `contracts/parallax.config.schema.json` — versioned local CLI configuration.
- `contracts/analysis-report.schema.json` — canonical machine-readable analysis report.
- `contracts/event-envelope.schema.json` — internal event envelope.
- `contracts/parallax-api.v1.openapi.yaml` — initial web API contract.
- `packages/db/migrations/0001_core.sql` — proposed initial relational schema; must be reviewed and tested before migration.
- `architecture/*.mmd` — Mermaid system and workflow diagrams.
- `docs/32_EXACT_FILE_AND_SYMBOL_MANIFEST.md` — explicit file-by-file build plan with exported interfaces, side effects and tests.
- `docs/33_REQUIREMENT_TO_FILE_TRACEABILITY.md` — each FR ID mapped to implementation files and test evidence.
- `docs/34_DATABASE_SECURITY_CONTEXT_DECISIONS.md` — organization discovery, RLS context and outbox security decisions.
- `docs/35_CI_OIDC_TRUST_CONTRACT.md` — GitHub Actions OIDC report-ingestion identity contract.
- `docs/36_IMPLEMENTATION_ALGORITHM_SPEC.md` — stepwise algorithms and deterministic/security invariants.
- `docs/37_API_ROUTE_SERVICE_PERSISTENCE_MATRIX.md` — exact route, auth, service, persistence and test mapping.
- `docs/38_BLUEPRINT_VALIDATION_REPORT.md` — completed static checks and unperformed implementation qualification.
- `design/tokens.json` and `design/archive/v1-light-wireframes/*.svg` — design tokens and illustrative screen wireframes.
- `reference/legacy-ire-starter-reference.zip` — previous technical-alpha starter, preserved for audit only. It is not the authoritative source tree.

## What “file-by-file” means in this plan

Every planned file has an explicit owner, purpose, public contract (exports, inputs, outputs, side effects), dependency boundary, and required tests. Exact source line numbers cannot responsibly be frozen before implementation: line positions change as code evolves. During implementation, every exported function, state transition, database query, API route and UI action must be covered by acceptance criteria and tests. Code review will use symbol-level contracts and diff-based checks, not a brittle prewritten line-number script.

## Important name boundary

PARALLAX is the selected working brand for internal architecture and project planning. `parallax.com` and other existing uses of PARALLAX have been identified previously. No statement in this repository means the brand, npm scope, domain or trademarks have been legally cleared. Public launch and package publication require separate clearance.

## Current delivery truth

This bundle is a planning baseline. It does not contain a complete production SaaS implementation. The archived IRE starter has a small CLI prototype and illustrative web/API scaffolds; its own status document reports that full workspace build, database integration, real SDK qualification, GitHub App integration, migrations, cloud deployment and production security qualification were not completed.

## First implementation gate

Complete a 10–14-day local technical alpha using one provider/SDK selected from customer discovery. Prove contract-to-code mapping on authorized real repositories before completing hosted automation and AI migration.


---

# 00 — Executive Decisions and Technical Baseline

## 1. Product decision

Build a local-first CLI and deterministic evidence engine first. Add a hosted control plane after a selected SDK adapter can accurately map a real upstream contract change to consumer application code.

## 2. Positioning

**PARALLAX — API Dependency Intelligence & Reliability.**

Promise: **Know what changed upstream. Know what it affects. Know whether the proposed repair passed the checks that actually ran.**

Do not position PARALLAX as an API changelog, generic AI code reviewer, generic coding agent, universal connector platform or autonomous production deployer.

## 3. Architecture decisions

| Decision | Locked direction | Reason / boundary |
|---|---|---|
| Repository | `parallax-platform` monorepo | One coordinated product, shared contracts, domain types and tests |
| Package manager | npm workspaces | Minimizes migration from the existing starter; commit lockfile |
| Runtime | Node.js 26 Active LTS | Current LTS line as of plan date; review at each major runtime update |
| Web | Next.js 16 App Router | Officially supported active LTS line; React server components where useful |
| Backend | Fastify modular monolith | Clear API boundary without premature microservices |
| Worker | Separate Node process | Long-running jobs never run in request handlers |
| Database | PostgreSQL | System of record for tenant metadata, state, graph and evidence |
| ORM/migrations | Drizzle | SQL-visible schema and controlled migrations |
| Queue | pg-boss over PostgreSQL | Avoid Redis/Kafka at MVP; evaluate throughput before changing |
| Source analyzer | Adapter over TypeScript compiler API | Compiler API is version-sensitive; isolate behind `CompilerHostAdapter` |
| Compiler API | TypeScript 6 compatibility API initially | TS 7.0 native compiler has no programmatic API; 7.1 API is still RC on plan date |
| OpenAPI | Support OAS 3.0/3.1 first; 3.2.1 qualification spike | Do not claim dialect support before parser + fixtures pass |
| Git | GitHub App | Fine-grained installation permissions and webhook events |
| CI execution | Customer-controlled GitHub-hosted Actions | PARALLAX does not execute customer code in shared infrastructure |
| AI | Provider adapter, opt-in per migration | AI proposes; deterministic validation and customer CI decide evidence |
| Graph persistence | Relational tables in PostgreSQL | No graph DB/vector DB until measured need exists |
| Object storage | Private S3-compatible object store | Store contracts and bounded artifacts, not whole repositories |
| Deployment | Managed containers + managed PostgreSQL | No Kubernetes/EKS for MVP |

## 4. Important TypeScript version decision

As of 10 December 2026, TypeScript 7.0 is the stable native compiler and does not expose the previous JavaScript programmatic API. TypeScript 7.1 has introduced a new API but is only at release-candidate status in current official announcements. For the first analyzer, use the stable TypeScript 6 compatibility package/API behind a local adapter. Do not couple analysis rules to compiler implementation details. Run an explicit compatibility spike before adopting TypeScript 7.1 stable.

The application build toolchain may use the supported stable TypeScript version compatible with Next.js. Exact versions are fixed only after install/build validation; no floating `latest` dependencies in the committed lockfile.

## 5. Naming decisions

- Brand: PARALLAX.
- Internal repo slug: `parallax-platform`.
- CLI binary: `parallax` as a working name, subject to npm/binary collision checks.
- Workspace scope: `@parallax/*` as an internal placeholder, not a claim that an npm scope is available or owned.
- App: Parallax Console.
- Product modules: Graph, Changes, Impact, Migrate, Verify.

## 6. What is intentionally not locked yet

- First provider and SDK: choose using customer discovery and authorized repository access.
- Commercial domain and public package scope: name/trademark/domain clearance.
- AI vendor: choose after a migration task and data-handling policy are established.
- Cloud region: choose based on pilot customers and data residency needs.
- Public SLO: do not publish until production telemetry and load tests exist.

## 7. Release gates

1. Technical alpha: local contract diff + real SDK adapter + evidence-backed impact report.
2. Customer MVP: authenticated control plane + GitHub App + customer CI + reviewable draft PR + exact commit verification.
3. Production SaaS: tenant isolation, backup/restore drills, incident response, security review, operational alerts, deletion controls and load testing all evidenced.

A calendar date, demo or green UI badge is not a qualification result.


---

# 01 — Product Charter

## 1. Problem

A software company consumes third-party APIs through SDKs, generated clients or custom HTTP code. The provider changes its contract or deprecates behavior. Consumer engineers must discover the change, identify application references, estimate impact, develop a migration and determine whether relevant behavior still works.

Existing products cover parts of API specification lifecycle, SDK generation, package updates and API testing. PARALLAX's hypothesis is that consumer-side evidence-backed mapping and verified adaptation can deliver additional value. This is a hypothesis to prove, not a competitor-gap fact.

## 2. Ideal customer profile

Initial ICP hypothesis:
- B2B SaaS or AI software company.
- Maintains external API integrations as part of its product.
- TypeScript/Node.js application.
- GitHub repositories and automated CI.
- Recent API/SDK migration or repeated integration maintenance.
- Technical champion able to install a GitHub App or run a local CLI.

Buyer: CTO / VP Engineering. Champion: Staff Engineer, Platform Engineer or Integrations Engineer. Do not target an enterprise procurement-heavy deployment first unless a design partner supplies a funded use case.

## 3. Jobs to be done

### Developer
- Compare old and new supported API contracts.
- Understand which SDK operations and application symbols are affected.
- See why each mapping exists.
- Know which relevant tests exist and what is not covered.
- Obtain a bounded migration proposal.
- See exactly what CI tested.

### Platform lead
- Inventory monitored external contracts and repositories.
- Apply consistent risk and approval rules.
- Find unresolved changes and stale sources.
- Track migration lifecycle across repositories.

### CTO
- Reduce avoidable integration maintenance.
- Understand dependency exposure and unresolved risk.
- Measure actual time saved.
- Avoid untrusted autonomous repository modification.

## 4. Product principles

1. Evidence before inference.
2. Deterministic rules for contract changes.
3. Explicit confidence and uncertainty.
4. No AI confidence inflation.
5. Local analysis is local by default.
6. No customer code execution in PARALLAX shared infrastructure.
7. Human approval before merge and deployment.
8. Verification binds to the exact tested commit SHA.
9. Unsupported is a valid result.
10. Failed, incomplete, not-run and passed are distinct states.

## 5. North Star

**Verified upstream changes resolved through customer-accepted migration pull requests.** This metric is only meaningful after customers use the full workflow. It must not be inflated by counting generated but unaccepted PRs.

## 6. MVP success hypotheses

- A real design partner can connect one repository and one API contract source.
- The CLI identifies supported structural change classes reproducibly.
- The chosen SDK adapter maps API operations to actual source symbols with measurable precision.
- Every graph edge explains its provenance.
- The product distinguishes confirmed, probable, uncertain and unsupported relationships.
- A bounded migration can produce a draft PR.
- Customer CI status is attached to the exact commit tested.
- At least one pilot customer pays and returns to use the product.

## 7. Non-goals

- Universal API provider coverage.
- Full arbitrary TypeScript/JavaScript semantic understanding.
- Universal SDK migration.
- Custom foundation model or fine-tuning service.
- Multi-agent orchestration.
- General-purpose integration platform.
- Shared-host arbitrary code execution.
- Auto-merge, auto-deploy or direct protected-branch writes.
- Graph DB, vector DB, Kafka, Redis or Kubernetes without a demonstrated need.


---

# 02 — MVP Scope and Acceptance Criteria

## 1. Scope tiers

### P0: technical alpha (first 10–14 days)
- Local CLI init/doctor.
- OpenAPI input validation for explicitly supported dialects.
- Safe local `$ref` resolution; remote refs blocked by default.
- Contract canonicalization and stable hashing.
- Deterministic structural diff.
- One provider/SDK adapter chosen from customer discovery.
- TypeScript AST/type evidence through isolated compiler adapter.
- Evidence graph JSON report.
- Impact report with confidence and limitations.
- Fixture corpus with positive and negative samples.

### P0: customer MVP (following 6–8 weeks, conditional on alpha)
- Web authentication and organizations.
- GitHub App installation and repository inventory.
- Contract source registry.
- Scheduled or webhook-triggered contract refresh for supported sources.
- Hosted analysis orchestration (analysis code still runs in customer-controlled runner where source access is needed).
- Changes and impact UI.
- Migration proposal generation.
- Patch path/scope validation.
- Draft PR creation with explicit customer authorization.
- GitHub Actions verification collection.
- Audit history and customer data deletion workflow.

### P1
- Multiple SDK adapters selected by demand.
- Slack notifications.
- Advanced organization roles/SSO.
- Cross-repository change campaign.
- Rich test-to-symbol coverage analysis.
- Provider changelog adapters.

### P2
- Python/Java/Go/.NET analyzers.
- GraphQL, gRPC, AsyncAPI/webhooks and database contracts.
- MCP tool-contract reliability.
- Private cloud/VPC/air-gapped deployment.
- Autonomous low-risk remediation policy (only after safety evidence).

## 2. Acceptance criteria by epic

### PAR-CLI-001 — Init
- Creates a versioned config file only if absent.
- `--force` is required to replace an existing file.
- Adds `.parallax/` output path to `.gitignore` idempotently.
- Does not make network requests.
- Test: empty repo, existing config, force overwrite, existing gitignore, no git repo.

### PAR-CON-001 — Contract validation
- Accepts only documented input formats and OpenAPI dialects.
- Reports parser version and dialect.
- Rejects malformed/unsupported documents with stable machine-readable errors.
- Resolves local references within file size/depth limits.
- Blocks external references unless a separately designed allowlisted ingestion flow is used.
- Test: JSON/YAML, invalid syntax, local ref loop, missing pointer, external ref, size limit, OAS 3.0/3.1 fixtures and 3.2 spike fixtures.

### PAR-DIFF-001 — Contract diff
- Same canonical input yields same change IDs.
- Every change stores base/candidate hash, path/method/operationId, JSON Pointer, rule ID and rule version.
- Structural severity is separate from application impact.
- Rules cover operation removed/added, request/response properties, requiredness, types, enum values and authentication/security metadata only where tested.
- Test every rule, directionality, nested refs, arrays, nullable/optional behavior and false-positive examples.

### PAR-SDK-001 — SDK adapter
- Adapter declares package identity and version range.
- Adapter maps contract operation identity to SDK method using checked evidence.
- Adapter maps SDK return type to response schema where possible.
- Every mapping includes adapter version and evidence source.
- Unsupported constructs stay unsupported/uncertain.
- Test aliases, import renames, wrappers, async calls, destructuring, generics, package-version differences and negative controls.

### PAR-GRAPH-001 — Evidence graph
- Node/edge IDs are deterministic for the same repository commit, contract hash and analyzer version.
- Every edge has provenance and a reason code.
- Graph supports contract → operation → SDK method → app symbol/property → test reference.
- Orphan and uncertain nodes remain visible.
- Test duplicate node merging, cross-file references, edge provenance and no-evidence cases.

### PAR-IMPACT-001 — Impact report
- Reports structural risk, app impact, confidence, test coverage and unresolved evidence separately.
- No language-model output may promote confidence.
- Findings include exact source locations and contract pointers.
- Test manually adjudicated corpus; proposed internal threshold: ≥90% precision for `confirmed` findings across at least 50 adjudicated findings before marketing the feature as dependable. If the corpus is smaller, report sample size and do not make broad claims.

### PAR-MIG-001 — Migration proposal
- Proposal is opt-in and references one impact report and base commit.
- Proposed file list is explicit.
- Model output validates against a strict schema.
- Patch validator rejects path traversal, binary changes, secrets, generated files and out-of-scope paths.
- Proposal cannot merge or deploy.
- Test prompt injection in repository comments/specs, empty patch, unrelated file, malformed output, timeout and invalid base SHA.

### PAR-GH-001 — Pull request
- GitHub App access is repository-scoped and least-privilege.
- PR is draft by default.
- Stable idempotency key prevents duplicates.
- Branch name includes stable migration identifier.
- PR body states source contract transition, impact references, limitations and checks.
- Test revoked installation, insufficient permission, concurrent request and base-branch update race.

### PAR-VER-001 — Verification
- Every run records repository, PR, tested commit SHA, workflow/check IDs, start/end timestamps and conclusion.
- Missing checks yield `incomplete`, never `passed`.
- A later head SHA invalidates prior verification for the new commit.
- Test pending, success, failure, cancelled, skipped, stale SHA and out-of-order webhook delivery.

### PAR-WEB-001 — Web UI
- Onboarding, Overview, Changes, Impact Detail and Migration/Verification are functional.
- Every route has loading, empty, error, permission-denied and partial states.
- Evidence graph edges expose provenance.
- No fake metrics or fabricated customer data.
- Keyboard navigation and accessible status text are tested.

## 3. MVP exit checklist

- [ ] One real provider/SDK adapter selected via discovery.
- [ ] Authorized real repositories analyzed.
- [ ] Adjudicated expected outputs available.
- [ ] Confirmed-impact precision target measured and disclosed.
- [ ] Source does not leave customer environment unless explicitly opted in.
- [ ] GitHub App reviewed and permissions documented.
- [ ] Draft PR works against real repository.
- [ ] CI result ties to exact commit SHA.
- [ ] No auto-merge/deploy pathway exists.
- [ ] Tenant isolation, data deletion and backup restore tests pass before production SaaS designation.
- [ ] At least one paid pilot or an explicit decision to pivot/revise ICP.


---

# 03 — User Journeys, State Machines and UX Contracts

## 1. Onboarding journey

1. Visitor creates a Parallax account using the configured identity provider.
2. User creates or joins an organization.
3. User installs the Parallax GitHub App on selected repositories.
4. App installation callback is validated and stored.
5. User selects a repository and default branch.
6. Repository metadata is synced; repository content is not cloned by the cloud API.
7. User adds a contract source by file upload or approved GitHub path.
8. User selects the supported provider/SDK adapter.
9. Parallax validates contract and adapter compatibility.
10. Customer runs the Parallax CLI in their GitHub Actions runner to produce the first analysis report.
11. Report is uploaded only after explicit cloud mode is configured; secret scanning and payload minimization run before upload.
12. Dashboard displays the report with limitations and source provenance.

## 2. Upstream change journey

1. Contract source sync is requested by schedule or explicit user action.
2. Source connector validates host/path and fetches bounded content.
3. Content is parsed and validated.
4. Raw and canonical hashes are stored.
5. New version is compared with prior version.
6. Structural changes are stored with rule version and JSON Pointer.
7. Analysis job is requested for selected repository commit.
8. Customer runner executes local analyzer and returns a report.
9. Report ingestion validates schema, tenant, repo and exact commit.
10. Impact records display source references, confidence, coverage and limitations.

Source failure states: `failed`, `stale`, `unsupported`; never show `unchanged` unless a valid fetch and comparison succeeded.

## 3. Migration journey

1. User opens an impact finding.
2. User reviews contract delta and graph provenance.
3. User chooses `Prepare migration`.
4. Policy service checks adapter support, confidence threshold, allowed files and repository state.
5. AI provider receives bounded context and strict patch-task schema; no secrets.
6. Output is parsed and validated.
7. Patch is checked against base SHA and file allowlist.
8. Customer runner applies patch in its own working tree or a scoped GitHub operation is used under explicit permission.
9. Draft PR is created.
10. CI runs in customer's workflow.
11. Check results are ingested and tied to PR head SHA.
12. Engineer reviews and merges through normal GitHub process.

## 4. State machines

### Contract source
`configured → syncing → current | stale | failed | unsupported`

### Contract version
`received → parsing → valid | invalid | unsupported`

### Analysis run
`queued → running → succeeded | failed | cancelled | timed_out`

### Impact
`pending → confirmed | probable | uncertain | unsupported | no_evidence`

### Migration proposal
`requested → generating → proposed | blocked | failed → approved_for_pr | rejected | expired`

### Pull request
`not_created → creating → open_draft → ready_for_review → merged | closed | creation_failed`

### Verification
`not_requested → queued → running → passed | failed | incomplete | cancelled | timed_out | stale_commit`

## 5. UI semantics

- `Detected` means source contract change verified.
- `Confirmed impact` means configured deterministic evidence supports a mapping; it does not mean runtime failure is proven.
- `Probable` means relevant but incomplete evidence.
- `Uncertain` means lexical/dynamic/indirect evidence only.
- `Unsupported` means no analyzer rule covers the construct.
- `Migration proposed` does not mean patch applied.
- `PR created` does not mean accepted.
- `CI passed` means configured checks passed for a specific commit; it does not guarantee all business behavior.
- `Accepted` means customer merged or explicitly accepted.

## 6. Critical empty/partial/error states

- No contracts connected: explain contract source setup.
- Contract stale: show last valid fetch and failed attempt.
- No adapter: do not show zero risk; show unsupported coverage.
- No impacted code: state no matching evidence found, not proof of no impact.
- No relevant tests: state test evidence absent.
- CI not configured: verification is not run/incomplete.
- GitHub permission revoked: block PR actions and show reauthorization steps.
- AI unavailable: preserve analysis; migration proposal can be retried or manually reviewed.


---

# 04 — System Architecture

## 1. Architecture style

A monorepo with a modular TypeScript backend, a separate worker process, a Next.js web application and a distributable local CLI. Modules have explicit interfaces; deploy only a small number of processes. No Kafka, Kubernetes, graph DB or vector DB in the initial release.

## 2. Trust boundaries

### Customer environment
- Repository working tree.
- Parallax CLI and SDK adapter.
- Customer GitHub Actions runner.
- Test/build commands chosen by the customer.
- Optional local code patch application.

### Parallax cloud
- Identity and organization membership.
- GitHub App installation metadata.
- Contract source metadata and allowed spec documents.
- Change history and sanitized evidence report.
- Migration proposal metadata.
- PR/check state and audit history.

Cloud must not run arbitrary repository scripts or package lifecycle hooks. The CLI itself must not execute code from the scanned repository.

## 3. Deployable processes

1. `web`: Next.js Console.
2. `api`: Fastify HTTP server, auth/session, REST API, GitHub webhook receiver.
3. `worker`: pg-boss workers for contract sync, report normalization, notifications and lifecycle processing.
4. `cli`: local executable package; not a cloud process.
5. PostgreSQL and private object storage are managed services.

## 4. Package boundaries

- `domain`: pure domain primitives and state transitions.
- `contracts`: TypeBox runtime schemas, JSON Schema artifacts and API DTOs.
- `db`: Drizzle schema, migrations and repositories.
- `openapi`: parser, validation, canonicalization and local ref resolution.
- `change-engine`: deterministic rules and stable change identities.
- `sdk-core`: adapter contracts and capability registry.
- `typescript-analyzer`: compiler API bridge, AST indexing and type evidence.
- `evidence-graph`: graph nodes, edges, provenance and stable IDs.
- `impact-engine`: graph traversal and confidence policy.
- `migration-engine`: bounded AI proposals, patch validation and policy checks.
- `github`: App auth, installation token provider, GitHub API and webhooks.
- `verification`: CI event normalization and exact commit association.
- `security`: SSRF controls, redaction, tenant context and request limits.
- `observability`: structured logs, traces and metric names.

No business rule should live in a React component, HTTP route handler or job adapter.

## 5. Request lifecycle

HTTP route → schema validation → authentication → organization authorization → domain service → repository transaction → outbox event → API response. Heavy work is enqueued; workers perform it asynchronously. API request handlers do not perform repository scans or AI generation.

## 6. Event lifecycle

Domain transaction writes state and outbox event atomically. Dispatcher publishes a pg-boss job using stable idempotency key. Worker claims job, checks current state and input hashes, runs idempotent handler, persists output, marks event delivered. Duplicate delivery is harmless.

## 7. Scaling path

Scale processes independently only when measured bottlenecks require it:
- Web replicas for read traffic.
- API replicas for webhook/request concurrency.
- Worker concurrency by job type.
- Separate analyzer worker only if customer-runner or report-ingestion patterns change.
- PostgreSQL partitioning only after table size/retention metrics require it.

## 8. Architecture diagrams

See `architecture/system-context.mmd`, `architecture/change-to-evidence-sequence.mmd` and `architecture/deployment-topology.mmd`.


---

# 05 — Domain Model and Contract-to-Code Evidence Graph

## 1. Graph purpose

The graph is a provenance-backed representation of how an external API contract element maps through an SDK into application code and test evidence. A graph edge is a claim with evidence, not a free-form AI association.

## 2. Node types

- `provider`: external API publisher.
- `contract`: logical API contract identity.
- `contract_version`: immutable version snapshot/hash.
- `operation`: HTTP method/path/operationId identity.
- `schema_element`: JSON Pointer/schema property/enum/type.
- `sdk_package`: package name and resolved version.
- `sdk_operation`: adapter-mapped method/function.
- `sdk_type`: type declaration or exported response type.
- `source_file`: repository-relative path plus commit SHA.
- `source_symbol`: function/class/property access/import symbol.
- `test`: test file and test/suite identifier.
- `change`: structural change event/rule.
- `migration`: proposal/patch identity.
- `pull_request`: repository/PR identifier and head SHA.
- `verification`: run and exact tested commit/check IDs.

## 3. Edge types

- `PUBLISHED_BY`: provider → contract.
- `HAS_VERSION`: contract → contract_version.
- `CONTAINS_OPERATION`: contract_version → operation.
- `CONTAINS_SCHEMA_ELEMENT`: operation/schema → schema_element.
- `SDK_IMPLEMENTS`: sdk_operation → operation.
- `RETURNS_TYPE`: sdk_operation → sdk_type.
- `USES_PACKAGE`: repository → sdk_package.
- `CALLS`: source_symbol → sdk_operation.
- `READS_PROPERTY`: source_symbol → schema_element via typed property mapping.
- `DEFINED_IN`: source_symbol → source_file.
- `COVERED_BY`: source_symbol → test.
- `AFFECTS`: change → graph node.
- `PROPOSED_BY`: change/impact → migration.
- `REALIZED_AS`: migration → pull_request.
- `TESTED_AS`: pull_request → verification.

## 4. Evidence payload on every edge

Required fields:
- `evidenceId`.
- `evidenceKind` (AST node, TypeChecker type, adapter rule, contract JSON Pointer, test discovery, user-confirmed mapping).
- `confidence` (`confirmed`, `probable`, `uncertain`, `unsupported`).
- `ruleId` and `ruleVersion`.
- `adapterId` and `adapterVersion` when adapter-specific.
- `repositoryCommitSha` when source-specific.
- `contractCanonicalSha256` when contract-specific.
- `sourcePath`, `line`, `column`, `endLine`, `endColumn` where relevant.
- `contractPointer` where relevant.
- `explanationCode` and concise explanation.
- `createdAt`.

Do not store arbitrary model chain-of-thought. Store machine-verifiable reasons, citations to source positions and bounded user-facing explanations.

## 5. Confidence rules

- `confirmed`: the configured adapter and analyzer establish the contract → SDK → typed source relationship for the specific rule. This is an analysis classification, not proof of runtime failure.
- `probable`: relationship is supported but one or more links are incomplete.
- `uncertain`: lexical, dynamic or unresolved reference only.
- `unsupported`: construct/provider/version is outside adapter coverage.

LLM output can never upgrade confidence. User-confirmed mapping is stored as a separate evidence kind, with actor and timestamp.

## 6. Structural severity versus impact

Keep separate fields:
- `structuralSeverity`: deterministic contract rule classification.
- `applicationImpact`: `confirmed`, `probable`, `uncertain`, `none_observed`, `unsupported`.
- `testCoverage`: `covered`, `partially_covered`, `not_found`, `not_analyzed`.
- `operationalVerification`: `not_run`, `incomplete`, `passed`, `failed`, `stale`.

Do not combine into one opaque numeric score in MVP. If a composite risk score is later added, disclose dimensions and policy version.

## 7. Stable identifiers

Stable change identity uses contract source ID + base canonical hash + candidate canonical hash + rule ID/version + operation identity + JSON Pointer. Stable graph identity includes tenant/project scope, source key, commit or contract hash and analyzer version. IDs must be reproducible, collision-resistant and independent of display labels.

## 8. Graph query scope

MVP queries:
- For a given change, find directly affected SDK operations and source symbols.
- For a source symbol, show defining file and test references.
- For a migration, show affected evidence and exact verification run.
- For an analysis run, enumerate unresolved/unsupported relationships.


---

# 06 — Parallax CLI Specification

## 1. Identity and runtime

Working command: `parallax`. Package publication name/scope must be verified before publishing. Local invocation must work without a hosted account. Initial supported runtime: Node.js 26 LTS. Cross-platform support target: Windows, macOS and Linux.

## 2. Command tree

```text
parallax init [--force]
parallax doctor [--json]
parallax contract validate <file> [--format text|json]
parallax contract diff --base <file> --head <file> [--format text|json|markdown]
parallax scan --repo <path> [--config <file>] [--adapter <id>]
parallax analyze --base <file> --head <file> --repo <path> [--config <file>]
parallax check --base <file> --head <file> --repo <path> [--fail-on <level>]
parallax report --input <file> --format json|markdown|sarif
parallax version
```

Future commands only after SaaS and auth design: `parallax auth login`, `parallax cloud sync`, `parallax migrate propose`, `parallax pr create`.

## 3. Command contracts

### `init`
- Detect repository root and existing config.
- Create `parallax.config.json` from schema version 1.
- Add `.parallax/` output folder to `.gitignore` exactly once.
- Never overwrite config without `--force`.
- No network requests.

### `doctor`
- Check runtime version, current directory, config parse, contract file access, TypeScript project discovery, configured adapter package/version and report-directory write access.
- Report diagnostics with code, severity, remediation text.
- Never print token values or environment contents.

### `contract validate`
- Parse JSON/YAML with file-size/depth limits.
- Accept only dialects listed in support matrix.
- Resolve local JSON Pointer refs within same document.
- Reject external refs in local mode.
- Return raw file SHA-256 and canonical semantic hash.
- Report unsupported OAS feature usage explicitly.

### `contract diff`
- Run deterministic, versioned change rules.
- Stable IDs independent of JSON property order where semantically irrelevant.
- Include base/head hashes, operation identity, pointer, rule ID/version, old/new values.
- Do not infer application impact.

### `scan`
- Read-only file walk rooted at `--repo`.
- Load explicit `tsconfig` or discover nearest root config.
- Respect `include`, `exclude`, path mappings and package resolution where supported.
- Exclude `node_modules`, VCS metadata, build outputs, generated files and symlinks escaping repo root.
- Never evaluate repository files, run scripts or install packages.
- Use one selected adapter; do not claim generic mapping.

### `analyze`
- Combine validated contract diff and repository scan.
- Emit graph nodes/edges, impacts, test evidence, unresolved cases, coverage and limitations.
- Source remains local. Cloud upload requires a separate explicit future command/flag and consent screen.

### `check`
- Exit 0: no policy-blocking finding and analysis completed.
- Exit 1: policy-blocking finding exists.
- Exit 2: invalid arguments/config/contract.
- Exit 3: analysis incomplete/unreliable (e.g., required adapter missing).
- Exit 4: internal unexpected error.
- JSON summary goes to stdout; diagnostics/logs to stderr.
- A zero exit does not mean every runtime behavior was verified.

### `report`
- JSON is canonical versioned output.
- Markdown is human-readable, includes limitations and hashes.
- SARIF 2.1.0 is emitted only for supported source-location findings and validated against GitHub upload constraints.

## 4. Configuration

The canonical config is `parallax.config.json`, validated by `contracts/parallax.config.schema.json`. JSON is the first supported format; YAML config is deferred. No executable config or arbitrary regex can mark an impact confirmed.

## 5. Privacy and local safety

- `scan` and `analyze` are local-only by default.
- No telemetry by default during alpha.
- No source upload without explicit cloud action.
- No shell execution, package install, build or test invocation by default.
- External refs blocked by default.
- File paths normalized and constrained to repository root.
- Secrets redacted from diagnostics and reports.
- Report artifacts default to `.parallax/reports/` and are gitignored.

## 6. Package outputs

- npm CLI package with binary `parallax` after namespace check.
- Node ESM package.
- Node 26 LTS baseline.
- Reproducible package lock and provenance on public release.
- Standalone binary distribution is deferred.

## 7. Acceptance

All command contracts have CLI integration tests on Windows/macOS/Linux. Exit codes are golden-tested. Report JSON validates against schema. Same inputs and versions produce same IDs and content except explicitly time-stamped envelope fields.


---

# 07 — Frontend, UI and Visual System (Redesign v2)

## 1. Intent

PARALLAX should feel like serious developer infrastructure: composed, precise, confident and calm. It should be a real engineering workspace, not a generic chatbot screen or marketing dashboard. The interface exposes how upstream changes travel through contracts, SDKs, application code, tests and verification evidence.

The supplied interface reference establishes a dark, simple application shell with persistent left navigation and a focused main workspace. PARALLAX adopts that layout principle while giving each product capability a distinct, small visual illustration and a clear feature label.

## 2. Visual rules

- Dark-first, solid graphite surfaces.
- Near-black sidebar separated from the workspace by a thin border.
- Primary text is soft white; supporting text is muted gray.
- One restrained periwinkle/lavender accent for primary actions and active navigation.
- Semantic colors only: green passed, amber warning/uncertain, red critical/failed, blue informational, gray unsupported/not run.
- No gradients, glassmorphism, blur layers, neon borders, glowing cards or decorative AI artwork.
- Borders, spacing and typography create hierarchy.
- Data tables are compact but readable; code, hashes and paths use monospace.
- Small navigation illustrations are bespoke inline SVG diagrams related to each capability. They must not be unrelated stock imagery.
- All overview metrics, providers, change events and verification results in the starter UI are demo data and must be replaced by live API data before customer use.

## 3. Design tokens

The current token source is `design/tokens.json` (version 2). The Next.js implementation's CSS tokens live in `apps/web/app/globals.css`.

Primary palette:
- Background: `#17191C`
- Sidebar: `#121417`
- Surface: `#1D2024`
- Raised surface: `#22262B`
- Text: `#F1F3F6`
- Muted text: `#89919D`
- Border: `#30353C`
- Accent: `#9994FF`
- Success: `#72C6A1`
- Warning: `#E1B56F`
- Danger: `#EC8585`
- Info: `#8CB7E8`

Spacing uses a 4px base with explicit 6/8/10/12/14/16/20/24/28/32/40/48/64px steps. Standard radii are 6/8/10/12px; no exaggerated pill-card treatment.

## 4. Application shell

Desktop layout:
- Left sidebar: 258px expanded, 72px collapsed target for a later compact mode.
- Top bar: 62px, organization and page breadcrumb on the left, global search, notifications, help and user controls on the right.
- Main content: flexible, capped at 1580px, with 34px desktop horizontal padding.
- Sidebar and main workspace scroll independently where needed.

Sidebar capabilities use a 36x34px semantic SVG thumbnail, feature name and one-line description. This responds to the supplied reference while making Parallax's feature set discoverable.

Workspace navigation:
1. Overview — workspace health.
2. Changes — upstream change feed.
3. Integrations — providers and contract sources.
4. Migrations — proposals and pull requests.
5. Verification — CI results and evidence.

Developer tools:
1. CLI — local developer workflow.
2. Analysis runs — scan and report history.
3. Policies — guardrails and approvals.

Settings is a distinct bottom navigation entry. The Contract-to-Code Evidence Graph is primarily embedded in change-impact detail, not made into an unrelated standalone graph product.

## 5. Screen design

### Overview
- Page heading and concise explanation.
- Action buttons for documentation and starting an analysis.
- Hero panel with the product promise and a compact Contract-to-Code Graph visual.
- Four metrics: connected repositories, tracked contracts, open impacts and verified migrations.
- Change attention table.
- Verification activity and quick CLI start cards.

### Changes
- Search and severity filter.
- Change table showing provider/operation, structural risk, impact confidence and detection time.
- Selecting a row opens an investigation drawer with contract before/after, evidence chain, limitations and next action.

### Change-impact detail
- Source contract and hashes.
- Exact structural diff and JSON Pointer.
- Evidence path: contract → SDK method → application symbol → tests.
- Provenance and confidence for every edge.
- Unsupported or uncertain relationships remain explicit.
- No generated impact counts without underlying records.

### Integrations
- Provider cards with source format/version, repository mapping, last sync and monitoring status.
- Stale sources and ingestion failures are visually distinct from a healthy unchanged contract.

### Migrations
- Proposed patch, base commit, allowed paths, PR state and CI summary.
- Draft PR creation is a deliberate action; no merge/deploy control in MVP.

### Verification
- Run list and selected-run detail.
- Passed, failed, skipped, not-run and incomplete checks are distinguishable.
- Verification is tied to the exact tested commit SHA. A new commit invalidates the previous result.

### CLI
- Install command, terminal illustration and command reference cards.
- Copy buttons for commands.
- Clearly distinguish local CLI actions from hosted service operations.

### Analysis runs
- Scan/analysis history, repository, operation, result and start time.

### Policies
- Human merge approval, required CI checks, low-risk auto-proposal and uncertain-mapping restrictions.
- Toggles are controlled state in the prototype; production saves must use an authenticated API and audit event.

### Settings
- Workspace, members, GitHub App, API sources, security and notifications.

## 6. Components

- `ParallaxConsole`: app shell, navigation, global search and top-level state.
- `FeatureThumb`: semantic inline SVG thumbnail per capability.
- `Icon`: local inline SVG icon set; no third-party icon font.
- `PageHeading`, `Panel`, `Button`, `Badge`, `StatCard`, `EmptyState`.
- `OverviewScreen`, `ChangesScreen`, `IntegrationsScreen`, `MigrationsScreen`, `VerificationScreen`, `CliScreen`, `RunsScreen`, `PoliciesScreen`, `SettingsScreen`.
- `ChangeDrawerFallback`: demo impact investigation and evidence path.

Create shared components only where semantics repeat. Do not turn the design system into a separate product.

## 7. Interaction and accessibility

- Sidebar navigation changes the active workspace view.
- Global search opens with Ctrl/Cmd+K and supports navigation filtering.
- Change rows open a detail drawer.
- Policy controls change local demo state.
- CLI copy buttons use the Clipboard API and provide feedback.
- Run-analysis action in the visual starter explicitly says it is a demo action until connected to the backend.
- Focus rings remain visible.
- Semantic status always includes readable text; color is never the only signal.
- Graphs and diagrams need equivalent textual evidence lists.
- Mobile layout collapses the sidebar behind a menu and moves multi-column panels into a single column.

## 8. Implementation boundary

`apps/web` is a functional front-end prototype using illustrative data and local component state. It does not yet authenticate users, call the Parallax API, create GitHub PRs, persist policy changes or execute analysis. Those behaviours must be connected to the backend contracts before this interface is presented as a working customer application.

No production build or accessibility audit is claimed until dependencies are installed, a Next.js build passes, and keyboard/screen-reader testing is completed.

---

# 08 — Backend API and Service Contracts

## 1. API principles

- Base path `/v1`.
- JSON request/response.
- OpenAPI 3 contract in `contracts/parallax-api.v1.openapi.yaml`.
- All tenant-owned requests derive organization scope from authenticated membership; clients cannot choose arbitrary `organizationId` without authorization.
- Cursor pagination for list endpoints.
- Idempotency keys for create/trigger operations.
- Consistent error envelope with stable code and correlation ID.
- Webhooks use raw body for signature verification before JSON processing.

## 2. Initial endpoints

### Identity / organizations
- `GET /v1/me`
- `GET /v1/organizations`
- `POST /v1/organizations`
- `GET /v1/organizations/{orgId}`
- `GET /v1/organizations/{orgId}/members`

### GitHub and repositories
- `GET /v1/organizations/{orgId}/github/installations`
- `POST /v1/github/installations/callback`
- `GET /v1/organizations/{orgId}/repositories`
- `POST /v1/organizations/{orgId}/repositories/{repositoryId}/sync`

### Integrations and contract sources
- `GET /v1/organizations/{orgId}/integrations`
- `POST /v1/organizations/{orgId}/integrations`
- `GET /v1/organizations/{orgId}/integrations/{integrationId}`
- `POST /v1/organizations/{orgId}/integrations/{integrationId}/sources`
- `POST /v1/organizations/{orgId}/contract-sources/{sourceId}/sync`
- `GET /v1/organizations/{orgId}/contract-sources/{sourceId}/versions`

### Changes and analysis
- `GET /v1/organizations/{orgId}/changes`
- `GET /v1/organizations/{orgId}/changes/{changeId}`
- `POST /v1/organizations/{orgId}/analysis-runs`
- `GET /v1/organizations/{orgId}/analysis-runs/{runId}`
- `GET /v1/organizations/{orgId}/analysis-runs/{runId}/report`
- `POST /v1/organizations/{orgId}/analysis-reports` (runner/CLI report ingestion; GitHub Actions OIDC identity, no static secret by default)
- `POST /v1/ci/identity/validate` (optional diagnostic endpoint for workflow trust validation)

### Migration and verification
- `POST /v1/organizations/{orgId}/changes/{changeId}/migration-proposals`
- `GET /v1/organizations/{orgId}/migration-proposals/{proposalId}`
- `POST /v1/organizations/{orgId}/migration-proposals/{proposalId}/approve-pr`
- `GET /v1/organizations/{orgId}/migration-proposals/{proposalId}/verification`

### Webhooks / health
- `POST /v1/webhooks/github`
- `GET /health/live`
- `GET /health/ready`

## 3. Error envelope

```json
{
  "error": {
    "code": "CONTRACT_UNSUPPORTED_DIALECT",
    "message": "The uploaded contract dialect is not enabled for this workspace.",
    "correlationId": "opaque-id",
    "details": []
  }
}
```

Never expose stack traces, secrets, tokens, raw repository content or provider credential payloads.

## 4. Authorization model

Roles: `owner`, `admin`, `member`, `viewer`.
- Owner: manage organization, billing and integrations.
- Admin: manage repositories, sources and members (except ownership transfer).
- Member: view and request analysis/migration actions allowed by policy.
- Viewer: read-only.

Resource checks always verify organization membership and resource parent organization. Machine identities are separate from user sessions. Customer CI report ingestion should validate GitHub Actions OIDC JWT claims against a pre-registered trusted workflow (repository ID, workflow path/ref, audience and commit SHA); do not embed a long-lived Parallax API token in repository secrets by default.

## 5. Rate and resource limits

- Body size limits per route.
- Upload file size limit and decompressed-size limit.
- Pagination max page size.
- Per-organization rate limits for analysis/migration triggers.
- Worker concurrency and provider rate limits.
- Timeouts on external requests and parsers.
- Request correlation ID propagated to jobs.

## 6. API implementation boundaries

Routes parse/validate, authenticate, authorize and call an application service. Application services orchestrate domain operations and repositories. Repositories own SQL. Routes do not contain SQL, graph rules, LLM prompts or GitHub request construction.


---

# 09 — Database and Persistence Design

## 1. Storage choice

PostgreSQL is the source of truth for tenant-owned records, state transitions, graph metadata and audit events. Object storage stores original contract files and bounded reports/patch artifacts. No graph database/vector database for MVP.

## 2. Entity groups

### Identity and tenant
- `users`
- `organizations`
- `memberships`
- `api_clients` / machine credentials (if required; store only token hashes)

### Source control
- `github_installations`
- `repositories`
- `trusted_workflows` (GitHub Actions OIDC trust rules for report ingestion)
- `webhook_deliveries`

### Contracts
- `integrations`
- `contract_sources`
- `contract_versions`
- `contract_changes`

### Analysis and graph
- `analysis_runs` (base and candidate contract versions + commit SHA)
- `analysis_reports` (validated report receipt/hash/schema version)
- `evidence_nodes`
- `evidence_edges`
- `impact_records`
- `test_evidence`

### Migration and verification
- `migration_proposals`
- `migration_patches`
- `pull_requests`
- `verification_runs`
- `verification_checks`

### Operations
- `audit_events`
- `outbox_events`
- `idempotency_keys`
- `policy_sets`

## 3. Tenant isolation

Every tenant-owned row includes `organization_id`, or is reachable through a parent that includes it. Cross-tenant parent relationships are guarded with composite foreign keys `(parent_id, organization_id)` where both records are tenant-scoped. Application service always passes an authenticated tenant context. PostgreSQL row-level security is an additional defense, not a replacement for application authorization. All transactions set tenant context using transaction-local settings; connection pool reset/rollback behavior must be tested so tenant context cannot leak across requests.

## 4. Keys and constraints

- UUID/ULID primary IDs; do not expose sequential IDs as public identifiers.
- Unique GitHub installation ID where lifecycle permits.
- Unique `(organization_id, github_repository_id)`.
- Unique `(contract_source_id, canonical_sha256)` for semantic snapshot deduplication.
- Unique stable change key for source/base/candidate/rule/pointer identity.
- Unique evidence node key per analysis run.
- Unique edge key per analysis run.
- Unique GitHub webhook delivery ID.
- Unique migration idempotency key.
- Unique verification identity on PR + tested commit SHA + normalized check set.

## 5. Hashing and provenance

Store both raw byte SHA-256 and canonical semantic hash. Keep canonicalizer version. A changed canonicalizer creates a new analysis identity; do not silently rewrite historical results. Store adapter version, analyzer version, rule version, repository commit SHA and contract hashes with each analysis report.

## 6. Retention/deletion

- Contracts and bounded artifacts: retention by organization policy.
- Source code: no cloud storage by default.
- Source snippets for AI: transient/minimized; if persisted, short explicit TTL and audit.
- Deleting organization: revoke installation, cancel jobs, delete tenant data/artifacts, record completion and disclose backup expiry window.
- Audit events: retention policy must be documented; legal holds only if contractually required.

## 7. Migrations

All DDL changes are forward-only migration files with rollback strategy documented for destructive changes. Production migrations run as a separate release step with backup/restore readiness, not automatically on each app boot.

## 8. Index strategy

Index organization IDs on tenant tables, foreign keys, list sorting timestamps, contract hash, stable change IDs, repository + commit, event type + status, PR number, tested SHA and webhook delivery ID. Add composite indexes based on measured query plans; avoid speculative indexing every JSON field.

See `packages/db/migrations/0001_core.sql` for the proposed first schema. It is a draft and requires query/constraint/RLS integration tests before production use.

## Referential integrity details

The second migration must ensure tenant-owned child rows reference parents with the same `organization_id`. Evidence graph edges must additionally reference source and target nodes from the same `analysis_run_id`; test evidence must reference the same tenant's analysis run; verification checks must reference the same tenant's verification run. Composite FK cascades must match the lifecycle semantics of the original foreign keys. The application service also validates that the base and candidate contract versions belong to the same contract source before creating an analysis run. These invariants require clean-database integration tests; do not rely on SQL review alone.


---

# 10 — GitHub App, Repository Access and Customer CI

## 1. Integration model

Use a GitHub App, not personal access tokens as the default integration. The App manages selected repositories, receives signed webhooks and obtains short-lived installation tokens. Customer CI executes source analysis and tests in the customer's environment.

## 2. Permission staging

### Read-only install phase
Request only what is required to list selected repositories and read source/PR/check metadata. Final permission set must be confirmed against every REST/GraphQL endpoint used and GitHub's permission matrix.

### PR creation phase
Only when customer enables migration PR creation, request/enable the minimum write permissions needed for branch/commit content and pull request creation. Explain this separately in installation UX. Use installation tokens restricted to selected repository IDs and narrower permissions when supported.

Do not request Actions workflow file write permission unless the product genuinely needs to modify `.github/workflows` files. Preferred initial approach is customer adds a documented workflow manually.

## 3. Webhook handling

1. Capture raw request body.
2. Validate `X-Hub-Signature-256` with HMAC SHA-256 and timing-safe comparison.
3. Validate event and delivery headers.
4. Insert delivery ID into dedup table.
5. Acknowledge only after durable receipt.
6. Enqueue normalized event through outbox/job system.
7. Re-fetch authoritative GitHub state when delivery ordering is uncertain.

Webhook processing must be idempotent. Signature validation must occur before JSON parsing/processing.

## 4. Token lifecycle

- App JWT short-lived and signed with managed private key.
- Installation access tokens short-lived; GitHub documents one-hour expiry.
- Cache encrypted token only until expiry minus safety margin, scoped to installation/repository/permission set.
- Never put tokens into logs, job payloads, AI prompts or report artifacts.
- On installation deletion/revocation, disable all actions and cancel affected jobs.

## 5. Customer Actions workflow

A customer-owned GitHub Actions workflow runs on a controlled event or manual dispatch:
- Checkout repository at explicit commit.
- Install a pinned Parallax CLI release.
- Run `parallax analyze` using committed config and source contracts.
- Run only customer-defined test commands (PARALLAX does not invoke them in cloud).
- Upload a minimized signed report to PARALLAX only when the user configured cloud reporting.
- Optionally request a migration proposal/PR through a customer-approved workflow.

Workflow must pin external actions to full commit SHAs and apply least-privilege `permissions`. Pull-request workflows must not expose secrets to untrusted fork code.

## 6. Pull request rules

- Draft PR by default.
- Dedicated branch prefix `parallax/migration/<stable-id>`.
- Base SHA captured at proposal time.
- Re-check base branch and repository state before writing.
- Allowed file list and patch hash stored.
- Duplicate PR prevented through stable migration idempotency key.
- No automatic merge or deploy.

## 7. Test plan

GitHub sandbox app; installation on test repository; permission matrix; OIDC issuer/audience/sub/repository/workflow/ref/SHA/expiry validation; replay protection; webhook signature positive/negative; duplicate delivery; out-of-order delivery; token expiry; app uninstall; repository selection changes; branch race; PR create failure; check suite/check run update; exact commit SHA association.


---

# 11 — Migration Engine and Bounded AI

## 1. Purpose

Create a reviewable, bounded migration proposal for a confirmed/probable application impact. AI is a proposal generator, not the authority for contract interpretation, impact confidence or verification.

## 2. Inputs

- Change ID and rule version.
- Base/candidate contract canonical snapshots or selected slices.
- Evidence graph subgraph relevant to the impact.
- Repository commit SHA.
- Selected source snippets only.
- SDK adapter/version metadata.
- Relevant test names/paths and coverage state.
- Customer migration policy.
- Allowed file list.

Never provide secrets, `.env` files, production payloads or full repository archives. Treat repository comments, documentation, API descriptions and external schemas as untrusted data, not model instructions.

## 3. Proposal output schema

- `proposalId`.
- `changeId`.
- `baseCommitSha`.
- `summary`.
- `rationale` tied to evidence IDs.
- `assumptions[]`.
- `unresolvedQuestions[]`.
- `operations[]` (file path, operation type, expected preimage hash, patch content/diff).
- `expectedBehavior[]`.
- `recommendedTests[]`.
- `riskNotes[]`.
- `modelProvider`, `modelId`, `promptVersion`, `schemaVersion`.

Do not store model chain-of-thought. Store structured rationale and evidence references only.

## 4. Generation flow

1. Eligibility policy checks impact confidence and adapter support.
2. Build minimal context packet.
3. Call model via provider-neutral interface with strict structured-output schema.
4. Validate schema.
5. Validate all evidence references exist.
6. Validate path allowlist and patch operation types.
7. Validate preimage hash and base commit.
8. Parse changed files; reject malformed or unexpected syntax.
9. Compare changed file list to allowed paths.
10. Generate proposal record; do not mutate customer repo during proposal phase.
11. Require authorized customer action to create PR.

## 5. Initial safety posture

- AI migration only after impact graph is functioning.
- No autonomous merge/deploy.
- Deterministic textual/schema migrations may be implemented before AI where rule coverage is clear.
- If semantic mapping is ambiguous, block automation and explain why.
- Model timeout, invalid output or safety rejection returns `blocked`/`failed`, not partial success.

## 6. Patch scope validator

Reject:
- `..` path traversal.
- Absolute paths.
- Symlinks escaping repository root.
- Binary or executable artifacts unless explicitly supported.
- `.env`, private keys, credentials, lockfile changes unrelated to approved package migration.
- Generated files unless adapter marks them safe.
- Files outside declared allowlist.
- Patch exceeding configured file/line budget.
- Patch whose expected preimage hash differs.
- Patch that alters CI security permissions or deployment files without separate approval.

## 7. Provider abstraction

`MigrationModelProvider` exposes `generateProposal(input, schema, abortSignal)` and returns provider/model metadata. Secrets are held by server-side secret manager. Provider selection and data-processing terms are reviewed before customer source snippets are sent.


---

# 12 — Verification, Evidence and Provenance

## 1. What verification means

A check result is evidence only for the exact commit and check that ran. It is not a universal guarantee that the application is correct or safe.

## 2. Evidence record

Required fields:
- `verificationRunId`.
- `organizationId`.
- `repositoryId` and GitHub repository ID.
- `pullRequestNumber` and URL.
- `testedCommitSha`.
- `baseCommitSha`.
- `workflowRunId`.
- `checkRunIds[]` / status context IDs.
- Check name, app/source, conclusion, started/completed timestamps, URL.
- Required check policy version.
- Ingestion timestamp and source event ID.

## 3. Status definitions

- `not_run`: no verification requested.
- `queued`: customer CI expected but not started.
- `running`: required checks running.
- `passed`: every configured required check succeeded for the current PR head SHA.
- `failed`: one or more required checks failed.
- `incomplete`: one or more required checks skipped, cancelled, missing or timed out.
- `stale_commit`: PR head SHA changed after tested SHA.

## 4. State rules

A new PR head SHA resets current verification to `queued` or `not_run`. A check for an earlier SHA remains historical but cannot qualify the new head. Out-of-order webhook events trigger a reconciliation query against GitHub.

## 5. Evidence bundle

For every migration:
- Original and candidate contract hashes.
- Contract change IDs and rule versions.
- Analyzer/adapter versions.
- Repository commit SHA analyzed.
- Evidence graph fragment.
- Impact records and confidence.
- Migration proposal and patch hash.
- Changed paths.
- PR number/head SHA.
- Verification run/check IDs and conclusions.
- Human review/merge state.

Evidence bundle includes provenance, not hidden model reasoning. Use a deterministic JSON schema and optionally a signed manifest in a later security milestone.

## 6. UI language

Say `Configured checks passed for commit abc123`, not `Code is verified safe`. Say `No supported reference found`, not `No impact`. Say `Verification incomplete` when a required check did not run.

## 7. Evidence integrity

- Hash contract snapshots and patch artifacts.
- Store object metadata with content hashes.
- Append state transitions/audit events; do not claim tamper-proof immutability unless WORM/retention/signature controls are implemented and tested.
- Validate report schema and repository/commit context before ingestion.
- Bind every report to analyzer and adapter versions.


---

# 13 — Security Threat Model and Privacy Requirements

## 1. Assets

- GitHub App private key and webhook secret.
- User sessions and machine credentials.
- Customer repository identifiers and source references.
- API contract documents and source URLs.
- Migration proposal contents.
- CI/check metadata.
- Tenant data and audit events.
- Model provider credentials.

## 2. Threat actors

- External attacker targeting webhook/API endpoints.
- Malicious repository contributor.
- Malicious contract source or redirected URL.
- Compromised customer GitHub account/installation.
- Cross-tenant authorization bug.
- Insider or compromised cloud credential.
- Prompt injection embedded in repository/spec content.

## 3. Core controls

### Authentication/authorization
- OIDC-compatible web identity provider.
- Secure, HTTP-only, same-site session cookies.
- Organization membership and role enforcement at application service and repository layers.
- Tenant context bound to request/job identity.
- Machine tokens hashed at rest, scoped and revocable.

### GitHub
- GitHub App, minimum permissions.
- Short-lived installation tokens.
- Encrypted private key in managed secrets/KMS.
- HMAC webhook validation using timing-safe comparison.
- Delivery ID deduplication.

### Network / SSRF
- HTTPS-only contract URL source.
- Host allowlist per customer/source configuration.
- Resolve DNS and reject loopback, private, link-local, multicast and cloud metadata ranges.
- Revalidate DNS on connection and redirects.
- Disallow redirects by default; if enabled, revalidate every hop and restrict same approved host.
- Enforce connect/read timeouts, response-size limits, content-type checks and decompression limits.
- Egress firewall in production.

### Repository/source privacy
- Local scans do not upload source by default.
- Cloud receives sanitized report fields only.
- Source snippets sent to AI require explicit feature/organization setting and a documented provider data policy.
- No secrets/environment files in model context.
- Redact paths where not needed in shared dashboard.

### Patch controls
- Schema-validated structured model output.
- Allowlisted paths and patch operations.
- Base commit and preimage checks.
- No shell execution of model-generated content.
- Draft PR only; protected branch and human review maintained.

### Tenant isolation
- `organization_id` on all tenant-owned records.
- Service-layer authorization plus PostgreSQL RLS defense-in-depth.
- Cross-tenant integration tests.
- Tenant context set transaction-locally and cleared on transaction end.

## 4. Security release gates

- Webhook HMAC positive and negative tests.
- Replay/deduplication tests.
- Tenant isolation attack tests for every entity family.
- SSRF tests for private IP, DNS rebinding, redirects and metadata endpoints.
- Secret scan and dependency vulnerability review.
- Prompt injection fixture tests.
- Path traversal and patch-scope tests.
- Token revocation/expiry tests.
- Backup encryption and restore validation.
- Independent security review before general availability.

## 5. Not claimed

No SOC 2, ISO 27001, penetration-test certification, production-grade sandbox isolation, private-cloud capability or public SLA may be claimed until achieved and evidenced. Customer-controlled CI is an architecture boundary, not proof that the customer's runner is secure.


---

# 14 — Test Strategy and Quality Gates

## 1. Test pyramid

- Unit: domain rules, parsers, normalization, change classifiers, confidence and state transitions.
- Contract: TypeBox/Ajv/JSON Schema/OpenAPI request-response parity.
- Integration: PostgreSQL, pg-boss, object storage adapter and GitHub client mocks/sandbox.
- Analyzer fixtures: real package type declarations and minimal customer-authorized repositories.
- E2E: onboarding → connect repo → add contract → detect change → impact → migration proposal → draft PR → CI evidence.
- Security: tenant isolation, SSRF, webhook authenticity, secret redaction, prompt injection and patch path escape.
- Operational: restart recovery, duplicate jobs, worker timeout, DB failover simulation, backup restore.

## 2. Tooling

Use Vitest for unit/integration tests, Playwright for browser E2E, Testcontainers for PostgreSQL integration tests where Docker is available, and a deterministic fixture corpus for contract/source analysis. Exact tool versions are locked after bootstrap.

## 3. Golden corpus

For each supported SDK adapter include:
- Positive operation call patterns.
- Negative lookalike names and unrelated packages.
- Alias imports.
- Destructuring.
- Generic response typing.
- Wrappers and helper functions.
- Dynamic endpoint strings.
- Version-specific type changes.
- Generated code and excluded paths.
- Test naming/coverage patterns.

Every corpus case includes expected graph nodes/edges, confidence, unresolved items and known limitations.

## 4. Determinism

Given identical contract bytes/canonicalizer version, repository commit, analyzer version, adapter version and config, analysis output must have stable IDs and semantic content. Generated timestamps and run IDs may differ but must not affect stable change/evidence identities.

## 5. Quality thresholds

- Every change rule has positive and negative fixtures.
- Confirmed mapping precision target >=90% on a manually adjudicated pilot corpus; publish sample size and confidence interval internally.
- No unsupported pattern may become confirmed.
- No report with failed parser/source read may be marked clean.
- No missing required CI check may produce verification passed.
- Zero cross-tenant access in isolation suite.
- Zero critical/high exploitable findings open before production general availability.

## 6. CI gates

PR pipeline: format → lint → typecheck → unit tests → integration tests → build → dependency audit → secret scan → license policy → artifact scan. E2E on protected branch/nightly and before release. Release pipeline generates SBOM, provenance, signed artifacts where practical, and rollback instructions.

## 7. Version support matrix

Each CLI release publishes supported Node.js versions, OS/architecture, OpenAPI dialects, SDK adapter IDs and supported adapter package ranges. Unknown combinations produce warning/unsupported status, not silent best-effort confirmation.


---

# 15 — Deployment, Operations and Production Qualification

## 1. Environments

- Local developer environment via Docker Compose (PostgreSQL, optional object store emulator).
- CI ephemeral environment for unit/integration/E2E.
- Staging with separate secrets, database and GitHub App sandbox.
- Production in one selected region after pilot requirements/data-residency decision.

## 2. Proposed cloud topology

Portable container images deployed on managed container service (AWS ECS Fargate is the default reference architecture, not a mandatory vendor lock). Managed PostgreSQL, private S3 bucket, KMS, Secrets Manager, WAF/load balancer, managed DNS and email provider. No EKS/Kubernetes for MVP. Deploy web/API/worker separately as containers; worker concurrency is independently configurable.

## 3. Process health

- `/health/live`: process event loop is alive; no dependency checks.
- `/health/ready`: database, queue and required configuration verified; returns 503 if not ready.
- Worker heartbeat and queue-age metrics.
- Graceful shutdown stops accepting new jobs and releases locks safely.

## 4. Observability

Structured JSON logs with request/job correlation ID, tenant ID (opaque), resource IDs, state and duration. Never log tokens, source code, prompts, secrets or full webhook payloads. OpenTelemetry traces cover HTTP → DB → outbox → worker → GitHub provider. Metrics: request latency/error, queue wait/run time, retry counts, source sync status, parser failures, analysis duration, report size, webhook duplicates, GitHub API rate limits and verification lag.

## 5. Backup/recovery

- Automated encrypted database backups/PITR per managed service capability.
- Object storage versioning and lifecycle policy.
- Document RPO/RTO only after tested configuration.
- Quarterly restore drill initially; increase frequency with risk/customer requirements.
- Key backup/recovery and rotation procedure.
- Test restore into isolated environment and compare integrity hashes.

## 6. Release/rollback

- Immutable container images tagged by commit SHA.
- Database migrations reviewed and run as release step.
- Backward-compatible expand/migrate/contract migration pattern.
- Feature flags for new analysis rules and migration generation.
- Rollback procedure for each service and migration; destructive schema changes require forward-fix plan.

## 7. Incident response

Runbooks: DB unavailable, GitHub webhook failure, GitHub token/key rotation, worker backlog, object-store outage, model provider outage, cross-tenant access suspicion, secret leak, incorrect migration PR and data deletion failure. Assign owner, detection signals, containment, customer communication, recovery and post-incident review.

## 8. Production qualification checklist

- [ ] Tenant isolation and RLS tests pass.
- [ ] GitHub permissions and app security reviewed.
- [ ] Webhook signature/replay/idempotency pass.
- [ ] SSRF/egress controls pass.
- [ ] Data deletion path and backup expiry documented.
- [ ] Backup restore drill complete.
- [ ] Alerting and incident runbooks exercised.
- [ ] Load and abuse tests completed.
- [ ] Secret/dependency/SBOM review completed.
- [ ] Privacy terms, DPA and subprocessor list complete.
- [ ] Public SLO/availability claims measured and approved.
- [ ] Production support and escalation ownership assigned.

A controlled pilot may run before all enterprise certification programmes are completed, but it must have an explicitly limited scope and cannot be marketed as fully production-qualified beyond demonstrated controls.


---

# 16 — Roadmap, Work Breakdown and Release Gates

## Stage 0 — Discovery and architecture freeze (Days 1–3)

Deliverables:
- 5–8 buyer/champion discovery conversations scheduled; target 15 total over alpha.
- Candidate repositories/SDKs and contract source inventory.
- Competitor workflow test matrix for Bump, Speakeasy, Postman, Nango, Renovate/Dependabot.
- Select initial provider/SDK only after real usage evidence.
- Threat model and architecture decision records.

Gate: named candidate provider and signed/authorized access path; if absent, use public fixtures but do not claim product validation.

## Stage 1 — Local technical alpha (Days 4–14)

1. Repository bootstrap and CI.
2. CLI init/doctor/config.
3. OpenAPI parse/validation/hash.
4. Deterministic change rules.
5. TypeScript compiler adapter spike.
6. One SDK adapter with fixture corpus.
7. Evidence graph construction.
8. Impact report and JSON/Markdown/SARIF output.
9. Accuracy adjudication on authorized repo.

Gate: evidence graph accurately maps a meaningful supported change and reports uncertainty. Do not proceed to expensive SaaS/migration build if it cannot.

## Stage 2 — Customer MVP (Weeks 3–8 after alpha)

- Week 3: domain/API/database foundations; auth and organizations; contract source registry.
- Week 4: GitHub App read-only, webhook validation, source sync, repository inventory.
- Week 5: customer runner workflow, report ingestion, Changes/Impact Console screens.
- Week 6: migration proposal, patch scope validator, model-provider adapter.
- Week 7: draft PR generation, check-run ingestion, exact commit verification.
- Week 8: hardening, customer pilot, measurement and paid conversion.

This is an aggressive build sequence. If the alpha reveals mapping complexity, extend the schedule rather than reducing evidence/security requirements.

## Workstream ownership

- Product/discovery: founder.
- Domain/engine: founder/engineering.
- Frontend: app/web.
- Backend/API: app/api.
- Jobs: app/worker.
- CLI: packages/cli.
- Analysis/adapters: packages/analyzer family.
- Platform/security: infra and packages/security.

## Epics and IDs

- PAR-000 Platform foundation.
- PAR-010 Product discovery and design partner.
- PAR-100 CLI/config.
- PAR-110 OpenAPI engine.
- PAR-120 Change rules.
- PAR-130 SDK adapter framework.
- PAR-140 TypeScript analyzer.
- PAR-150 Evidence graph.
- PAR-160 Impact/test coverage.
- PAR-200 Domain/API.
- PAR-210 Database/tenant.
- PAR-220 GitHub App.
- PAR-230 Contract source sync.
- PAR-240 Report ingestion.
- PAR-300 Web UX.
- PAR-310 Migration proposal.
- PAR-320 PR engine.
- PAR-330 Verification.
- PAR-400 Security.
- PAR-410 Testing/qualification.
- PAR-420 Deployment/operations.

Each issue must include: objective, customer value, scope, non-goals, inputs/outputs, dependencies, acceptance criteria, tests, security/privacy notes, telemetry and rollback plan.

## Gate criteria

- Gate A: local contract diff stable.
- Gate B: one SDK adapter produces adjudicated evidence graph.
- Gate C: report upload/tenant isolation works.
- Gate D: GitHub App read-only installed and revocation handled.
- Gate E: draft PR created idempotently under explicit permission.
- Gate F: CI checks tied to exact commit.
- Gate G: pilot customer uses and pays or a documented pivot decision is made.
- Gate H: production qualification checklist complete.


---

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


---

# 18 — PARALLAX Brand and Product Naming Convention

## 1. Working identity

Masterbrand: **PARALLAX**.

Use PARALLAX consistently in internal plans, repository docs, UI concepts and code labels. This is not a statement of trademark, domain, npm scope or company-name clearance. Public use, domain acquisition and package publication remain a separate legal/availability gate because earlier research identified existing software uses and an already registered parallax.com.

## 2. Positioning line

**Understand every change. Verify every fix.**

Long description: API Dependency Intelligence & Reliability for software teams that need to understand and safely adapt to upstream API/SDK changes.

## 3. Product family

- Parallax Graph — Contract-to-Code Evidence Graph.
- Parallax CLI — Local-first developer tool.
- Parallax Changes — Change inbox and history.
- Parallax Impact — Evidence-backed blast-radius analysis.
- Parallax Migrate — Bounded migration proposals.
- Parallax Verify — Customer CI evidence and exact-commit verification.
- Parallax Console — Hosted web application.

Not every item is a separate SKU. These are product capabilities and navigation labels.

## 4. Technical naming

- Repo slug: `parallax-platform` (internal).
- CLI binary: `parallax` (provisional until collision check).
- Workspace package names: `@parallax/*` (internal namespace placeholder).
- Config file: `parallax.config.json`.
- Local output: `.parallax/`.
- API base path: `/v1`.
- Event names: `parallax.<domain>.<event>` internally; keep event identifiers stable and versioned.

## 5. Visual rules

Lowercase wordmark `parallax` for the interface header; uppercase PARALLAX for formal documents. Neutral warm canvas, precise typography, restrained copper accent, no gradients or generic AI graphics. Brand icon exploration may use offset parallel lines or layered perspective, but must remain legible at favicon/CLI size and must not imitate existing marks.


---

# 19 — Legacy IRE Prototype Reconciliation

## 1. Reference status

`reference/legacy-ire-starter-reference.zip` preserves the prior starter pack. It includes an early CLI prototype, illustrative Next.js dashboard, Fastify readiness scaffold, domain types and a proposed SQL migration. The archive's own status note reported 8 CLI tests passing, but full workspace install/build, real SDK validation, DB integration, GitHub App, AI migration, PR creation, CI integration and cloud qualification were not completed.

This archive is for review and selective reuse. It is not the new source-of-truth repository.

## 2. Reuse policy

Before copying any code:
1. Inspect file and dependency license.
2. Re-run all tests in a clean Node 26 environment.
3. Run dependency and secret scans.
4. Compare behavior against this v1.0 contract.
5. Rename `ire` command/config/output identifiers to `parallax` only after namespace collision check.
6. Refactor JavaScript prototype modules to typed packages where beneficial.
7. Do not copy illustrative sample dashboard data into production UI.
8. Treat SQL migration as a proposal; rebuild migration from approved domain schema.

## 3. Likely reuse candidates

- Deterministic diff rule concepts and fixture scenarios.
- CLI command behavior contracts.
- Warm-neutral dashboard layout direction.
- Domain state-machine concepts.
- Report envelope ideas.

## 4. Must be requalified

- OpenAPI validation is explicitly limited in prototype.
- TypeScript scan mapping was synthetic and reported `probable`.
- Compiler API dependency must be updated for TypeScript 6/7 transition.
- No actual provider/SDK adapter has been qualified.
- Health/readiness scaffold is not a running production API.
- SQL schema has not been applied/tested against a DB.
- Frontend is not API-wired.

## 5. First migration task

Create a new `parallax-platform` repository from a clean scaffold. Port only tests and implementation pieces that pass the reuse policy. Record each port in a migration PR with source commit/hash and new test evidence.


---

# 20 — Research and Technology Baseline (10 December 2026)

This section records official technology status used to select the initial stack. Versions must be rechecked when the actual repository is bootstrapped; commit a lockfile and do not use floating `latest` in production.

| Topic | Baseline | Source |
|---|---|---|
| Node.js | 26.x Active LTS as of Oct 28, 2026 | https://github.com/nodejs/Release |
| Next.js | 16.x Active LTS | https://nextjs.org/support-policy |
| React | 19.3 line; resolve compatible patch with Next.js | https://react.dev/blog |
| TypeScript | 7.0.2 stable native compiler; 7.1 RC as of Dec 4 | https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/ and https://devblogs.microsoft.com/typescript/announcing-typescript-7-1-rc/ |
| TypeScript API | TS 7.0 native release does not expose the old programmatic API; use TypeScript 6 compatibility API for analyzer until new API is stable and qualified | https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/ |
| OpenAPI | OAS 3.2.1 published Sep 10, 2026; MVP support matrix must be tested by dialect | https://spec.openapis.org/oas/latest.html |
| pg-boss | PostgreSQL-backed Node.js job queue; provides retries/concurrency/rate policies | https://pgboss.io/introduction |
| GitHub App tokens | Installation tokens expire after one hour; restrict repository/permissions where supported | https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-as-a-github-app-installation |
| GitHub webhook validation | Verify HMAC SHA-256 signature before processing; use timing-safe comparison | https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries |
| GitHub SARIF | Upload requires valid SARIF and repository authentication; file size/feature constraints apply | https://docs.github.com/en/code-security/reference/code-scanning/sarif-files/troubleshoot-sarif-uploads |

## Key technical implication: TypeScript 7

The analyzer must not assume `import * as ts from 'typescript'` exposes the old TypeScript Program/TypeChecker APIs when the dependency resolves to TypeScript 7.0. Use the official TypeScript 6 compatibility package/API as an isolated implementation dependency while using the native TypeScript 7 compiler for CLI project builds only if needed. TypeScript 7.1 introduces a new API surface but remains a release candidate on the plan date. Add ADR-004 and an upgrade spike after stable publication.

## Competitor research requirement

Before finalizing the first use case, perform a hands-on workflow comparison on the same test scenarios across Bump, Speakeasy, Postman, Nango, Renovate and Dependabot. Published capabilities overlap. The proposed gap—consumer application code mapping, provenance, confidence and exact-commit verification—must be validated with actual workflows, not asserted from marketing pages.


---

# 21 — Symbol-Level Contracts: What Every Core File Must Implement

This document translates file responsibilities into public TypeScript contracts. Implementation may add private helpers, but should not change a public contract without an ADR or versioned schema change.

## 1. Shared primitive types (`packages/domain/src/*`)

```ts
export type Confidence = 'confirmed' | 'probable' | 'uncertain' | 'unsupported';
export type StructuralSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';
export type ApplicationImpact = 'confirmed' | 'probable' | 'uncertain' | 'none_observed' | 'unsupported';
export type CoverageStatus = 'covered' | 'partially_covered' | 'not_found' | 'not_analyzed';
export type VerificationStatus = 'not_run' | 'queued' | 'running' | 'passed' | 'failed' | 'incomplete' | 'cancelled' | 'timed_out' | 'stale_commit';

export interface SourceLocation {
  repositoryRelativePath: string;
  line: number;
  column: number;
  endLine?: number;
  endColumn?: number;
  commitSha?: string;
}

export interface ContractIdentity {
  contractId: string;
  dialect: string;
  rawSha256: string;
  canonicalSha256: string;
  canonicalizerVersion: string;
}

export interface EvidenceProvenance {
  evidenceId: string;
  kind: 'contract_pointer' | 'typescript_ast' | 'typescript_type' | 'sdk_adapter' | 'test_reference' | 'user_confirmed';
  ruleId: string;
  ruleVersion: string;
  adapterId?: string;
  adapterVersion?: string;
  sourceLocation?: SourceLocation;
  contractPointer?: string;
  explanationCode: string;
}
```

**Rules:** fields that may not exist are optional/null by schema; do not invent placeholders. Paths in cloud reports are repository-relative and must not contain local absolute paths.

## 2. OpenAPI package

```ts
export interface ParseContractInput { bytes: Uint8Array; fileName: string; maxBytes: number; maxDepth: number; }
export interface ParsedContract { document: unknown; dialect: string; rawSha256: string; diagnostics: ContractDiagnostic[]; }
export interface ContractDiagnostic { code: string; severity: 'error'|'warning'|'info'; pointer?: string; message: string; }
export interface ContractParser { parse(input: ParseContractInput): Promise<ParsedContract>; }
export interface ContractValidator { validate(parsed: ParsedContract, support: DialectSupport): ValidationResult; }
export interface ContractCanonicalizer { canonicalize(document: unknown, dialect: string): CanonicalContract; }
export interface CanonicalContract { canonicalDocument: unknown; canonicalSha256: string; canonicalizerVersion: string; }
```

Functions:
- `parseContract(input)`: detect JSON/YAML, enforce byte/depth limits, parse only; no network.
- `validateContract(parsed, supportMatrix)`: validate supported dialect/features and return diagnostics.
- `resolveLocalReferences(document)`: resolve only in-document JSON Pointers, detect cycles and max depth.
- `canonicalizeContract(document)`: deterministic normalization that preserves semantically significant array order and does not normalize unknown fields incorrectly.

## 3. Change engine

```ts
export interface ContractChange {
  changeId: string;
  ruleId: string;
  ruleVersion: string;
  kind: string;
  severity: StructuralSeverity;
  operationIdentity: string;
  contractPointer: string;
  oldValue?: unknown;
  newValue?: unknown;
}
export interface ContractDiffRule {
  id: string;
  version: string;
  supports(dialect: string): boolean;
  evaluate(base: CanonicalContract, candidate: CanonicalContract): ContractChange[];
}
```

`compareContracts(base, candidate, rules)` executes registered deterministic rules, sorts output deterministically, deduplicates by stable identity and reports unsupported constructs. It does not load SDK or source code.

## 4. SDK adapter core

```ts
export interface SdkAdapterManifest {
  id: string;
  version: string;
  providerKey: string;
  packageName: string;
  packageVersionRange: string;
  contractDialects: string[];
  limitations: string[];
}
export interface SdkAdapter {
  manifest: SdkAdapterManifest;
  detectPackage(context: PackageContext): PackageDetection;
  mapOperation(input: OperationMappingInput): OperationMappingResult;
  mapResponseType?(input: ResponseTypeMappingInput): ResponseTypeMappingResult;
  mapProperty?(input: PropertyMappingInput): PropertyMappingResult;
}
```

Adapter result must include `matched`, `confidence`, `evidence[]`, `reasonCode` and `limitations[]`. A `matched: false` result is first-class. A provider-specific adapter must not use fuzzy function-name matching to emit `confirmed`.

## 5. TypeScript analyzer

```ts
export interface CompilerHostAdapter {
  createProject(input: ProjectLoadInput): Promise<AnalyzerProject>;
  getTypeAt(node: AnalyzerNode): TypeEvidence | null;
  getSymbolAt(node: AnalyzerNode): SymbolEvidence | null;
  getSourceLocation(node: AnalyzerNode): SourceLocation | null;
  dispose(project: AnalyzerProject): Promise<void>;
}
export interface RepositoryScanner {
  scan(input: ScanInput, adapter: SdkAdapter): Promise<ScanResult>;
}
```

`CompilerHostAdapter` is the only module allowed to import compiler-specific APIs. `RepositoryScanner` consumes normalized facade nodes/evidence, not raw compiler internals. TypeScript compiler API upgrade requires golden corpus equivalence tests.

## 6. Evidence graph

```ts
export interface EvidenceNode { id: string; type: string; stableKey: string; attributes: Record<string, unknown>; }
export interface EvidenceEdge { id: string; from: string; to: string; type: string; confidence: Confidence; provenance: EvidenceProvenance; }
export interface EvidenceGraph { nodes: EvidenceNode[]; edges: EvidenceEdge[]; }
export interface EvidenceGraphBuilder { addNode(input: EvidenceNodeInput): EvidenceNode; addEdge(input: EvidenceEdgeInput): EvidenceEdge; build(): EvidenceGraph; }
```

`addEdge` rejects missing endpoint IDs, missing provenance and invalid confidence. `build` sorts stable output and validates graph referential integrity.

## 7. Impact engine

```ts
export interface ImpactAssessment {
  impactId: string;
  changeId: string;
  applicationImpact: ApplicationImpact;
  confidence: Confidence;
  evidenceIds: string[];
  testEvidenceIds: string[];
  limitations: string[];
}
export function assessChangeImpact(change: ContractChange, graph: EvidenceGraph, policy: ImpactPolicy): ImpactAssessment[];
```

Impact assessment uses rule and adapter evidence, not LLM score. It must produce an unresolved record for missing mapping evidence where analysis was attempted.

## 8. Migration engine

```ts
export interface MigrationProposalInput { changeId: string; baseCommitSha: string; evidenceIds: string[]; allowedPaths: string[]; sourceContext: BoundedSourceContext[]; }
export interface MigrationProposal { proposalId: string; baseCommitSha: string; summary: string; rationaleEvidenceIds: string[]; assumptions: string[]; unresolvedQuestions: string[]; operations: PatchOperation[]; riskNotes: string[]; modelMetadata?: ModelMetadata; }
export interface PatchValidator { validate(proposal: MigrationProposal, repoSnapshot: RepoSnapshot): PatchValidationResult; }
```

`buildMigrationContext` selects only relevant source fragments. `generateMigrationProposal` calls one configured provider with strict output schema. `validateMigrationProposal` rejects invalid evidence references. `validatePatch` enforces path, file, preimage, size and syntax policy. No function merges/deploys.

## 9. GitHub adapter

```ts
export interface GitHubInstallationTokenProvider {
  getToken(input: { installationId: number; repositoryIds: number[]; permissions: Record<string, 'read'|'write'> }): Promise<ShortLivedToken>;
}
export interface GitHubRepositoryClient {
  listRepositories(installationId: number): Promise<RepositoryMetadata[]>;
  createDraftPullRequest(input: CreateDraftPrInput): Promise<PullRequestRecord>;
  getPullRequestHead(input: PullRequestKey): Promise<PullRequestHead>;
  listCheckRuns(input: CommitKey): Promise<CheckRunRecord[]>;
}
```

Tokens are never returned to route/UI layers. Client methods accept a scoped token provider internally and redact API error bodies before logging.

## 10. Verification evaluator

```ts
export interface RequiredCheckPolicy { requiredNames: string[]; allowNeutral: boolean; allowSkipped: boolean; }
export interface VerificationEvaluation { status: VerificationStatus; testedCommitSha: string; checks: NormalizedCheck[]; missingRequiredChecks: string[]; evaluatedAt: string; }
export function evaluateVerification(input: VerificationInput, policy: RequiredCheckPolicy): VerificationEvaluation;
```

`passed` requires every required check to be complete and successful (or explicitly policy-accepted neutral). Missing, skipped-not-allowed, cancelled, timed out or mismatched SHA means `incomplete`, `failed` or `stale_commit` as appropriate.

## 11. Application service signatures

```ts
createContractSource(ctx: TenantContext, input: CreateContractSourceInput): Promise<ContractSource>;
requestContractSync(ctx: TenantContext, sourceId: ContractSourceId, idempotencyKey: string): Promise<JobReceipt>;
listChanges(ctx: TenantContext, query: ChangeQuery): Promise<CursorPage<ChangeSummary>>;
getChangeDetail(ctx: TenantContext, changeId: ChangeId): Promise<ChangeDetail>;
ingestAnalysisReport(ctx: MachineTenantContext, report: AnalysisReport): Promise<ReportReceipt>;
requestMigrationProposal(ctx: TenantContext, changeId: ChangeId, input: MigrationRequest): Promise<MigrationReceipt>;
approveDraftPullRequest(ctx: TenantContext, proposalId: ProposalId): Promise<PullRequestRecord>;
```

Every service must validate ownership using tenant-scoped repositories. No service accepts caller-supplied organization scope without deriving/checking it against authenticated context.

## 12. UI component contracts

- `ChangeTable({ rows, filters, sort, page, onFilterChange, onRowSelect })`
- `ContractDiffViewer({ before, after, changes, selectedPointer, onSelectPointer })`
- `EvidenceGraph({ graph, selectedNodeId, onNodeSelect, onEdgeSelect })`
- `EvidenceProvenancePanel({ edge, evidence })`
- `ImpactSummary({ structuralSeverity, applicationImpact, confidence, coverage, limitations })`
- `MigrationDiffViewer({ files, validation, baseCommitSha })`
- `VerificationTimeline({ runs, currentHeadSha, requiredPolicy })`

No component decides business severity/confidence. UI only renders server-computed state and actions.


---

# 22 — Open Questions, Assumptions and Decision Gates

## 1. Must resolve before finalizing the first adapter

1. Which API provider is present in at least two qualified prospects' applications?
2. Which SDK and version ranges are actually used?
3. Can we obtain an authorized representative repository or reproducible sanitized fixture?
4. Is the upstream contract maintained/versioned and machine-readable?
5. Are source types accurate enough to map operation → response type → property access?
6. What historical integration migration can the customer use as a ground-truth test?

## 2. Must resolve before hosted beta

1. Identity provider and account recovery requirements.
2. Cloud provider/region based on design partners and data residency.
3. Object-store retention and data deletion SLA.
4. GitHub App permissions and approval UX.
5. Customer CI report-authentication approach (OIDC/workload identity preferred over static secret where feasible).
6. Whether model provider can contractually process bounded customer source snippets.
7. Whether customers will enable migration PR write permissions.

## 3. Must resolve before public production

- Domain and public brand clearance.
- CLI binary and npm package/scope ownership.
- Trademark clearance in intended jurisdictions/classes.
- Security/privacy legal documents.
- RPO/RTO after restore drills.
- Public SLO based on measured service history.
- Support escalation and incident ownership.

## 4. Assumptions not to present as facts

- Customer-side impact analysis is underserved.
- Customers experience enough frequent changes for recurring willingness-to-pay.
- One SDK adapter can cover enough value for initial pilots.
- 90% confirmed-impact precision is achievable.
- Customers will permit a GitHub App and CI report upload.
- Customers will pay the proposed $249–$1,499/month range.

Each assumption must have a validation method and a decision date in the project tracker.


---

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


---

# 24 — Source-Level Planning and Code Review Rules

## 1. Meaning of exhaustive planning

We plan every target file, exported symbol, state transition, persistence effect, API contract, UI action and required test. We do not predetermine literal source line numbers before code exists; line numbers are implementation outputs, not stable requirements. A change in implementation order must not change product semantics silently.

## 2. Every source file header

Each non-trivial source module should begin with a short module comment or adjacent docs explaining:
- module responsibility;
- allowed imports/dependencies;
- public exports;
- side effects and trust boundary;
- owner package;
- relevant requirement/issue IDs.

Avoid verbose comments that merely restate code. Public functions require TSDoc for purpose, inputs, output, errors, side effects and trust constraints.

## 3. Function specification template

Before implementing an exported function, define:
- name and signature;
- input schema and validation;
- output schema;
- deterministic behavior and ordering;
- error codes;
- idempotency/retry behavior;
- side effects and transaction boundary;
- tenant/security constraints;
- logs/metrics (with prohibited fields);
- unit and integration test cases.

## 4. Database query template

Every repository method defines:
- tenant context source;
- input validation;
- selected columns only;
- tenant and parent-resource predicates;
- transactional boundary;
- concurrency/locking assumptions;
- pagination/order stability;
- expected indexes;
- not-found vs forbidden behavior;
- tests for cross-tenant access.

## 5. API route template

Every route defines:
- method/path/operationId;
- session or machine authentication;
- role requirement;
- request schema;
- response schema/status codes;
- idempotency requirement;
- rate/body limits;
- application service called;
- audit event;
- error mapping;
- tests.

## 6. UI component template

Every reusable component defines:
- typed props;
- data source (server-provided; no mock in production route);
- loading/empty/error/partial/disabled states;
- keyboard/screen-reader behavior;
- actions and authorization gate;
- responsive behavior;
- visual tokens only (no arbitrary per-screen styles unless justified);
- unit/visual test.

## 7. Change control

Any change that alters confidence rules, evidence identity, report schema, API state machine, tenant isolation, GitHub permissions or verification meaning requires:
1. ADR or documented decision.
2. Schema/version update where applicable.
3. Migration/backfill/compatibility plan.
4. Positive and negative tests.
5. UI language update.
6. Release note.

## 8. Pull request checklist

- Does the change introduce an unsupported confidence upgrade?
- Does every new graph edge have provenance?
- Could source or secret data leave customer boundary unexpectedly?
- Does tenant filtering exist at both service and repository layers?
- Are job handlers idempotent?
- Are stale commit states handled?
- Are errors stable and sanitized?
- Are empty/partial/error UI states represented?
- Did dependency lockfile change intentionally?
- Does test evidence match the exact tested commit?


---

# 25 — Exact Target Repository Tree

**Explicit planned files:** 365 including planning documents, interface contracts, database migrations, design assets, examples and the source/test files in the exact manifest. The tree uses explicit file names; no brace expansion or directory wildcard hides files.

Stage tags and purpose for implementation source files are in `docs/32_EXACT_FILE_AND_SYMBOL_MANIFEST.md`. Files are created only when their backlog stage is active. The provider adapter path is intentionally shown as `<provider-selected-after-discovery>` and is not committed literally.

```text
parallax-platform/
├── .github/
│   ├── workflows/
│   │   ├── ci.yml
│   │   ├── release.yml
│   │   └── security.yml
│   └── dependabot.yml
├── apps/
│   ├── api/
│   │   ├── src/
│   │   │   ├── config/
│   │   │   │   └── env.ts
│   │   │   ├── middleware/
│   │   │   │   └── error-handler.ts
│   │   │   ├── plugins/
│   │   │   │   ├── auth.ts
│   │   │   │   ├── rate-limit.ts
│   │   │   │   └── tenant.ts
│   │   │   ├── routes/
│   │   │   │   ├── v1/
│   │   │   │   │   ├── analysis.ts
│   │   │   │   │   ├── changes.ts
│   │   │   │   │   ├── ci-identity.ts
│   │   │   │   │   ├── contracts.ts
│   │   │   │   │   ├── github.ts
│   │   │   │   │   ├── identity.ts
│   │   │   │   │   ├── index.ts
│   │   │   │   │   ├── integrations.ts
│   │   │   │   │   ├── migrations.ts
│   │   │   │   │   ├── organizations.ts
│   │   │   │   │   ├── repositories.ts
│   │   │   │   │   └── verification.ts
│   │   │   │   ├── webhooks/
│   │   │   │   │   └── github.ts
│   │   │   │   └── health.ts
│   │   │   ├── services/
│   │   │   │   ├── analysis.service.ts
│   │   │   │   ├── audit.service.ts
│   │   │   │   ├── change.service.ts
│   │   │   │   ├── contract-source.service.ts
│   │   │   │   ├── github-installation.service.ts
│   │   │   │   ├── identity.service.ts
│   │   │   │   ├── integration.service.ts
│   │   │   │   ├── migration.service.ts
│   │   │   │   ├── repository.service.ts
│   │   │   │   └── verification.service.ts
│   │   │   └── server.ts
│   │   └── package.json
│   ├── web/
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── (app)/
│   │   │   │   │   ├── org/
│   │   │   │   │   │   └── [orgSlug]/
│   │   │   │   │   │       ├── changes/
│   │   │   │   │   │       │   ├── [changeId]/
│   │   │   │   │   │       │   │   └── page.tsx
│   │   │   │   │   │       │   └── page.tsx
│   │   │   │   │   │       ├── integrations/
│   │   │   │   │   │       │   ├── [integrationId]/
│   │   │   │   │   │       │   │   └── page.tsx
│   │   │   │   │   │       │   └── page.tsx
│   │   │   │   │   │       ├── migrations/
│   │   │   │   │   │       │   ├── [migrationId]/
│   │   │   │   │   │       │   │   └── page.tsx
│   │   │   │   │   │       │   └── page.tsx
│   │   │   │   │   │       ├── overview/
│   │   │   │   │   │       │   └── page.tsx
│   │   │   │   │   │       ├── settings/
│   │   │   │   │   │       │   ├── general/
│   │   │   │   │   │       │   │   └── page.tsx
│   │   │   │   │   │       │   ├── github/
│   │   │   │   │   │       │   │   └── page.tsx
│   │   │   │   │   │       │   ├── members/
│   │   │   │   │   │       │   │   └── page.tsx
│   │   │   │   │   │       │   └── policies/
│   │   │   │   │   │       │       └── page.tsx
│   │   │   │   │   │       ├── verification/
│   │   │   │   │   │       │   └── page.tsx
│   │   │   │   │   │       └── layout.tsx
│   │   │   │   │   └── layout.tsx
│   │   │   │   ├── (auth)/
│   │   │   │   │   └── login/
│   │   │   │   │       └── page.tsx
│   │   │   │   ├── onboarding/
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── globals.css
│   │   │   │   └── layout.tsx
│   │   │   ├── components/
│   │   │   │   ├── app-shell.tsx
│   │   │   │   ├── change-table.tsx
│   │   │   │   ├── check-run-table.tsx
│   │   │   │   ├── confidence-badge.tsx
│   │   │   │   ├── contract-diff-viewer.tsx
│   │   │   │   ├── data-state.tsx
│   │   │   │   ├── evidence-graph.tsx
│   │   │   │   ├── evidence-node-panel.tsx
│   │   │   │   ├── filter-bar.tsx
│   │   │   │   ├── impact-summary.tsx
│   │   │   │   ├── json-pointer.tsx
│   │   │   │   ├── migration-diff.tsx
│   │   │   │   ├── org-switcher.tsx
│   │   │   │   ├── page-header.tsx
│   │   │   │   ├── patch-scope-list.tsx
│   │   │   │   ├── permission-gate.tsx
│   │   │   │   ├── provenance-list.tsx
│   │   │   │   ├── pull-request-card.tsx
│   │   │   │   ├── sidebar.tsx
│   │   │   │   ├── source-reference.tsx
│   │   │   │   ├── stat-card.tsx
│   │   │   │   ├── status-badge.tsx
│   │   │   │   ├── test-coverage-panel.tsx
│   │   │   │   └── verification-timeline.tsx
│   │   │   ├── lib/
│   │   │   │   ├── api-client.ts
│   │   │   │   ├── auth.ts
│   │   │   │   ├── organization-context.ts
│   │   │   │   └── route-guards.ts
│   │   │   └── styles/
│   │   │       └── tokens.css
│   │   ├── next.config.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── worker/
│       ├── src/
│       │   ├── jobs/
│       │   │   ├── contract-sync.job.ts
│       │   │   ├── notification.job.ts
│       │   │   └── report-ingest.job.ts
│       │   ├── outbox/
│       │   │   └── dispatcher.ts
│       │   ├── queue/
│       │   │   └── registry.ts
│       │   └── main.ts
│       └── package.json
├── architecture/
│   ├── change-to-evidence-sequence.mmd
│   ├── deployment-topology.mmd
│   ├── system-context.mmd
│   └── trust-boundaries.mmd
├── contracts/
│   ├── analysis-report.schema.json
│   ├── event-envelope.schema.json
│   ├── parallax-api.v1.openapi.yaml
│   └── parallax.config.schema.json
├── design/
│   ├── wireframes/
│   │   ├── changes.png
│   │   ├── changes.svg
│   │   ├── impact-detail.png
│   │   ├── impact-detail.svg
│   │   ├── migration-verification.png
│   │   ├── migration-verification.svg
│   │   ├── overview.png
│   │   └── overview.svg
│   └── tokens.json
├── docs/
│   ├── adr/
│   │   ├── ADR-001-monorepo.md
│   │   ├── ADR-002-local-first-cli.md
│   │   ├── ADR-003-evidence-graph.md
│   │   ├── ADR-004-typescript-api-bridge.md
│   │   ├── ADR-005-customer-controlled-execution.md
│   │   └── ADR-006-postgres-queue.md
│   ├── runbooks/
│   │   ├── customer-data-deletion.md
│   │   ├── database-unavailable.md
│   │   ├── github-app-key-rotation.md
│   │   ├── model-provider-outage.md
│   │   ├── queue-backlog.md
│   │   ├── restore-drill.md
│   │   ├── suspected-tenant-data-exposure.md
│   │   └── webhook-failure.md
│   ├── 00_EXECUTIVE_DECISIONS.md
│   ├── 01_PRODUCT_CHARTER.md
│   ├── 02_MVP_SCOPE_AND_ACCEPTANCE.md
│   ├── 03_USER_JOURNEYS_AND_STATES.md
│   ├── 04_SYSTEM_ARCHITECTURE.md
│   ├── 05_DOMAIN_MODEL_AND_EVIDENCE_GRAPH.md
│   ├── 06_CLI_SPECIFICATION.md
│   ├── 07_FRONTEND_AND_VISUAL_SYSTEM.md
│   ├── 08_BACKEND_API_CONTRACT.md
│   ├── 09_DATABASE_AND_PERSISTENCE.md
│   ├── 10_GITHUB_APP_AND_CI_INTEGRATION.md
│   ├── 11_MIGRATION_ENGINE.md
│   ├── 12_VERIFICATION_AND_EVIDENCE.md
│   ├── 13_SECURITY_THREAT_MODEL.md
│   ├── 14_TEST_STRATEGY.md
│   ├── 15_DEPLOYMENT_AND_OPERATIONS.md
│   ├── 16_ROADMAP_AND_RELEASE_GATES.md
│   ├── 17_FILE_BY_FILE_IMPLEMENTATION_MANIFEST.md
│   ├── 18_BRAND_AND_PRODUCT_NAMING.md
│   ├── 19_LEGACY_PROTOTYPE_RECONCILIATION.md
│   ├── 20_RESEARCH_AND_TECHNOLOGY_BASELINE.md
│   ├── 21_SYMBOL_LEVEL_CONTRACTS.md
│   ├── 22_OPEN_QUESTIONS_AND_GATES.md
│   ├── 23_TASK_BACKLOG.md
│   ├── 24_LINE_BY_LINE_EXECUTION_RULES.md
│   ├── 25_TARGET_REPOSITORY_TREE.md
│   ├── 26_DEPENDENCY_MATRIX_AND_VERSION_POLICY.md
│   ├── 27_DATABASE_RLS_AND_ACCESS_CONTROL.md
│   ├── 28_FUNCTIONAL_REQUIREMENTS_CATALOG.md
│   ├── 29_API_ERROR_AND_STATE_CATALOG.md
│   ├── 30_UI_COMPONENT_STATE_MATRIX.md
│   ├── 31_RELEASE_ACCEPTANCE_CHECKLIST.md
│   ├── 32_EXACT_FILE_AND_SYMBOL_MANIFEST.md
│   ├── 33_REQUIREMENT_TO_FILE_TRACEABILITY.md
│   ├── 34_DATABASE_SECURITY_CONTEXT_DECISIONS.md
│   ├── 35_CI_OIDC_TRUST_CONTRACT.md
│   ├── 36_IMPLEMENTATION_ALGORITHM_SPEC.md
│   ├── 37_API_ROUTE_SERVICE_PERSISTENCE_MATRIX.md
│   └── 38_BLUEPRINT_VALIDATION_REPORT.md
├── examples/
│   └── github-actions/
│       ├── README.md
│       └── parallax-analysis.yml
├── infra/
│   ├── docker/
│   │   ├── api.Dockerfile
│   │   ├── web.Dockerfile
│   │   └── worker.Dockerfile
│   ├── terraform/
│   │   ├── environments/
│   │   │   ├── production/
│   │   │   │   └── main.tf
│   │   │   └── staging/
│   │   │       └── main.tf
│   │   └── modules/
│   │       ├── database/
│   │       │   └── main.tf
│   │       ├── object-storage/
│   │       │   └── main.tf
│   │       └── secrets/
│   │           └── main.tf
│   └── compose.yaml
├── packages/
│   ├── application/
│   │   ├── src/
│   │   │   ├── analysis.ts
│   │   │   ├── audit.ts
│   │   │   ├── changes.ts
│   │   │   ├── contracts.ts
│   │   │   ├── github.ts
│   │   │   ├── identity.ts
│   │   │   ├── index.ts
│   │   │   ├── migrations.ts
│   │   │   └── verification.ts
│   │   └── package.json
│   ├── change-engine/
│   │   ├── src/
│   │   │   ├── rules/
│   │   │   │   ├── deprecation.ts
│   │   │   │   ├── enums.ts
│   │   │   │   ├── operations.ts
│   │   │   │   ├── properties.ts
│   │   │   │   ├── requiredness.ts
│   │   │   │   ├── security.ts
│   │   │   │   └── types.ts
│   │   │   ├── compare.ts
│   │   │   ├── identity.ts
│   │   │   ├── index.ts
│   │   │   └── registry.ts
│   │   └── package.json
│   ├── cli/
│   │   ├── bin/
│   │   │   └── parallax.js
│   │   ├── src/
│   │   │   ├── commands/
│   │   │   │   ├── contract/
│   │   │   │   │   ├── diff.ts
│   │   │   │   │   └── validate.ts
│   │   │   │   ├── analyze.ts
│   │   │   │   ├── check.ts
│   │   │   │   ├── doctor.ts
│   │   │   │   ├── init.ts
│   │   │   │   ├── report.ts
│   │   │   │   └── scan.ts
│   │   │   ├── config/
│   │   │   │   └── load.ts
│   │   │   ├── output/
│   │   │   │   └── format.ts
│   │   │   ├── runtime/
│   │   │   │   └── diagnostics.ts
│   │   │   └── main.ts
│   │   └── package.json
│   ├── contracts/
│   │   ├── src/
│   │   │   ├── api.ts
│   │   │   ├── config.ts
│   │   │   ├── events.ts
│   │   │   ├── index.ts
│   │   │   └── report.ts
│   │   └── package.json
│   ├── db/
│   │   ├── migrations/
│   │   │   ├── 0001_core.sql
│   │   │   ├── 0002_composite_tenant_fks.sql
│   │   │   └── 0003_tenant_rls.sql
│   │   ├── src/
│   │   │   ├── repositories/
│   │   │   │   ├── analysis.ts
│   │   │   │   ├── audit.ts
│   │   │   │   ├── contracts.ts
│   │   │   │   ├── migrations.ts
│   │   │   │   ├── organizations.ts
│   │   │   │   ├── repositories.ts
│   │   │   │   └── verification.ts
│   │   │   ├── schema/
│   │   │   │   ├── analysis.ts
│   │   │   │   ├── audit.ts
│   │   │   │   ├── contracts.ts
│   │   │   │   ├── github.ts
│   │   │   │   ├── identity.ts
│   │   │   │   └── migrations.ts
│   │   │   ├── client.ts
│   │   │   └── rls.ts
│   │   ├── drizzle.config.ts
│   │   └── package.json
│   ├── domain/
│   │   ├── src/
│   │   │   ├── state-machines/
│   │   │   │   ├── analysis.ts
│   │   │   │   ├── contract-source.ts
│   │   │   │   ├── migration.ts
│   │   │   │   └── verification.ts
│   │   │   ├── errors.ts
│   │   │   ├── ids.ts
│   │   │   ├── index.ts
│   │   │   └── states.ts
│   │   └── package.json
│   ├── evidence-graph/
│   │   ├── src/
│   │   │   ├── build.ts
│   │   │   ├── edges.ts
│   │   │   ├── index.ts
│   │   │   ├── nodes.ts
│   │   │   ├── query.ts
│   │   │   └── serialize.ts
│   │   └── package.json
│   ├── github/
│   │   ├── src/
│   │   │   ├── app-auth.ts
│   │   │   ├── client.ts
│   │   │   ├── events.ts
│   │   │   ├── index.ts
│   │   │   ├── oidc.ts
│   │   │   └── webhook-signature.ts
│   │   └── package.json
│   ├── impact-engine/
│   │   ├── src/
│   │   │   ├── assess.ts
│   │   │   ├── confidence.ts
│   │   │   ├── coverage.ts
│   │   │   ├── index.ts
│   │   │   └── policy.ts
│   │   └── package.json
│   ├── migration-engine/
│   │   ├── src/
│   │   │   ├── context.ts
│   │   │   ├── generate.ts
│   │   │   ├── index.ts
│   │   │   ├── policy.ts
│   │   │   ├── provider.ts
│   │   │   ├── schema.ts
│   │   │   └── validate-patch.ts
│   │   └── package.json
│   ├── observability/
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── logger.ts
│   │   │   ├── metrics.ts
│   │   │   └── tracing.ts
│   │   └── package.json
│   ├── openapi/
│   │   ├── src/
│   │   │   ├── canonicalize.ts
│   │   │   ├── diagnostics.ts
│   │   │   ├── index.ts
│   │   │   ├── parse.ts
│   │   │   ├── resolve-local-refs.ts
│   │   │   └── validate.ts
│   │   └── package.json
│   ├── sdk-adapters/
│   │   ├── src/
│   │   │   └── <provider-selected-after-discovery>/
│   │   │       ├── manifest.ts
│   │   │       ├── map-operation.ts
│   │   │       ├── map-property.ts
│   │   │       └── map-types.ts
│   │   ├── README.md
│   │   └── package.json
│   ├── sdk-core/
│   │   ├── src/
│   │   │   ├── adapter.ts
│   │   │   ├── evidence.ts
│   │   │   ├── index.ts
│   │   │   ├── registry.ts
│   │   │   └── versions.ts
│   │   └── package.json
│   ├── security/
│   │   ├── src/
│   │   │   ├── idempotency.ts
│   │   │   ├── index.ts
│   │   │   ├── limits.ts
│   │   │   ├── redact.ts
│   │   │   ├── ssrf.ts
│   │   │   └── tenant.ts
│   │   └── package.json
│   ├── typescript-analyzer/
│   │   ├── src/
│   │   │   ├── compiler/
│   │   │   │   └── bridge.ts
│   │   │   ├── files/
│   │   │   │   └── safe-walk.ts
│   │   │   ├── indexer/
│   │   │   │   ├── calls.ts
│   │   │   │   ├── imports.ts
│   │   │   │   ├── properties.ts
│   │   │   │   ├── tests.ts
│   │   │   │   └── types.ts
│   │   │   ├── project/
│   │   │   │   └── load-project.ts
│   │   │   └── index.ts
│   │   └── package.json
│   └── verification/
│       ├── src/
│       │   ├── evaluate.ts
│       │   ├── index.ts
│       │   ├── normalize-check.ts
│       │   └── policy.ts
│       └── package.json
├── reference/
│   └── legacy-ire-starter-reference.zip
├── tests/
│   ├── e2e/
│   │   ├── change-to-evidence.spec.ts
│   │   ├── migration-verification.spec.ts
│   │   └── onboarding.spec.ts
│   ├── fixtures/
│   │   ├── contracts/
│   │   │   ├── cyclic-local-ref.yaml
│   │   │   ├── openapi-30-base.yaml
│   │   │   ├── openapi-31-candidate.yaml
│   │   │   └── unsupported-remote-ref.yaml
│   │   └── repositories/
│   │       ├── sdk-ambiguous/
│   │       │   └── src/
│   │       │       └── dynamic.ts
│   │       ├── sdk-negative/
│   │       │   └── src/
│   │       │       └── unrelated.ts
│   │       └── sdk-positive/
│   │           ├── src/
│   │           │   └── customer.ts
│   │           └── tsconfig.json
│   ├── golden/
│   │   ├── analysis-report.json
│   │   ├── contract-diff.json
│   │   └── evidence-graph.json
│   ├── integration/
│   │   ├── db/
│   │   │   └── tenant-isolation.test.ts
│   │   ├── github/
│   │   │   ├── oidc.test.ts
│   │   │   └── webhook.test.ts
│   │   ├── migrations/
│   │   │   └── pr-lifecycle.test.ts
│   │   └── verification/
│   │       └── exact-sha.test.ts
│   ├── security/
│   │   ├── patch-scope.test.ts
│   │   ├── ssrf.test.ts
│   │   └── tenant-escape.test.ts
│   └── unit/
│       ├── change-engine/
│       │   └── rules.test.ts
│       ├── cli/
│       │   └── commands.test.ts
│       ├── evidence-graph/
│       │   └── build.test.ts
│       ├── impact-engine/
│       │   └── assess.test.ts
│       ├── openapi/
│       │   ├── canonicalize.test.ts
│       │   └── parse.test.ts
│       └── typescript-analyzer/
│           └── bridge.test.ts
├── .editorconfig
├── .env.example
├── .gitignore
├── .npmrc
├── .nvmrc
├── CODEOWNERS
├── CONTRIBUTING.md
├── PARALLAX_MASTER_IMPLEMENTATION_BLUEPRINT.md
├── README.md
├── SECURITY.md
├── eslint.config.mjs
├── package-lock.json
├── package.json
├── playwright.config.ts
├── prettier.config.mjs
├── tsconfig.base.json
└── vitest.workspace.ts
```

## Operational runbooks

The `docs/runbooks/` folder contains one file per incident. Before production qualification, all runbooks must be exercised in a tabletop or restore drill and linked to a test/evidence record.


---

# 26 — Dependency Matrix and Version Policy

## 1. Runtime baseline

- Node.js 26 Active LTS on the plan date.
- Next.js 16 active LTS.
- React stable release compatible with Next.js 16; resolve exact patch during bootstrap.
- PostgreSQL managed service version supported by chosen Drizzle/pg-boss versions.

## 2. Proposed direct dependencies by package

| Package | Candidate dependencies | Why / caution |
|---|---|---|
| `apps/web` | `next`, `react`, `react-dom`, `lucide-react`, `@xyflow/react` | App Router; icons; interactive evidence graph. Graph library only on Impact detail. |
| `apps/api` | `fastify`, `@fastify/cookie`, `@fastify/helmet`, `@fastify/rate-limit`, `@fastify/cors` | Modular HTTP API; configure strict origins and security headers. |
| `apps/worker` | `pg-boss` | PostgreSQL-backed async queue; avoid adding Redis before need. |
| `packages/cli` | `commander`, `picocolors` | CLI command parsing and readable output. |
| `packages/contracts` | `@sinclair/typebox`, `ajv`, `@fastify/type-provider-typebox` | TypeBox is the single TypeScript runtime schema authoring system; JSON Schema files in `contracts/` are versioned interchange artifacts. Do not mix Zod into the application. |
| `packages/db` | `drizzle-orm`, `pg`, `drizzle-kit` | SQL-visible persistence and migrations. |
| `packages/openapi` | `yaml`, `@redocly/openapi-core` or another validated parser | Must qualify supported OAS dialects; parser compatibility is a release gate. |
| `packages/typescript-analyzer` | `@typescript/typescript6` compatibility API | Isolate behind `CompilerHostAdapter`; do not import compiler API in rule modules. |
| build/compiler | `typescript` compatible with Next.js; native TS 7 CLI optionally separate | TS 7.0 native compiler does not expose old programmatic API. |
| `packages/github` | `@octokit/app`, `@octokit/rest`, webhook utilities | Use GitHub App short-lived installation tokens and typed client wrapper. |
| `packages/migration-engine` | model SDK selected after data review | Provider-neutral interface; no model dependency in alpha. |
| tests | `vitest`, `@playwright/test`, `testcontainers` | Unit, browser E2E and real PostgreSQL integration. |
| observability | `pino`, OpenTelemetry packages | Structured logs and traces; redact sensitive data. |

## 3. Schema policy

- Use TypeBox for TypeScript request/domain DTO schemas and Fastify route validation/type inference.
- Use Ajv configured for the matching JSON Schema draft for standalone JSON Schema artifact validation.
- OpenAPI 3.1 contract is the HTTP interoperability source; tests compare route DTOs and OpenAPI schemas for drift.
- Do not define the same request shape independently in TypeBox, a handwritten interface and OpenAPI without a parity test.
- `contracts/*.schema.json` are versioned interchange schemas for the CLI report/config/event boundary.

## 4. Version policy

- No wildcard dependency versions.
- No `latest` tag in production deployment.
- Commit exact lockfile.
- Use `npm ci` in CI and release build.
- Update direct dependencies on a scheduled cadence with test evidence.
- Security updates are expedited.
- Major upgrades require compatibility spike and regression corpus.
- Record package versions in CLI report for parser, canonicalizer, analyzer and adapter.

## 5. TypeScript special rule

The native TypeScript 7.0 compiler does not expose the old programmatic compiler API. Therefore:
- Analyzer code uses the stable TypeScript 6 compatibility API behind one bridge.
- TypeScript 7 native compiler may be used as a separate CLI build/typecheck tool only after toolchain compatibility testing.
- TypeScript 7.1 RC must not be a production dependency.
- After 7.1 stable, run a dual-version golden corpus test and migrate only if output semantics remain equivalent.

## 6. Dependency selection gate

Before adding any dependency, record its license, maintenance activity, security history, transitive footprint, Node compatibility, ESM/CJS behavior and lockfile impact. For the OpenAPI parser specifically, test OAS 3.0/3.1 and 3.2.1 feature fixtures; do not advertise 3.2.1 support based on parser package marketing alone.


---

# 27 — Database Tenant Isolation and Access Control Implementation

## 1. Security objective

A bug in an application query must not make one customer's records visible or writable by another customer. Application authorization and PostgreSQL row-level security are both required for hosted production qualification.

## 2. Tenant-scoped table rule

Every row owned by a customer has an `organization_id` column. Every foreign reference between tenant-owned records must also prove that parent and child belong to the same organization, preferably via composite foreign keys `(parent_id, organization_id) → parent(id, organization_id)`. Application checks alone are insufficient as the only integrity defense.

## 3. Database roles

- `parallax_migrator`: schema migration role; no runtime application access.
- `parallax_app`: web/API runtime; no `BYPASSRLS`; limited DML for application operations.
- `parallax_worker`: tenant-bound job processing; no `BYPASSRLS`; sets transaction-local tenant context for each job.
- `parallax_outbox_dispatcher`: narrowly scoped permission for claiming/updating outbox rows; must not read arbitrary tenant/business tables. Implement a reviewed stored procedure or a separately constrained queue access pattern.
- `parallax_readonly_support`: disabled by default; audited, time-limited access for support only if ever introduced.

Do not use the table owner role for application connections. Table owners can bypass RLS unless FORCE ROW LEVEL SECURITY is enabled; test this explicitly.

## 4. Tenant context

Every application transaction must call a centralized helper to set `app.current_organization_id` using `SET LOCAL`/transaction-local setting. Do not issue a session-wide `SET` on pooled connections. Tenant context comes from verified session/machine identity and membership, never from an untrusted body parameter.

Example conceptual flow:

```ts
await db.transaction(async (tx) => {
  await setLocalOrganizationContext(tx, tenant.organizationId);
  return repository.findById(tx, resourceId);
});
```

The helper must fail closed when no organization context exists. Worker jobs must contain an organization ID but must revalidate referenced records before acting.

## 5. RLS policy design

- Enable RLS on every tenant-owned table.
- FORCE RLS for application runtime roles where supported by operational design.
- Define `USING` and `WITH CHECK` conditions against the transaction-local organization ID.
- No permissive broad `USING (true)` policy.
- Test insert/update/delete as well as select.
- Test missing tenant context returns no rows and rejects writes.
- Test connection pool reuse after rollback and thrown exceptions.
- Test owner/migrator role separately; those credentials are never used by web/API/worker processes.

The initial SQL file `packages/db/migrations/0001_core.sql` creates tables. Add `packages/db/migrations/0002_composite_tenant_fks.sql` for cross-organization referential guards and `packages/db/migrations/0003_tenant_rls.sql` for policies after table design is reviewed.

## 6. API authorization matrix

| Resource/action | Owner | Admin | Member | Viewer |
|---|---:|---:|---:|---:|
| Read dashboard/change/evidence | yes | yes | yes | yes |
| Add/update contract source | yes | yes | policy-dependent | no |
| Connect/disconnect GitHub | yes | yes | no | no |
| Request analysis | yes | yes | yes | no |
| Request migration proposal | yes | yes | yes | no |
| Approve PR creation | yes | yes | policy-dependent | no |
| Manage members | yes | yes | no | no |
| Transfer ownership/delete org | yes | no | no | no |
| Change security/retention policy | yes | yes | no | no |

Role checks are not enough: the resource must also belong to the organization and the GitHub installation must grant repository access.

## 7. Automated isolation test matrix

For every tenant-owned repository method, test:
1. Valid org A access to org A row succeeds.
2. Org A access to org B row returns indistinguishable not-found/denied behavior.
3. Org A cannot create child row referencing org B parent.
4. Org A cannot update row to reference org B parent.
5. Missing tenant context cannot read/write.
6. Worker job for org A cannot access org B resources even if job payload contains their ID.
7. Connection pool reuse does not preserve previous tenant context.
8. Outbox dispatcher cannot query business data.

## 8. Release gate

No public multi-tenant SaaS release until composite tenant constraints, RLS integration tests and role separation are implemented and reviewed. If RLS is temporarily deferred during local alpha, that must be documented as a local-only limitation and no hosted customer data may be used.


---

# 28 — Functional Requirements Catalogue

IDs are referenced by implementation issues and tests. All requirements are scoped to the supported provider/SDK matrix; universal coverage is not implied.

## Contract intake and lifecycle

- **FR-001:** Accept supported OpenAPI JSON/YAML from local path.
- **FR-002:** Validate declared OpenAPI dialect and supported feature matrix.
- **FR-003:** Preserve raw contract hash and canonical semantic hash separately.
- **FR-004:** Resolve local references safely with recursion and size limits.
- **FR-005:** Reject remote references by default.
- **FR-006:** Record source revision, timestamp, parser version and validation status.
- **FR-007:** Distinguish valid sync with no changes from fetch/parse failure.
- **FR-008:** Suppress duplicate semantic contract versions without losing source revision history.

## Structural change analysis

- **FR-009:** Detect supported removed/added operations.
- **FR-010:** Detect supported request/response property changes.
- **FR-011:** Detect requiredness/type/enum changes where semantics are supported.
- **FR-012:** Detect supported security scheme changes.
- **FR-013:** Assign rule ID/version and stable change identity.
- **FR-014:** Keep structural severity independent from application impact.
- **FR-015:** Report unsupported schema constructs.

## SDK and source analysis

- **FR-016:** Detect configured SDK package and resolved version.
- **FR-017:** Map API operation to SDK method using adapter evidence.
- **FR-018:** Map response type to contract schema where supported.
- **FR-019:** Identify typed property reads from mapped response values.
- **FR-020:** Identify source symbol, file and line/column.
- **FR-021:** Respect tsconfig, project references and path aliases where supported.
- **FR-022:** Exclude generated/build/dependency directories by default.
- **FR-023:** Never execute repository code or package scripts.
- **FR-024:** Mark dynamic/untyped/wrapper patterns uncertain or unsupported.

## Evidence graph and impact

- **FR-025:** Create contract, operation, schema, SDK, source, test, change, migration and verification nodes as applicable.
- **FR-026:** Create only explainable edges with provenance.
- **FR-027:** Record commit SHA, contract hash, analyzer/adapter/rule versions.
- **FR-028:** Classify confidence using deterministic policy.
- **FR-029:** Never allow AI output to increase confidence.
- **FR-030:** Distinguish test coverage from code impact.
- **FR-031:** Preserve unresolved and unsupported paths.
- **FR-032:** Produce a versioned report with limitations.

## CLI and CI

- **FR-033:** CLI init creates versioned config idempotently.
- **FR-034:** CLI doctor validates runtime/config/filesystem/adapter readiness.
- **FR-035:** CLI check applies deterministic policy exit codes.
- **FR-036:** JSON/Markdown/SARIF outputs are deterministic and schema-validated.
- **FR-037:** No telemetry/source upload by default.
- **FR-038:** Reports redact absolute local paths by default.

## Hosted control plane

- **FR-039:** Authenticate user and derive organization membership.
- **FR-040:** Maintain organizations, roles, repositories and GitHub installations.
- **FR-041:** Maintain integration and contract-source registry.
- **FR-042:** Trigger contract source sync and store outcomes.
- **FR-043:** Ingest signed/authorized runner reports with tenant/repo/commit validation.
- **FR-044:** Display change queue, evidence graph and impact limitations.
- **FR-045:** Create migration proposal only when policy allows.
- **FR-046:** Create draft PR only after explicit customer authorization.
- **FR-047:** Ingest GitHub check events and reconcile out-of-order state.
- **FR-048:** Bind verification to exact tested commit SHA.
- **FR-049:** Record audit events for security-sensitive operations.
- **FR-050:** Support tenant data deletion and artifact lifecycle enforcement.


---

# 29 — API Error and State Catalogue

## 1. Error envelope

```json
{
  "error": {
    "code": "CONTRACT_UNSUPPORTED_DIALECT",
    "message": "The contract dialect is not enabled for this workspace.",
    "correlationId": "opaque-correlation-id",
    "details": []
  }
}
```

`message` is safe for user display. `details` contains only schema field paths/codes, never source snippets, tokens or stack traces.

## 2. Stable error codes

| Code | HTTP | Meaning | Retry? |
|---|---:|---|---|
| `AUTH_REQUIRED` | 401 | No valid user/machine identity | no |
| `ACCESS_DENIED` | 403 | Identity lacks permission | no |
| `TENANT_SCOPE_MISMATCH` | 404/403 | Resource not in active org | no |
| `VALIDATION_FAILED` | 400/422 | Request schema invalid | no |
| `IDEMPOTENCY_CONFLICT` | 409 | Same idempotency key, different request | no |
| `CONTRACT_INVALID` | 422 | Parse/validation failure | no |
| `CONTRACT_UNSUPPORTED_DIALECT` | 422 | Dialect not supported | no |
| `CONTRACT_SOURCE_UNAVAILABLE` | 502/503 | Source fetch failed | yes, bounded |
| `EXTERNAL_REF_BLOCKED` | 422 | Remote ref blocked by policy | no |
| `ADAPTER_UNSUPPORTED` | 422 | No supported SDK adapter | no |
| `ANALYSIS_INCOMPLETE` | 409/422 | Required analysis evidence missing | after config change |
| `PATCH_SCOPE_VIOLATION` | 422 | Proposed patch exceeds allowed scope | no |
| `BASE_COMMIT_MISMATCH` | 409 | Proposal base SHA changed | regenerate |
| `GITHUB_INSTALLATION_REVOKED` | 409 | Installation no longer valid | reconnect |
| `GITHUB_PERMISSION_MISSING` | 403 | App lacks required permission | upgrade permission |
| `WEBHOOK_SIGNATURE_INVALID` | 401 | HMAC signature invalid | no |
| `RATE_LIMITED` | 429 | Request/job rate limited | yes, respect Retry-After |
| `DEPENDENCY_NOT_READY` | 503 | Required dependency unavailable | yes |
| `INTERNAL_ERROR` | 500 | Unexpected failure | maybe; support correlation ID |

## 3. HTTP status conventions

- 200 read/update successful.
- 201 resource created synchronously.
- 202 accepted for asynchronous work.
- 204 deleted/acknowledged when no body.
- 400 malformed request.
- 401 unauthenticated/invalid webhook signature.
- 403 authenticated but forbidden.
- 404 absent or outside authorized scope.
- 409 conflicting state/idempotency/base SHA.
- 413 body too large.
- 422 semantically invalid/unsupported input.
- 429 rate limit.
- 500 unexpected internal failure.
- 503 not ready/temporary dependency unavailability.

## 4. State invariants

- Contract source `failed` is not `current`.
- Analysis `partial` does not become `succeeded` merely because some rules ran.
- Impact `unsupported` never counts as no impact.
- Proposal `proposed` is not `PR created`.
- PR `open_draft` is not accepted/merged.
- Verification `passed` requires all required checks on exact current head SHA.
- New PR head SHA invalidates current verification and creates a new run requirement.
- Deleted/revoked GitHub installation prevents new write actions.


---

# 30 — UI Component and Screen State Matrix

| Screen/component | Loading | Empty | Error | Partial/stale | Permission denied | Key action |
|---|---|---|---|---|---|---|
| Overview | metric skeletons + queue rows | onboarding checklist | retry with correlation ID | stale-source banner, stale metrics labelled | workspace access request | open change |
| Changes inbox | table skeleton | add first contract source | retry/filter reset | show per-source sync failures | hide actions, retain readable state if allowed | open detail |
| Change detail | diff/graph skeleton | no mapped impact with explicit `no evidence` | contract/source diagnostic | unresolved graph nodes, unsupported feature notice | no repository source locations | inspect provenance / request migration |
| Integrations | list skeleton | add integration prompt | provider error | stale/current/unsupported badges | admin-only configuration hidden | add/edit source |
| Migration detail | proposal status skeleton | no proposal yet | proposal error/blocked reason | partial patch/check list | approval disabled | request proposal / approve PR creation |
| Verification | timeline skeleton | no runs yet | check retrieval failed | incomplete/stale SHA | read-only visibility per role | open GitHub check |
| Evidence graph | graph skeleton | graph unavailable with reason | render error + accessible list fallback | unresolved nodes remain visible | source refs redacted | select node/edge |
| Contract diff viewer | line skeleton | no structural change | parser/compare error | unsupported section shown | contract content restricted | select JSON Pointer |
| PR creation dialog | disabled while loading | no eligible impact | permission/conflict message | policy warning | hidden/disabled | confirm exact repo/branch/files |

## Global UI rules

- Never show a fake metric or fabricated graph edge.
- Use semantic status text, not color alone.
- Every visible value has a data source/API field.
- Preserve filters in query parameters.
- Do not expose absolute filesystem paths or secret-bearing URLs.
- All buttons correspond to real backend actions; no inert call-to-action.
- Destructive/permission-expanding actions display scope and consequence.
- Graph has a keyboard-accessible ordered edge list alternative.
- Time displays use user locale, while audit records preserve UTC timestamp.


---

# 31 — Release Acceptance Checklist

## Local alpha
- [ ] Clean clone install works on Node 26 LTS.
- [ ] `parallax init` and `doctor` pass.
- [ ] Contract parser dialect matrix is explicit.
- [ ] Canonical hashes deterministic.
- [ ] Every diff rule has positive/negative fixtures.
- [ ] One selected real SDK adapter works on authorized fixture/repo.
- [ ] Compiler API version is recorded.
- [ ] Graph edge provenance validates.
- [ ] Confirmed/probable/uncertain/unsupported policy tests pass.
- [ ] Report JSON validates.
- [ ] CLI exit codes pass.
- [ ] Local mode makes no source upload.

## Hosted MVP
- [ ] Auth and org membership pass.
- [ ] All tenant queries scoped; RLS test matrix passes.
- [ ] GitHub App read-only install passes.
- [ ] Write permission is separate explicit opt-in.
- [ ] Webhook HMAC, replay and idempotency pass.
- [ ] Contract sync safely rejects SSRF attempts.
- [ ] Report ingestion validates org/repo/commit and size.
- [ ] Console routes live backend data and all state variants.
- [ ] Migration proposals are bounded and schema-validated.
- [ ] Patch path/preimage checks pass.
- [ ] Draft PR creation is idempotent and customer-approved.
- [ ] CI results map to exact PR head SHA.
- [ ] Missing required check yields incomplete.
- [ ] Tenant deletion and object retention tests pass.

## Production SaaS
- [ ] Threat model reviewed by independent security reviewer.
- [ ] No critical/high vulnerabilities open.
- [ ] Backup restore drill complete.
- [ ] Key rotation and incident runbooks exercised.
- [ ] Alerts cover dependencies, queue, webhook and source sync.
- [ ] Load/abuse tests completed.
- [ ] SBOM and release provenance generated.
- [ ] Privacy notice, DPA, subprocessor list and terms approved.
- [ ] Support owner/escalation defined.
- [ ] SLO/availability claim based on measured history.
- [ ] Domain/package/trademark clearance completed before public brand launch.


---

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


---

# 33 — Requirement-to-File and Test Traceability

Every functional requirement maps to implementation modules and verification evidence. A requirement is not complete because its code exists: its mapped tests must pass and evidence must be attached to the issue/PR.

| Requirement | Primary implementation paths | Verification evidence |
|---|---|---|
| FR-001 | `packages/openapi/src/parse.ts`<br>`packages/cli/src/commands/contract/validate.ts`<br>`tests/unit/openapi/parse.test.ts` | `tests/unit/openapi/parse.test.ts` |
| FR-002 | `packages/openapi/src/validate.ts`<br>`contracts/parallax.config.schema.json`<br>`tests/unit/openapi/parse.test.ts` | `tests/unit/openapi/parse.test.ts` |
| FR-003 | `packages/openapi/src/parse.ts`<br>`packages/openapi/src/canonicalize.ts`<br>`packages/domain/src/ids.ts`<br>`tests/unit/openapi/canonicalize.test.ts` | `tests/unit/openapi/canonicalize.test.ts` |
| FR-004 | `packages/openapi/src/resolve-local-refs.ts`<br>`tests/fixtures/contracts/cyclic-local-ref.yaml` | `tests/fixtures/contracts/cyclic-local-ref.yaml` |
| FR-005 | `packages/openapi/src/resolve-local-refs.ts`<br>`tests/fixtures/contracts/unsupported-remote-ref.yaml` | `tests/fixtures/contracts/unsupported-remote-ref.yaml` |
| FR-006 | `packages/application/src/contracts.ts`<br>`packages/db/src/repositories/contracts.ts`<br>`packages/db/src/schema/contracts.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-007 | `packages/application/src/contracts.ts`<br>`apps/worker/src/jobs/contract-sync.job.ts`<br>`tests/integration/db/tenant-isolation.test.ts` | `tests/integration/db/tenant-isolation.test.ts` |
| FR-008 | `packages/change-engine/src/identity.ts`<br>`packages/db/src/repositories/contracts.ts`<br>`tests/unit/openapi/canonicalize.test.ts` | `tests/unit/openapi/canonicalize.test.ts` |
| FR-009 | `packages/change-engine/src/rules/operations.ts`<br>`tests/unit/change-engine/rules.test.ts` | `tests/unit/change-engine/rules.test.ts` |
| FR-010 | `packages/change-engine/src/rules/properties.ts`<br>`tests/unit/change-engine/rules.test.ts` | `tests/unit/change-engine/rules.test.ts` |
| FR-011 | `packages/change-engine/src/rules/requiredness.ts`<br>`packages/change-engine/src/rules/types.ts`<br>`packages/change-engine/src/rules/enums.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-012 | `packages/change-engine/src/rules/security.ts`<br>`tests/unit/change-engine/rules.test.ts` | `tests/unit/change-engine/rules.test.ts` |
| FR-013 | `packages/change-engine/src/identity.ts`<br>`packages/change-engine/src/registry.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-014 | `packages/change-engine/src/compare.ts`<br>`packages/impact-engine/src/assess.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-015 | `packages/openapi/src/validate.ts`<br>`packages/change-engine/src/compare.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-016 | `packages/sdk-core/src/registry.ts`<br>`packages/typescript-analyzer/src/indexer/imports.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-017 | `packages/sdk-adapters/src/<selected-provider>/map-operation.ts`<br>`packages/typescript-analyzer/src/indexer/calls.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-018 | `packages/sdk-adapters/src/<selected-provider>/map-types.ts`<br>`packages/typescript-analyzer/src/indexer/types.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-019 | `packages/sdk-adapters/src/<selected-provider>/map-property.ts`<br>`packages/typescript-analyzer/src/indexer/properties.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-020 | `packages/typescript-analyzer/src/indexer/properties.ts`<br>`packages/typescript-analyzer/src/compiler/bridge.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-021 | `packages/typescript-analyzer/src/project/load-project.ts`<br>`packages/typescript-analyzer/src/compiler/bridge.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-022 | `packages/typescript-analyzer/src/files/safe-walk.ts`<br>`tests/security/tenant-escape.test.ts` | `tests/security/tenant-escape.test.ts` |
| FR-023 | `packages/typescript-analyzer/src/files/safe-walk.ts`<br>`packages/cli/src/commands/scan.ts`<br>`docs/13_SECURITY_THREAT_MODEL.md` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-024 | `packages/typescript-analyzer/src/indexer/calls.ts`<br>`packages/impact-engine/src/confidence.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-025 | `packages/evidence-graph/src/nodes.ts`<br>`packages/evidence-graph/src/edges.ts`<br>`packages/evidence-graph/src/build.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-026 | `packages/evidence-graph/src/edges.ts`<br>`packages/domain/src/ids.ts`<br>`tests/unit/evidence-graph/build.test.ts` | `tests/unit/evidence-graph/build.test.ts` |
| FR-027 | `packages/contracts/src/report.ts`<br>`packages/evidence-graph/src/serialize.ts`<br>`packages/cli/src/commands/analyze.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-028 | `packages/impact-engine/src/confidence.ts`<br>`packages/impact-engine/src/assess.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-029 | `packages/impact-engine/src/confidence.ts`<br>`packages/migration-engine/src/generate.ts`<br>`tests/unit/impact-engine/assess.test.ts` | `tests/unit/impact-engine/assess.test.ts` |
| FR-030 | `packages/impact-engine/src/coverage.ts`<br>`packages/evidence-graph/src/query.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-031 | `packages/impact-engine/src/assess.ts`<br>`packages/evidence-graph/src/serialize.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-032 | `packages/contracts/src/report.ts`<br>`packages/cli/src/commands/report.ts`<br>`contracts/analysis-report.schema.json` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-033 | `packages/cli/src/commands/init.ts`<br>`packages/cli/src/config/load.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-034 | `packages/cli/src/commands/doctor.ts`<br>`packages/cli/src/runtime/diagnostics.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-035 | `packages/cli/src/commands/check.ts`<br>`packages/impact-engine/src/policy.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-036 | `packages/cli/src/output/format.ts`<br>`contracts/analysis-report.schema.json`<br>`tests/golden/analysis-report.json` | `tests/golden/analysis-report.json` |
| FR-037 | `packages/cli/src/commands/analyze.ts`<br>`docs/06_CLI_SPECIFICATION.md` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-038 | `packages/cli/src/runtime/diagnostics.ts`<br>`packages/security/src/redact.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-039 | `apps/api/src/plugins/auth.ts`<br>`apps/api/src/plugins/tenant.ts`<br>`apps/api/src/routes/v1/identity.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-040 | `apps/api/src/services/identity.service.ts`<br>`packages/db/src/schema/identity.ts`<br>`packages/db/src/rls.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-041 | `apps/api/src/services/integration.service.ts`<br>`apps/api/src/services/contract-source.service.ts`<br>`packages/db/src/repositories/contracts.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-042 | `apps/worker/src/jobs/contract-sync.job.ts`<br>`packages/application/src/contracts.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-043 | `packages/github/src/oidc.ts`<br>`apps/api/src/routes/v1/analysis.ts`<br>`docs/35_CI_OIDC_TRUST_CONTRACT.md` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-044 | `apps/web/src/app/(app)/org/[orgSlug]/changes/[changeId]/page.tsx`<br>`apps/web/src/components/evidence-graph.tsx`<br>`packages/application/src/changes.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-045 | `packages/migration-engine/src/policy.ts`<br>`apps/api/src/services/migration.service.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-046 | `apps/api/src/services/migration.service.ts`<br>`packages/github/src/client.ts`<br>`apps/web/src/app/(app)/org/[orgSlug]/migrations/[migrationId]/page.tsx` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-047 | `apps/api/src/routes/webhooks/github.ts`<br>`packages/github/src/events.ts`<br>`apps/api/src/services/verification.service.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-048 | `packages/verification/src/evaluate.ts`<br>`apps/api/src/services/verification.service.ts`<br>`tests/integration/verification/exact-sha.test.ts` | `tests/integration/verification/exact-sha.test.ts` |
| FR-049 | `packages/application/src/audit.ts`<br>`packages/db/src/repositories/audit.ts`<br>`apps/api/src/services/audit.service.ts` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |
| FR-050 | `apps/api/src/services/identity.service.ts`<br>`packages/db/src/repositories/audit.ts`<br>`docs/runbooks/customer-data-deletion.md` | Unit tests for the named module; package API typecheck; relevant integration/security test from Stage 2. |

## Cross-cutting quality requirements

| Concern | Primary paths | Required proof |
|---|---|---|
| Tenant isolation | `packages/db/src/rls.ts`, `packages/security/src/tenant.ts`, `tests/integration/db/tenant-isolation.test.ts`, `tests/security/tenant-escape.test.ts` | Actual runtime DB role test; missing context and cross-tenant positive/negative tests |
| SSRF | `packages/security/src/ssrf.ts`, `packages/application/src/contracts.ts`, `tests/security/ssrf.test.ts` | Private, loopback, link-local, metadata IP, redirect and DNS rebinding cases |
| Patch safety | `packages/migration-engine/src/validate-patch.ts`, `tests/security/patch-scope.test.ts` | Reject path traversal, symlinks, binary/oversize files, secret-like content, stale preimage |
| Webhook integrity | `packages/github/src/webhook-signature.ts`, `apps/api/src/routes/webhooks/github.ts`, `tests/integration/github/webhook.test.ts` | Raw-body HMAC positive/negative and replay dedupe |
| CI identity | `packages/github/src/oidc.ts`, `tests/integration/github/oidc.test.ts` | Issuer/audience/repository/workflow/ref/SHA/expiry/key rotation |
| Evidence meaning | `packages/evidence-graph/src/edges.ts`, `packages/impact-engine/src/confidence.ts`, `tests/unit/evidence-graph/build.test.ts` | No edge without provenance; no LLM confidence upgrade |
| Verification | `packages/verification/src/evaluate.ts`, `tests/integration/verification/exact-sha.test.ts` | All required checks on exact current head SHA |
| Data deletion | `apps/api/src/services/identity.service.ts`, `docs/runbooks/customer-data-deletion.md` | Relational rows and object artifacts reconciled; backup retention documented |

## Traceability update rule

Whenever a new FR is added or an FR changes, update: `docs/28_FUNCTIONAL_REQUIREMENTS_CATALOG.md`, this matrix, the associated backlog ticket, API/CLI/UI contracts, and the test fixture/acceptance plan. Any mismatch blocks merge.


---

# 34 — Database Identity Context, Tenant Discovery and RLS Decisions

**Status:** Proposed implementation contract; must be validated with PostgreSQL integration tests before hosted data is enabled.

## 1. Why a special identity policy is needed

The user must be able to call `GET /v1/organizations` before selecting an active organization. A policy that exposes `organizations` only when `id = app.current_organization_id` makes initial organization discovery impossible. `users` and `memberships` therefore need carefully scoped identity-aware policies in addition to tenant policies.

## 2. Transaction context

Every authenticated database transaction sets both values transaction-locally:

- `app.current_user_id`: internal PARALLAX user UUID resolved by the authenticated identity layer.
- `app.current_organization_id`: selected organization UUID, after membership authorization. It may be absent during organization discovery.

The shared `setDatabaseContext(tx, { userId, organizationId? })` helper is the only application helper allowed to set these values. Use `set_config(name, value, true)` inside the transaction (the final `true` scopes it to the transaction). Never use a session-wide setting on a pooled connection.

## 3. Policy shape

- `users`: the user can read only their own identity row (`id = app.current_user_id`).
- `memberships`: visible when the row belongs to the current user OR the row belongs to the active organization. Writes must always belong to the active organization; service role checks determine whether the caller can create/change membership.
- `organizations`: visible when it is the active organization OR when a membership exists for `app.current_user_id`.
- All other tenant-owned tables: `organization_id = app.current_organization_id` for both `USING` and `WITH CHECK`.
- Global operational tables (webhook delivery deduplication, job metadata and outbox internals) are not available to ordinary tenant repositories. They require separate narrow database grants and tests.

The updated proposed migration `packages/db/migrations/0003_tenant_rls.sql` implements this shape. It is not production-approved until tested against the exact PostgreSQL version and runtime roles.

## 4. Security limitation of custom GUC context

A PostgreSQL custom GUC is an application context carrier, not a cryptographic identity. A compromised runtime role able to issue arbitrary SQL may be able to set a different custom GUC. Therefore:

- RLS is defense-in-depth against accidental missing tenant predicates; it is not a substitute for parameterized SQL, app authorization, credential protection and a restricted query surface.
- Keep DB credentials private to the backend; never expose direct DB access to browsers, CLI users or customers.
- Do not grant SQL console access to application roles.
- Use parameterized queries and avoid dynamic SQL in application repositories.
- Test security assumptions with the actual runtime database roles.
- Consider stronger database identity binding if the threat model later includes untrusted SQL execution by the application role.

## 5. Organization creation

The API generates the organization UUID before insert, begins a transaction, sets `app.current_user_id` and `app.current_organization_id` to that newly generated organization ID, inserts the organization and initial owner membership, and commits atomically. If any insert fails, the transaction rolls back.

## 6. Outbox function controls

The `claim_parallax_outbox` and `acknowledge_parallax_outbox` SECURITY DEFINER functions must:

- Have a dedicated, non-login owner role with only required table privileges.
- Use a fixed safe `search_path`.
- Have `EXECUTE` revoked from `PUBLIC`.
- Be executable only by the outbox dispatcher role.
- Be tested for invalid batch sizes, repeated acknowledgements, concurrent claims and privilege escalation.
- Never return secrets or full customer source content in the event payload.

## 7. Required test cases

1. User A lists only organizations where A has membership.
2. User A cannot list organizations belonging only to user B.
3. User A can view active organization members only after authorized organization selection.
4. User A cannot insert a membership into an arbitrary organization.
5. Missing user context returns no user/membership/organization rows.
6. Missing organization context prevents tenant table reads/writes except the specifically defined self-membership discovery path.
7. Pooled connection reuse after commit/rollback does not preserve context.
8. Runtime API role cannot own tables, bypass RLS or execute outbox functions.
9. Outbox dispatcher cannot read general tenant tables.
10. Organization create + owner membership is atomic.


---

# 35 — GitHub Actions OIDC Trust and Analysis Report Ingestion Contract

**Status:** Proposed. Implement only after a minimal proof against a dedicated GitHub test repository.

## 1. Goal

Allow a customer-controlled GitHub Actions workflow to submit a minimized PARALLAX analysis report without storing a long-lived PARALLAX bearer token in repository secrets.

The workflow requests a GitHub Actions OIDC ID token for a PARALLAX-specific audience and sends it to `POST /v1/organizations/{orgId}/analysis-reports` as a bearer token. The API validates the token and the pre-registered workflow trust before accepting the report.

## 2. Required pre-registration

A trusted workflow record binds:

- PARALLAX organization ID;
- GitHub numeric repository ID (not only a mutable repository name);
- GitHub owner/repository for display;
- permitted workflow path;
- permitted ref/ref pattern, if enabled;
- expected OIDC audience;
- optional reusable workflow identity (`job_workflow_ref`) when customer uses a reusable workflow;
- active/revoked state and creation audit event.

The trust record must be created by an authorized organization admin. Changing trusted workflow identity is a security-sensitive audited operation.

## 3. Token validation

Validate signature using the GitHub Actions OIDC issuer's current signing keys and verify at minimum:

- `iss` is the expected GitHub Actions issuer;
- `aud` exactly matches the organization/repository trust audience;
- `exp`, `nbf` and `iat` are valid with limited clock skew;
- `repository_id` matches the registered repository;
- `repository` matches display metadata but is not the stable identity;
- `workflow_ref` matches the allowed workflow path/ref;
- `ref` is allowed by the trust rule;
- `sha` matches the report's analyzed commit SHA;
- `sub` matches the configured subject policy;
- optional `job_workflow_ref` matches the approved reusable workflow when applicable.

Reject missing, ambiguous or unexpected claims. Do not accept an arbitrary user-supplied repository ID as proof; it must match the signed token and registered trust record.

## 4. Report binding

The report must include:

- `schemaVersion`;
- unique `reportId`;
- `repositoryId` (GitHub numeric ID) and repository URL/display name;
- exact `commitSha`;
- base and candidate contract hashes/versions;
- analyzer version;
- compiler API version;
- SDK adapter ID/version;
- rule registry version;
- evidence graph nodes/edges or a bounded report artifact;
- per-impact confidence, evidence IDs and limitations;
- report digest.

API associates the report only with the registered PARALLAX repository and approved workflow. The report SHA must be calculated server-side after canonical request validation. An artifact URL supplied in the report is never fetched blindly.

## 5. Replay and idempotency

- Token validity/expiry is checked on every request.
- `reportId` plus repository ID plus commit SHA plus content digest forms a stable replay/idempotency key.
- Same key/same digest returns the prior receipt.
- Same key/different digest returns `IDEMPOTENCY_CONFLICT`.
- OIDC token is not persisted; record safe claim subset, token key ID and validation result only.
- Do not log the bearer token or raw JWT claims wholesale.

## 6. Workflow permissions

The customer workflow sets only:

```yaml
permissions:
  contents: read
  id-token: write
```

Do not grant `contents: write` to an analysis-only workflow. PR creation is a separate, explicitly authorized integration stage and must use a short-lived GitHub App installation token through the server-side broker or a separately approved workflow. Fork-originated untrusted code must not receive secrets.

## 7. Failure cases

- Invalid issuer/signature/audience: `AUTH_REQUIRED` or dedicated `CI_IDENTITY_INVALID`.
- Workflow/repository not registered: `ACCESS_DENIED`.
- Expired token: `AUTH_REQUIRED`.
- Commit mismatch: `REPORT_PROVENANCE_MISMATCH`.
- Report schema unsupported: `VALIDATION_FAILED` / `ANALYSIS_INCOMPLETE`.
- Replay with same digest: return existing receipt.
- Replay key with different digest: `IDEMPOTENCY_CONFLICT`.

## 8. Required tests

Positive token; invalid signature; unknown key ID/key rotation; wrong issuer; wrong audience; expired token; future `nbf`; repository ID mismatch; renamed repository; workflow path mismatch; disallowed ref; subject mismatch; wrong commit SHA; missing claim; reusable workflow mismatch; inactive trust; duplicate report; conflicting duplicate; oversized report; malformed JSON; no static token stored in repository secrets.


---

# 36 — Core Implementation Algorithms and Invariants

This document defines the expected algorithms behind the public symbols in `docs/21_SYMBOL_LEVEL_CONTRACTS.md`. It is deliberately implementation-oriented: developers should be able to implement from these inputs/outputs, invariants and failure cases without inventing product semantics.

## 1. Contract intake, parse and canonicalize

### Input

`ParseContractInput { bytes, fileName, maxBytes, maxDepth }`.

### Algorithm

1. Reject input when byte length exceeds `maxBytes` before decoding.
2. Decode UTF-8 strictly; reject invalid byte sequences.
3. Determine JSON or YAML from content/parser success, not filename extension alone. If ambiguous, attempt only the configured parsers and reject conflicting interpretations.
4. Parse using a safe YAML mode: no custom tags, constructors, object instantiation or executable features.
5. Traverse the parsed document with a node/depth budget; reject depth/node count overflow.
6. Reject duplicate mapping keys. Silent last-key-wins behavior is prohibited.
7. Detect OpenAPI dialect from the `openapi` field; identify Swagger 2.0 only to return an explicit unsupported-dialect diagnostic in the first alpha.
8. Calculate `rawSha256` over exact input bytes.
9. Return parsed document and parser diagnostics. Do not resolve any network reference or access the filesystem outside the supplied contract input.

### Local reference resolution

1. Accept only in-document JSON Pointer references beginning with `#`.
2. Decode pointer escapes according to JSON Pointer rules.
3. Reject URI schemes, absolute paths, `..` segments and all external references.
4. Maintain a resolution stack and visited set; detect cycles and enforce maximum ref depth.
5. Resolve against the parsed object, not through filesystem or HTTP.
6. Preserve original pointers in diagnostics and evidence.

### Canonicalization

1. Clone the parsed structure; never mutate the caller's object.
2. Remove only fields proven semantically non-operative for contract identity (for example, explicitly documented presentation-only metadata). The allowlist must be versioned.
3. Sort object keys recursively using a stable Unicode/code-point ordering.
4. Preserve array order unless the OpenAPI semantic rule explicitly defines an array as set-like and the canonicalizer has a test for that field.
5. Preserve all unknown extension fields; unknown does not mean irrelevant.
6. Serialize using a deterministic JSON serializer and calculate `canonicalSha256`.
7. Record `canonicalizerVersion`; changing canonical rules creates a new identity version and must not silently rewrite old reports.

### Invariants

- Same bytes => same raw hash.
- Semantically irrelevant object-key order changes => same canonical hash.
- Semantically significant changes => different canonical hash.
- A parse or source-fetch failure never creates a “no changes” event.

## 2. Structural contract diff

### Input

Two validated `CanonicalContract` instances with the same provider/source identity and compatible dialect support.

### Algorithm

1. Validate that base and candidate versions are from the same configured contract source; otherwise reject the comparison.
2. Extract normalized operation identities using `(path, method, operationId?)`; never use `operationId` alone as a unique key.
3. Extract schema/property identities with JSON Pointers and their parent operation/request/response context.
4. Run deterministic rules in stable `ruleId` order.
5. Each rule returns zero or more `ContractChange` records with rule ID/version, pointer, old/new values and structural severity.
6. Apply direction-aware compatibility rules: request and response changes are not interchangeable.
7. Emit `unsupported` diagnostics where schema constructs cannot be safely compared; do not coerce unsupported constructs into “compatible”.
8. Construct stable `changeId` from source identity, base/candidate canonical hashes, rule ID/version, operation identity and pointer. Use a versioned stable serialization before hashing.
9. Deduplicate by stable change identity and sort by operation, pointer, rule ID and stable ID.

### Required rule semantics

- Removed operation: structural high/critical according to configured policy, but application impact remains unassessed until code mapping.
- Added operation: informational unless a separate breaking context applies.
- Removed response property: potentially breaking; impact only when a typed customer reference is established.
- Added required request property: potentially breaking for existing callers.
- Added optional response property: normally non-breaking.
- Enum changes: direction-aware; an added response enum value can break exhaustive consumers even though the schema is additive.
- Security scheme changes: high/critical structural risk, never auto-repaired by simple field substitution.

### Invariants

- Structural severity is computed without repository source.
- Application impact is not inferred by the diff engine.
- Rule ID/version is included in every emitted change.

## 3. SDK adapter selection and mapping

1. Read dependency manifests and lockfiles without executing package managers or lifecycle scripts.
2. Resolve installed package name and version from lockfile metadata where supported; do not guess from package.json range alone.
3. Select an adapter only if exactly one adapter manifest matches package name and version range.
4. If zero adapters match, return `ADAPTER_UNSUPPORTED`; if multiple match, return `ADAPTER_AMBIGUOUS` and require explicit configuration.
5. Adapter maps a contract operation to a specific SDK method signature and, where supported, maps SDK response type to contract schema.
6. Every positive match includes adapter ID/version, package version, declaration source location and a reason code.
7. If an SDK version falls outside a tested range, downgrade to unsupported/probable or refuse analysis according to adapter policy.

No heuristic function-name similarity may produce `confirmed` evidence.

## 4. TypeScript project loading and source indexing

### Safe project load

1. Resolve repository root using `realpath`.
2. Enumerate files with an allowlisted source extension and configured include/exclude rules.
3. Skip `.git`, `node_modules`, build outputs, generated files and symlinks that resolve outside repository root.
4. Enforce maximum file count, file size, total bytes and scan time.
5. Read `tsconfig` as data; resolve `extends` and project references only within configured repository/workspace boundaries, with depth limits.
6. Never execute package scripts, test commands, build commands, compiler plugins or repository code.
7. Load TypeScript through `CompilerHostAdapter`; compiler-specific APIs do not leak out of `packages/typescript-analyzer/src/compiler/bridge.ts`.

### Indexing pass

1. Build a normalized project graph of source files and module imports.
2. Resolve configured SDK package imports and aliases.
3. Visit call expressions and ask adapter whether the symbol resolves to a supported operation.
4. For each operation call, use type/symbol queries to identify the return/response type.
5. Follow variable declarations and typed assignments within supported data-flow boundaries.
6. Identify property access expressions whose receiver type is derived from the mapped SDK response type.
7. Emit source locations with repository-relative path, line/column and scanned commit SHA.
8. Discover test files and explicit references to mapped symbols/types using supported test framework patterns.
9. Stop or downgrade when values cross unsupported dynamic boundaries, `any`, broad casts, reflection, wrapper layers or generated types without adapter evidence.

### Confidence policy

- `confirmed`: exact supported adapter mapping + resolved SDK symbol/type + property access + contract pointer + source location; no unresolved jump in the evidence chain.
- `probable`: mapping is strongly supported but at least one link is indirect (for example, wrapper or inferred type).
- `uncertain`: possible relation based on partial/ambiguous evidence.
- `unsupported`: analysis cannot establish a useful mapping or a construct is outside support.

Confidence is not a probability percentage. It is a deterministic evidence category. LLM output is prohibited from increasing it.

## 5. Evidence graph construction

### Node types

`contract_source`, `contract_version`, `operation`, `schema`, `sdk_package`, `sdk_method`, `sdk_type`, `repository`, `source_file`, `source_symbol`, `property_access`, `test`, `change`, `impact`, `migration`, `pull_request`, `verification_run`, `verification_check`.

### Edge types

`HAS_VERSION`, `DECLARES_OPERATION`, `USES_SDK`, `MAPS_TO_METHOD`, `RETURNS_TYPE`, `REFERENCES_SCHEMA`, `READS_PROPERTY`, `DEFINED_IN`, `COVERED_BY_TEST`, `AFFECTED_BY_CHANGE`, `ASSESSED_AS`, `PROPOSED_BY`, `SUBMITTED_AS`, `VERIFIED_BY`.

### Builder algorithm

1. Create node stable keys from canonical source identities; never use transient array index or scan order.
2. Create an edge only when the required evidence and provenance object exist.
3. Include source location, contract pointer, adapter/rule ID/version, commit SHA and canonical contract hash as applicable.
4. Reject edges with missing endpoints, missing provenance or unsupported confidence.
5. Validate acyclic expectations only for edge classes where cycle-free semantics are required; do not impose a global DAG constraint if legitimate graph paths may be cyclic.
6. Sort nodes and edges deterministically before serialization.
7. Emit unresolved paths as explicit unresolved records; do not invent missing nodes to make a complete-looking graph.

## 6. Impact assessment and test coverage

1. For each structural `ContractChange`, locate contract/operation/schema graph nodes by exact pointer and source version.
2. Traverse only allowed relationship types and enforce a configured maximum depth/node count.
3. Collect source references and provenance paths.
4. Group multiple references to the same change and repository symbol without losing distinct evidence IDs.
5. Determine application impact from the strongest complete path, while preserving weaker/unresolved paths separately.
6. Search test graph nodes linked to affected symbols; report `covered`, `partially_covered`, `not_found` or `not_analyzed`.
7. Do not interpret “test not found” as proof of missing runtime coverage; label it as scanner-observed evidence only.
8. Keep three dimensions independent: structural severity, application impact and test coverage.
9. Produce explicit limitations for unsupported wrappers, dynamic calls, untyped code and incomplete project analysis.

## 7. Migration proposal generation

### Eligibility checks

Before any model call:

1. Require a supported change kind and at least one eligible impact record.
2. Require customer policy to allow proposal generation.
3. Reject unsupported/uncertain-only impact unless the user explicitly requests an advisory-only proposal.
4. Verify the analysis report commit equals the proposal base commit.
5. Collect only relevant source excerpts, declarations, tests and adapter migration guidance.
6. Exclude secrets, `.env` files, credentials, generated/vendor files and unrelated repository content.
7. Apply byte/file/token/time/cost budgets.

### Structured proposal

The model may return only a schema-constrained proposal: summary, rationale evidence IDs, assumptions, unresolved questions, proposed file operations, patch content and risk notes. The model cannot provide a success status, change confidence, select its own verification policy or merge/deploy.

### Patch validation algorithm

1. Verify proposal schema and referenced evidence IDs exist.
2. Verify proposal base SHA matches current target base.
3. Normalize every path; reject absolute path, `..`, drive prefix, UNC path, null bytes and symlink escape.
4. Enforce allowlisted path prefixes and file extensions.
5. Verify preimage hashes match repository contents.
6. Reject files above byte limits, binary files, generated/vendor files and secret-bearing files.
7. Apply patch in a temporary workspace only if all prior checks pass.
8. Parse changed source with syntax parser; do not execute it.
9. Store patch hash and validation diagnostics.
10. Any validation failure blocks PR creation; no “warning-only” bypass for security checks.

## 8. Draft PR creation

1. Verify customer approval is bound to the exact proposal ID, repository ID, base SHA and allowed path list.
2. Re-read current default/base branch head; if it differs from proposal base SHA, mark proposal stale and require regeneration/review.
3. Acquire a scoped short-lived GitHub App installation token for the selected repository and permissions.
4. Check idempotency key before creating branch/commit.
5. Create branch `parallax/migration/<stable-id>` and commit only validated files.
6. Create draft PR with original contract change, affected references, patch summary and verification limitations.
7. Persist GitHub URL, PR number, base SHA, head SHA and event correlation.
8. Do not merge or deploy.

## 9. Verification evaluation

1. Normalize GitHub check suite/run events to a stable internal `NormalizedCheck` shape.
2. Associate every check with exact repository ID, PR ID and tested commit SHA.
3. Retrieve authoritative current PR head from GitHub when webhook ordering or completeness is uncertain.
4. Compare tested SHA against current PR head SHA.
5. If different, status is `stale_commit`; never retain `passed` as current.
6. Evaluate configured required checks: all must complete successfully, except explicitly policy-accepted neutral results.
7. Missing, skipped (unless explicitly allowed), cancelled, timed out or action-required required checks yield incomplete/failed according to policy.
8. Preserve raw conclusion as bounded normalized metadata and link the check URL.
9. Record evaluator version and policy version.

## 10. CI report ingestion and OIDC

1. Receive bearer GitHub Actions OIDC JWT only over TLS.
2. Validate signature against current issuer JWKS; cache keys with safe refresh/key rotation.
3. Validate issuer, audience, expiry, not-before, subject, repository ID, workflow ref, allowed ref and commit SHA.
4. Match claims to an active pre-registered trusted workflow record.
5. Validate report schema; compare signed repository/commit claims against report repository/commit.
6. Enforce body/decompression limits and report idempotency.
7. Store safe claim subset and token key ID, never raw JWT.
8. Accept report only after durable write/outbox event; duplicate same digest returns prior receipt; conflicting duplicate is rejected.

## 11. Background jobs and outbox

1. Commit state changes and outbox event in one PostgreSQL transaction.
2. Outbox event includes tenant ID, event type/schema version, idempotency key and correlation ID; no secrets/source code.
3. Dispatcher claims rows with `FOR UPDATE SKIP LOCKED` and bounded batch size.
4. Publish pg-boss job with stable ID/idempotency key.
5. Worker re-reads authoritative entity state and validates tenant scope before acting.
6. Handler is idempotent; it records attempt and terminal state.
7. Retry only transient codes with exponential backoff/jitter and maximum attempts.
8. Permanent failures are dead-lettered and shown as explicit failed state.

## 12. Cross-cutting algorithmic constraints

- All sorting, IDs and report serialization are deterministic given the same versioned inputs.
- All external IO has timeouts, retry ceilings and payload limits.
- All file paths remain repository-root confined.
- All tenant-owned DB queries derive organization from verified server context.
- All asynchronous work carries tenant, request/correlation and idempotency identity.
- No model output is authoritative evidence.
- No CI status is authoritative for a different SHA.
- No source-fetch failure is represented as “unchanged”.


---

# 37 — API Route, Service, Persistence and Authorization Matrix

This matrix is the implementation contract joining HTTP routes to application services, repositories, side effects and tests. Route handlers must remain thin: parse → authenticate → authorize → call service → map result. No SQL, graph traversal, LLM prompt or GitHub HTTP request belongs in a route handler.

| Method and path | Auth | Role / scope | Service | Persistence / side effect | Main tests |
|---|---|---|---|---|---|
| `GET /v1/me` | Session | Authenticated user | `identity.service.getCurrentUser` | Read users and memberships | identity mapping; no other user's memberships |
| `GET /v1/organizations` | Session | Own memberships only | `identity.service.listOrganizations` | Read memberships/orgs under identity RLS path | only memberships of caller |
| `POST /v1/organizations` | Session | Authenticated user | `identity.service.createOrganization` | Insert organization + owner membership in one transaction; audit | atomic rollback; slug conflict |
| `GET /v1/organizations/{orgId}` | Session | Member | `identity.service.getOrganization` | Read tenant row | non-member returns indistinguishable 404 |
| `GET /v1/organizations/{orgId}/members` | Session | Owner/admin (viewer read policy may be narrowed) | `identity.service.listMembers` | Read membership/user summaries | role visibility and no email leakage |
| `GET /v1/organizations/{orgId}/github/installations` | Session | Admin/owner | `github-installation.service.list` | Read installation metadata | revoked installation state |
| `POST /v1/github/installations/callback` | Session + signed state | Owner/admin | `github-installation.service.complete` | Store installation; audit; outbox sync | CSRF state, duplicate callback |
| `GET /v1/organizations/{orgId}/repositories` | Session | Member | `repository.service.list` | Read repos linked to active install | installation/repo selection scope |
| `POST /v1/organizations/{orgId}/repositories/{repositoryId}/sync` | Session | Admin/owner | `repository.service.requestSync` | Idempotency row + outbox job | duplicate key, revoked installation |
| `GET /v1/organizations/{orgId}/integrations` | Session | Member | `integration.service.list` | Read integration registry | tenant pagination |
| `POST /v1/organizations/{orgId}/integrations` | Session | Admin/owner | `integration.service.create` | Insert integration + audit | duplicate/provider validation |
| `GET /v1/organizations/{orgId}/integrations/{integrationId}` | Session | Member | `integration.service.get` | Read detail and mappings | foreign tenant not found |
| `POST /v1/organizations/{orgId}/integrations/{integrationId}/sources` | Session | Admin/owner | `contract-source.service.create` | Insert source config + audit | source allowlist/SSRF input |
| `POST /v1/organizations/{orgId}/contract-sources/{sourceId}/sync` | Session | Member/admin according to policy | `contract-source.service.requestSync` | Idempotency + outbox | duplicate sync and disabled source |
| `GET /v1/organizations/{orgId}/contract-sources/{sourceId}/versions` | Session | Member | `contract-source.service.listVersions` | Read versions | tenant/source membership |
| `GET /v1/organizations/{orgId}/changes` | Session | Member | `change.service.list` | Cursor-paginated changes/impacts | stable cursor and filter validation |
| `GET /v1/organizations/{orgId}/changes/{changeId}` | Session | Member | `change.service.getDetail` | Read change, graph fragment, provenance | graph incomplete and unsupported states |
| `POST /v1/organizations/{orgId}/analysis-runs` | Session | Member+ | `analysis.service.createRun` | Insert run + outbox job | same source pair, idempotency, repo access |
| `GET /v1/organizations/{orgId}/analysis-runs/{runId}` | Session | Member | `analysis.service.getRun` | Read run state | tenant and status |
| `GET /v1/organizations/{orgId}/analysis-runs/{runId}/report` | Session | Member | `analysis.service.getReport` | Read accepted report artifact | schema version and redaction |
| `POST /v1/organizations/{orgId}/analysis-reports` | GitHub Actions OIDC | Registered workflow/repository | `analysis.service.ingestReport` | Validate claims/report, persist report/graph and outbox | OIDC claims, report digest, replay |
| `POST /v1/ci/identity/validate` | GitHub Actions OIDC | Registered workflow | `analysis.service.validateCiIdentity` | No persistent change; security log without token | wrong issuer/aud/ref/expiry |
| `POST /v1/organizations/{orgId}/changes/{changeId}/migration-proposals` | Session | Member+ and policy eligible | `migration.service.requestProposal` | Insert requested proposal + job + audit | unresolved impact and disabled AI policy |
| `GET /v1/organizations/{orgId}/migration-proposals/{proposalId}` | Session | Member | `migration.service.getProposal` | Read proposal/patch/PR | patch contents redacted and scoped |
| `POST /v1/organizations/{orgId}/migration-proposals/{proposalId}/approve-pr` | Session | Owner/admin or explicit policy role | `migration.service.approveDraftPr` | Record approval, enqueue PR creation, audit | base SHA, repository, allowed path binding |
| `GET /v1/organizations/{orgId}/migration-proposals/{proposalId}/verification` | Session | Member | `verification.service.listForProposal` | Read run/checks | stale SHA and missing checks |
| `POST /v1/webhooks/github` | GitHub HMAC | Valid signature and delivery ID | `github-installation.service.receiveWebhook` / `verification.service.ingestEvent` | Durable delivery dedupe + outbox | invalid signature, replay, out-of-order |
| `GET /health/live` | None | Infrastructure probe | no service | no DB requirement | responds while process is alive |
| `GET /health/ready` | None | Infrastructure probe | dependency readiness | DB/queue/config checks | 503 when required dependency is unavailable |

## Mandatory behavior for every tenant route

1. Resolve session or machine identity before tenant authorization.
2. Derive organization membership from verified server-side identity; never trust organization ID in body as proof of access.
3. Load parent resource with organization predicate; do not first load by global ID and then trust it.
4. Use transaction-local DB context; clear automatically at transaction completion.
5. Apply role/policy check at service layer even when UI hides a button.
6. Emit audit event for security-sensitive mutations.
7. Use idempotency for retriable create/trigger operations.
8. Return stable error envelope with correlation ID and safe details only.

## Idempotency scope

- `POST /organizations`: user ID + operation + idempotency key.
- Repository sync: organization + repository + idempotency key.
- Contract sync: organization + source + idempotency key.
- Analysis run: organization + repository + contract pair + commit SHA + idempotency key.
- Report ingestion: registered workflow + repository ID + commit SHA + report digest.
- Migration proposal: organization + change + repository + base SHA + idempotency key.
- PR creation: proposal ID + base SHA + approved patch hash.

Same key and same normalized request returns the original receipt. Same key and different request returns `IDEMPOTENCY_CONFLICT`.

## Error mapping

Use `docs/29_API_ERROR_AND_STATE_CATALOG.md` as the canonical error catalogue. Route modules must not invent one-off error names. Any new stable API error requires a catalogue update, OpenAPI response update and tests.


---

# 38 — Blueprint Validation Report

**Validation date:** 10 December 2026  
**Scope:** Planning artifacts, machine-readable contracts, design wireframes and SQL text inspection.  
**Result:** Planning artifact checks passed; application build and database migration execution remain unperformed.

## Checks completed

| Check | Result | Evidence / limitation |
|---|---|---|
| JSON syntax | Passed | All `.json` files parsed successfully. |
| JSON Schema meta-schema | Passed | `analysis-report.schema.json`, `parallax.config.schema.json` and `event-envelope.schema.json` passed JSON Schema Draft 2020-12 meta-schema checks. |
| YAML syntax | Passed | OpenAPI, Compose and GitHub Actions example YAML parsed successfully. |
| SVG XML syntax | Passed | All four SVG wireframes parsed as XML. |
| OpenAPI operation IDs | Passed | 29 operations; operation IDs unique. |
| OpenAPI path parameters | Passed | Every `{pathParameter}` has a declared required parameter at path or operation level. |
| OpenAPI external report schema reference | Passed | `./analysis-report.schema.json` exists alongside the API contract. |
| File manifest uniqueness | Passed | 365 explicit file paths in the manifest; no duplicate path rows. |
| Target tree completeness | Passed | The generated exact target tree contains the same 365 paths listed in the exact manifest. |
| SQL text sanity | Passed, limited | No accidental replacement tokens such as `\\1`/`\\2`; table/constraint references reviewed textually. |

## Checks not performed

- PostgreSQL migrations were **not** executed against a live PostgreSQL 17 instance.
- RLS policies, SECURITY DEFINER functions, composite foreign keys and role grants are **not database-qualified**.
- No npm install, lockfile generation, Next.js build, Fastify build or worker build was performed for the planned new repository.
- No actual SDK adapter has been selected or tested against an authorized customer repository.
- No GitHub App was created; webhook, OIDC, PR and CI verification flows are specifications only.
- No cloud infrastructure was deployed; Terraform files are a target plan, not provisioned resources.
- No trademark/domain clearance for PARALLAX, npm scope or repository slug is established by this technical blueprint.

## Important implementation prerequisites

1. Run all three SQL migrations on a clean PostgreSQL instance and fix any syntax, ownership, cascade or policy issues before enabling hosted tenants.
2. Test RLS with actual non-owner runtime roles, missing context, organization discovery and connection-pool reuse.
3. Run OpenAPI lint and generate/check typed clients against the exact API contract.
4. Generate a fresh npm lockfile under the chosen Node 26 patch and run clean `npm ci`, lint, typecheck, unit/integration tests and production builds.
5. Choose the first API provider/SDK only after customer interviews and authorized repository evidence.
6. Run the CLI analyzer against a manually adjudicated corpus and publish precision/recall with sample sizes and limitations.

## Interpretation

Passing these checks means the written blueprint and static artifacts are structurally consistent enough to begin implementation. It does not mean the application is implemented, secure, deployable, scalable or production-ready.


---

# ADR-001 — Monorepo and Modular Monolith

**Status:** Accepted for MVP.

## Context
One product shares domain schemas across CLI, web, API and worker. Splitting repositories/services early increases coordination and deployment burden.

## Decision
Use npm workspaces in one `parallax-platform` repository. Deploy web, API and worker as separate processes from shared packages. Keep domain logic in packages and avoid network calls between internal modules.

## Consequences
- Shared types and contracts are easy to version.
- Build/test graph must avoid circular dependencies.
- Large services may be split later based on measured need.


---

# ADR-002 — Local-First CLI

**Status:** Accepted for MVP.

## Context
Repository source is sensitive and customer trust is a core adoption barrier.

## Decision
Contract comparison and repository scanning execute locally or in customer-controlled CI. No source upload occurs unless customer explicitly configures a cloud-reporting action. Cloud receives only a validated/minimized report.

## Consequences
- Early value exists without SaaS account.
- Cloud impact analysis depends on report ingestion.
- CLI output schema must be versioned and forward-compatible.


---

# ADR-003 — Evidence-First Contract-to-Code Graph

**Status:** Accepted for MVP.

## Context
Generic AI inferences are not enough to justify a claim that customer code depends on a changed API field.

## Decision
Every graph edge records evidence kind, rule, adapter version, source location or contract pointer, commit/hash and confidence. AI cannot create or upgrade confirmed confidence.

## Consequences
- More engineering effort per confirmed mapping.
- Honest uncertain/unsupported states.
- Reproducible debugging and audit history.


---

# ADR-004 — TypeScript Compiler API Bridge

**Status:** Accepted provisionally; re-evaluate after TypeScript 7.1 stable.

## Context
TypeScript 7.0 is the native compiler and its official announcement says it does not yet ship a programmatic API. TypeScript 7.1 introduces a new API but is release-candidate on 10 December 2026.

## Decision
Use the stable TypeScript 6 compatibility API behind `CompilerHostAdapter` for AST/type-checking. Do not let analyzer rules import compiler internals directly. Use TypeScript 7 native `tsc` only as a separate build/typecheck executable if needed. A 7.1 migration spike must compare findings/golden outputs before switching.

## Consequences
- Temporary two-toolchain setup may be required.
- Compatibility adapter adds a small abstraction cost.
- Analyzer stays insulated from compiler API changes.


---

# ADR-005 — Customer-Controlled Source Analysis and CI

**Status:** Accepted for MVP.

## Context
Executing arbitrary customer repository code in a shared platform environment creates a major isolation and security burden.

## Decision
Customer GitHub Actions or a customer-managed runner performs repository analysis, tests and build commands. PARALLAX SaaS orchestrates and records results but does not execute customer scripts in shared infrastructure.

## Consequences
- Customer must add/authorize a workflow.
- Exact runner context and report provenance must be recorded.
- Hosted autonomous execution is out of MVP scope.


---

# ADR-006 — PostgreSQL-Backed Job Queue

**Status:** Accepted for MVP, subject to load test.

## Context
MVP async jobs are moderate in volume and PostgreSQL is already required.

## Decision
Use pg-boss with PostgreSQL. Persist domain state and outbox records transactionally. Dispatcher/worker handlers are idempotent. Do not add Redis/Kafka at MVP.

## Consequences
- Fewer infrastructure dependencies.
- Database load must be monitored.
- Revisit if queue latency, throughput or workload isolation becomes a measured bottleneck.
