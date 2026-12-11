# 19 — Legacy IRE Prototype Reconciliation

## 1. Reference status

The local archive `reference/legacy-ire-starter-reference.zip` preserves the prior starter pack, including its environment and package-manager configuration files. It includes an early CLI prototype, illustrative Next.js dashboard, Fastify readiness scaffold, domain types and a proposed SQL migration. Its status note recorded 8 passing CLI tests. Workspace, SDK, database, GitHub, AI and cloud qualification were still open.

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
