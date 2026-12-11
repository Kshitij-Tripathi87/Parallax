# 22 — Backend and AI Implementation Handoff: First Sprint

## Goal

Establish a runnable development baseline and prove the vertical slice from a CLI/customer-CI report into the live console. Do not begin with all AI features or the entire resource catalog.

## Repository bootstrap order

1. Import the dual-theme console into the canonical monorepo unchanged.
2. Create pnpm workspace and TypeScript project references.
3. Create `packages/contracts`, `packages/domain`, `packages/config`, `packages/db`.
4. Create `apps/api` and `apps/worker` shells.
5. Add PostgreSQL local compose and migration runner.
6. Add canonical OpenAPI/schema validation job.
7. Add runtime env validation; startup must fail if required secrets/config are absent.
8. Add a fake AI provider for tests; no live model key required for unit tests.
9. Add OpenTelemetry trace/correlation context and safe structured logs.
10. Connect one screen (Overview) to a typed API client and replace its demo data behind an explicit development fixture provider.

## First vertical slice

`CLI analysis report -> OIDC identity validation -> report ingestion -> normalized analysis run -> graph/impact read model -> Changes/Impact UI`.

This slice proves backend tenancy, report trust, persistence, graph provenance and frontend data integration before model calls are added.

## First AI slice

After the vertical slice is stable:

`Change detail -> policy gate -> evidence bundle -> redaction -> Responses API -> strict change-explanation schema -> evidence-reference validator -> persisted explanation -> UI evidence chips`.

Use a fake provider in CI and a small approved live-model smoke test in a non-production project. Never require network/model access for deterministic unit tests.

## Sprint acceptance

- Fresh clone installs with frozen lockfile.
- Web, API and worker start locally.
- PostgreSQL migrations apply from empty DB.
- A non-owner runtime DB role is used for application traffic.
- Tenant isolation integration test passes.
- Canonical OpenAPI has no unresolved local references or duplicate operation IDs.
- A synthetic but structurally representative CLI report is authenticated using a test OIDC verifier and ingested idempotently.
- Overview/Changes queries are served by the API, not the frontend fixture.
- Fake AI explanation returns schema-valid output, and an invented evidence ID is rejected.
- No raw repository code or provider secret appears in logs.

## Do not include in first sprint

- Automatic migration patch generation.
- GitHub PR write permission.
- Full-text/vector search.
- Kubernetes or Kafka.
- Platform-hosted customer code execution.
- Chat-first UI.
- Billing/enterprise SSO.

## Definition of complete

The sprint is complete only when acceptance tests run in CI from a clean checkout. A successful local manual demo is insufficient.
