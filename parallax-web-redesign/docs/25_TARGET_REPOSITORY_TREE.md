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
