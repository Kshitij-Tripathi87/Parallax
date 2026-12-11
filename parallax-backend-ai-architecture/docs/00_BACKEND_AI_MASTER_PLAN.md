# 00 — PARALLAX Backend and AI Master Implementation Plan

**Product:** Parallax API Dependency Intelligence & Reliability Platform  
**Status:** Proposed implementation baseline  
**Version:** 1.0  
**Applies to:** Existing dual-theme Parallax Console, CLI, backend API, worker, intelligence packages and AI layer.

## 1. Executive decision

Build Parallax as an evidence-first dependency reliability system. The current web console is the operational interface; the backend is the authoritative system of record; the CLI/customer CI runner is the repository analysis and verification boundary; and AI is a bounded intelligence capability inside the deterministic workflow.

The product must do six things reliably:

1. **Detect** a new upstream API contract version or an approved contract change.
2. **Understand** the relationship between API operation/schema elements, supported SDK operations, application symbols and tests.
3. **Assess** impact, structural risk, confidence, test coverage and uncertainty as separate dimensions.
4. **Adapt** by proposing a constrained migration and, when policy permits, preparing a patch.
5. **Verify** the exact resulting commit through customer-controlled CI.
6. **Prove** the result with versioned provenance, checks, actor/action history and immutable-by-append audit records (not a claim of cryptographic immutability).

The product's differentiating asset is the **Contract-to-Code Evidence Graph**. It is not an LLM-generated guess graph. Every graph relationship must carry machine evidence or an explicitly identified human confirmation.

## 2. User-facing surfaces and backend responsibility

| Existing console surface | Backend responsibility | AI responsibility |
|---|---|---|
| Overview | Aggregate workspace metrics, health, recent changes, recent migrations, verification activity | Optional short executive summary from facts already in the response; never make metrics up |
| Changes | Filtered change feed, structural diff, impact and provenance detail | Explain the change, summarize consequences, identify uncertainties |
| Integrations | Provider, contract source, repo mapping, last sync and health | Explain stale/unsupported sources; suggest missing mappings for human confirmation |
| Migrations | Proposals, patch artifacts, PR metadata and approval state | Produce migration plan and bounded patch proposal |
| Verification | Runs, exact tested SHA, check results, freshness and evidence export | Summarize failures and suggest diagnostics; cannot mark success |
| CLI | Install/config docs, trusted workflows, run/report history | Optional CLI explanation and findings summary; local analysis stays deterministic |
| Analysis Runs | Queue/run lifecycle, worker state, report ingestion and failures | No free-form AI call needed for ordinary run creation |
| Policies | Versioned org policy, decisions and audit | Explain policies and suggest safe changes; user approval required to modify them |
| Settings | Members, GitHub App, integrations, API sources, security and notification settings | No AI authority over security settings |

No generic chat-first product is required for MVP. AI appears contextually in Change Detail, Impact Detail and Migration Detail. A later “Ask Parallax” assistant may query the evidence graph through read-only tools.

## 3. Recommended deployable architecture

1. `web`: existing Next.js console, dual theme.
2. `api`: Fastify 5 TypeScript modular monolith, REST + SSE, auth, authorization, webhooks.
3. `worker`: Node.js process running `pg-boss` handlers for contract sync, report normalization, graph persistence, AI tasks, PR orchestration, notifications and retention.
4. `cli`: local executable package and GitHub Actions integration.
5. Managed PostgreSQL 18, private object storage, KMS/secrets manager and telemetry backend.
6. AI provider adapter: OpenAI Responses API first; no hidden provider switching.

Do not introduce Kafka, Kubernetes, a graph database, a vector database, a custom model, or a Parallax-hosted arbitrary-code execution platform for MVP.

## 4. Technology baseline

| Layer | Decision | Notes |
|---|---|---|
| Web | Existing Next.js App Router + React + TypeScript | Preserve current interface and dual-theme tokens |
| API | Fastify 5 + TypeScript | Thin route handlers, schema validation/serialization, plugin encapsulation |
| Worker | Node.js + pg-boss | Separate process; bounded concurrency per job type |
| DB | PostgreSQL 18 | Source of truth, tenant RLS, transactional outbox |
| ORM/query | Drizzle + explicit SQL for RLS/complex constraints | Never rely on ORM alone for security invariants |
| Job queue | pg-boss | At-least-once handler design; idempotent effects |
| API contracts | OpenAPI 3.1 baseline + versioned JSON Schema | Compatibility spike for 3.2.1; do not claim before tests |
| Code analysis | TypeScript compiler bridge + SDK-specific adapters | Keep compiler API behind an internal interface |
| AI | OpenAI Responses API adapter | Strict structured outputs; `store: false`; provider-specific adapter |
| AI evaluation | Promptfoo + Parallax-specific golden corpus | Model variability requires evaluation, not vibe checks |
| Observability | OpenTelemetry | Trace ID flows from HTTP request to job to AI call to GitHub/CI event |
| Deployment | Managed containers + managed PostgreSQL/object storage | Reference deployment in AWS; region selected by customer requirements |

