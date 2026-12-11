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
