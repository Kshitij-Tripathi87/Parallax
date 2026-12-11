# 20 — Canonical API Contract Coverage and Remaining Schema Work

## 1. Canonical contract

`contracts/parallax-api.v1.openapi.yaml` is the canonical consolidated control-plane API contract. It is OpenAPI 3.1.0 and contains 67 operations across 58 paths. It consolidates the original platform contract with the backend/AI screen routes. `docs/appendix-historical-api-addendum.md` remains as a historical design delta only; applications and generated clients must use the consolidated contract.

The contract is organized around the existing console surfaces: identity/workspaces, overview/search/notifications, GitHub/repositories, integrations/contracts, changes/analysis, evidence graph/coverage, AI/migrations, verification, policies/trusted workflows/CLI bootstrap, webhooks and health/metrics.

## 2. Validation performed for this pack

- Parsed YAML successfully.
- Checked all internal `#/components/...` references resolve.
- Checked all 67 `operationId` values are unique.
- Checked all path-template parameters are represented as required parameters.
- Retained the original 29 operations and added the missing console/AI operations from the API catalog.

This is static contract validation, not a live server/client conformance test. It does not prove that route handlers exist, that PostgreSQL migrations apply, or that the API can be deployed.

## 3. Schema maturity

The contract has explicit request schemas for key mutating flows: organization, invitations, memberships, integrations, contract sources, change state, migration proposals, AI feedback, trusted workflows and policies. Some read-model responses still use a generic resource/page envelope so that the first server skeleton can be generated without prematurely freezing every field. Those response envelopes must be replaced by explicit route-specific schemas before a production API release.

A route is not production-complete until:
1. request schema is exact and rejects unknown fields where appropriate;
2. response schema is exact and excludes secrets/internal fields;
3. auth scheme and action authorization are specified;
4. idempotency and concurrency behavior are specified;
5. error status and stable error code are specified;
6. route/service/persistence tests exist;
7. OpenAPI conformance is tested against the running API.

## 4. Generated client policy

Generate or derive frontend and CLI API types from the canonical contract. Do not hand-maintain duplicate request/response interfaces where code generation is feasible. If runtime TypeBox schemas are the source of truth, add CI drift checks that compare the generated OpenAPI output to the checked-in canonical contract.

## 5. Release gates

- No generic `GenericObject` may remain as a request body for a mutating business operation.
- Critical responses (overview, change detail, migration detail, verification detail, policies and organization settings) must use explicit response schemas.
- `operationId` uniqueness and `$ref` resolution remain CI checks.
- Contract diff is reviewed as part of every API release.
- Breaking changes require a versioned API migration and compatibility tests.
