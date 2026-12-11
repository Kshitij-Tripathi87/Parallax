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
