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