Exact versions must be locked in the repository lockfile after install/build validation. Version drift is managed through dependency update PRs and a compatibility matrix.

## 5. Critical operating principles

- Static rules own contract structure and severity classification.
- SDK adapters and the compiler/type checker own evidence-backed code mapping.
- AI may explain, rank investigation tasks, propose migration steps and draft patches, but cannot create confirmed graph edges.
- AI cannot mark a run verified or change a policy.
- Customer CI is the authority for the checks it actually ran; Parallax records the result and scope, not a universal correctness claim.
- A PR is never merged by Parallax in MVP.
- Failed, skipped, cancelled, timed-out, missing and stale checks remain distinct.
- A missing or failed contract source sync never means “no change”.
- All tenant operations are scoped server-side, with PostgreSQL RLS as defence in depth.
- No raw repository upload by default. AI source-context transfer requires explicit organization policy and data minimization.
- No chain-of-thought storage. Persist structured outputs, evidence references, prompt/model versions and usage metadata only.

## 6. End-to-end reference flow

```mermaid
sequenceDiagram
  participant P as API Provider
  participant W as Parallax Worker
  participant DB as PostgreSQL
  participant C as Change/Impact Engine
  participant AI as AI Orchestrator
  participant G as GitHub App
  participant CI as Customer GitHub Actions
  participant UI as Parallax Console
  P->>W: New contract version / scheduled sync
  W->>DB: Persist source result + contract version
  W->>C: Canonicalize and diff versions
  C->>DB: Store deterministic changes
  C->>DB: Store evidence graph / impact records
  C->>AI: Enqueue bounded explanation if policy enabled
  AI->>DB: Store structured explanation + provenance refs
  UI->>DB: Read changes and impact via API
  UI->>AI: Request migration proposal (user action)
  AI->>DB: Store plan/patch proposal; require policy gate
  UI->>G: Approve draft PR action
  G->>DB: Store PR metadata and commit SHA
  CI->>W: OIDC-authenticated report / checks
  W->>DB: Verify exact commit + checks
  UI->>DB: Display state and evidence
```

## 7. What “autonomous” means in Parallax

MVP autonomy means the system can monitor approved sources, compare versions, identify evidence-backed impacts, generate an explanation, prepare a migration proposal and create a draft PR after the correct approval. It does **not** mean the model can freely run commands, change production, merge code, modify organization security settings or invent facts.

Autonomy is policy-configurable:

- `observe`: detect and report only.
- `recommend`: create impact/explanation and migration plan.
- `propose`: generate a patch artifact after an explicit request or approved trigger.
- `draft_pr`: create a draft PR after policy and action approval.
- `auto_propose_low_risk`: optional future feature, never auto-merge.

## 8. Delivery gates

| Gate | Required outcome | Not sufficient |
|---|---|---|
| G0 Foundation | Reproducible repo, CI, DB migration tests, API schema check | A folder tree or mock screens |
| G1 Deterministic analysis | Contract diff + one real SDK adapter + evidence graph | LLM summary alone |
| G2 Backend integration | Auth, tenant boundaries, persisted analysis, live UI data | Local-only fixtures |
| G3 AI assistance | Validated schema outputs, prompt evals, policy, privacy controls | A single successful demo call |
| G4 Migration | Scoped patch, deterministic validation, reviewable draft PR | LLM-generated diff without tests |
| G5 Verification | Exact commit checks, stale-state logic, replay-safe reports | “CI was green” without SHA binding |
| G6 Production qualification | Security, recovery, privacy, load and operational evidence | Successful local deployment |

## 9. Explicit exclusions

No chat-based autonomous coding agent, no general repository indexing SaaS, no universal API crawler, no hosted shell, no code interpreter with arbitrary customer code, no MCP write tools, no automatic production merge, no fine-tuned model and no multi-agent swarm in MVP.
