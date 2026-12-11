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
