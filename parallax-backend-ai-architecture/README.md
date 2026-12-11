# PARALLAX Backend & AI Architecture Pack

**Version:** 1.0.0  
**Research snapshot:** 10 December 2026  
**Status:** Implementation specification; backend and AI services are not yet implemented or production-qualified.

This pack defines the backend, AI, data, security, integration, deployment and operational design needed to turn the existing dual-theme PARALLAX Console and CLI concept into a real customer product.

## Product boundary

PARALLAX detects supported upstream contract changes, maps them to SDK and application code using provenance-backed evidence, assesses impact and coverage, proposes bounded migrations and records customer-controlled verification against the exact tested commit.

**Core asset:** the Contract-to-Code Evidence Graph. Every relationship must be backed by deterministic analyzer evidence or an explicitly recorded human confirmation. AI output is explanatory or proposed—not a source of truth.

## Start here

1. `docs/00_BACKEND_AI_MASTER_PLAN.md` — complete decision summary and product boundary.
2. `docs/01_BACKEND_ARCHITECTURE.md` — deployable topology, modules, API/worker separation.
3. `docs/02_FRONTEND_BACKEND_INTEGRATION.md` — maps the actual console screens to API resources and UI states.
4. `docs/21_FRONTEND_COMPONENT_API_BINDINGS.md` — maps the supplied React component names to the backend endpoints and AI actions.
5. `docs/03_API_CATALOG_AND_PAYLOADS.md` — complete route catalog and response semantics.
6. `contracts/parallax-api.v1.openapi.yaml` — canonical consolidated OpenAPI 3.1 contract (67 operations, 58 paths).
7. `docs/04_DATABASE_AND_TENANCY.md` — tables, RLS, tenant integrity, retention.
8. `docs/05_ASYNC_WORKFLOWS_AND_STATE_MACHINES.md` — queue, outbox, lifecycle and retry model.
9. `docs/06_AI_SYSTEM_ARCHITECTURE.md` — AI policy, model routing and authority boundaries.
10. `docs/07_AI_WORKFLOWS_PROMPTS_AND_TOOLS.md` — task workflows, prompts, tool allowlist and patch safety.
11. `docs/08_MODEL_ROUTING_LATENCY_AND_COST.md` — smart/fast routing, budgets and latency objectives.
12. `docs/19_AUTONOMY_AND_AGENT_CONTROL.md` — exactly what can run autonomously and what always requires approval.
13. `docs/09_SECURITY_PRIVACY_AND_DATA_GOVERNANCE.md` — tenant security, code egress, GitHub and OIDC trust.
14. `docs/10_AI_EVALUATION_AND_TESTING.md` — deterministic, analyzer, AI and end-to-end evaluation gates.
15. `docs/11_DEPLOYMENT_OBSERVABILITY_AND_SRE.md` — reference deployment and runbooks.
16. `docs/12_BACKEND_AI_FILE_BY_FILE_MANIFEST.md` — target repository paths, responsibilities, exports, side effects and tests.
17. `docs/13_IMPLEMENTATION_BACKLOG_AND_ACCEPTANCE.md` — implementation phases and DoD.
18. `docs/14_PRODUCTION_READINESS_GATES.md` — qualification and release criteria.
19. `docs/15_DECISIONS_AND_OPEN_QUESTIONS.md` — decisions and unresolved customer-dependent choices.
20. `docs/16_SYMBOL_LEVEL_AI_AND_BACKEND_CONTRACTS.md` — interfaces and service contracts.
21. `docs/17_TECHNICAL_REFERENCES_AND_VERSION_POLICY.md` — external technical sources and dependency/version decisions.
22. `docs/18_ENVIRONMENT_CONFIGURATION_AND_SECRETS.md` — runtime environment and secret inventory.
23. `docs/20_API_CONTRACT_COVERAGE_AND_GAPS.md` — contract coverage, static checks and remaining schema work.
24. `docs/22_IMPLEMENTATION_HANDOFF_AND_FIRST_SPRINT.md` — concrete first engineering sprint.

## Canonical contracts and examples

- `contracts/parallax-api.v1.openapi.yaml` — canonical control-plane API.
- `contracts/ai/*.schema.json` — strict AI task output contracts.
- `contracts/events/domain-event.v1.schema.json` — durable event envelope.
- `architecture/*.mmd` — backend, AI orchestration, change-to-verification and trust-boundary diagrams.
- `examples/ai/` — model routing, Responses API adapter pseudocode and prompt versions.
- `examples/github-actions/` — customer-controlled CI/OIDC example.
- `examples/sql/` — PostgreSQL tenant RLS pattern.
- `evals/` — Promptfoo configuration and non-customer synthetic eval cases.
- `runbooks/` — production operations runbooks and incident procedures.

## Architecture decisions at a glance

- Existing Next.js dual-theme console remains the product shell; its demo data is replaced with typed API queries incrementally.
- Fastify 5 TypeScript modular monolith for synchronous API and authorization.
- Separate Node.js worker for durable background jobs.
- PostgreSQL 18 as the initial validated baseline; RLS and composite tenant keys are defense in depth.
- `pg-boss` backed by PostgreSQL and transactional outbox; handlers are idempotent and assume at-least-once delivery.
- GitHub App with minimum permissions; GitHub Actions OIDC for customer-run report upload.
- CLI/customer CI performs repository analysis and tests. PARALLAX cloud does not execute arbitrary customer repository code in MVP.
- OpenAI Responses API as first AI provider adapter; strict JSON Schema outputs, policy checks, evidence validation and cost limits.
- GPT-6.2 Sol for most structured reasoning; GPT-6.2 Astra for demanding migration planning/patch proposals; GPT-6 Luna optional only for evaluated, low-risk, tool-free classifications/summaries.
- AI cannot create confirmed evidence edges, change deterministic severity/confidence, modify policies, execute shell commands, merge PRs or mark checks passed.
- Human approval remains required for patch application/PR creation in MVP. Auto-merge and production deployment are excluded.

## Validation status

Static validation in this workspace includes JSON Schema meta-validation, YAML parsing, OpenAPI internal reference checks, operation ID uniqueness and required path parameter checks. These checks do not mean the application exists or the schemas are proven against a running server.

Not yet completed: backend implementation, DB migrations against live PostgreSQL, app dependency install/build, provider live-call qualification, GitHub App setup, end-to-end CI, security tests, restore drills, production deployment and SLO measurement.

## Naming and deployment note

PARALLAX is the selected internal working brand. Trademark/domain clearance remains a separate legal/commercial gate. Hostnames shown in examples are placeholders and must be configured after domain clearance.
