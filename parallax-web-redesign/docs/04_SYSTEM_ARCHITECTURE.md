# 04 — System Architecture

## 1. Architecture style

A monorepo with a modular TypeScript backend, a separate worker process, a Next.js web application and a distributable local CLI. Modules have explicit interfaces; deploy only a small number of processes. No Kafka, Kubernetes, graph DB or vector DB in the initial release.

## 2. Trust boundaries

### Customer environment
- Repository working tree.
- Parallax CLI and SDK adapter.
- Customer GitHub Actions runner.
- Test/build commands chosen by the customer.
- Optional local code patch application.

### Parallax cloud
- Identity and organization membership.
- GitHub App installation metadata.
- Contract source metadata and allowed spec documents.
- Change history and sanitized evidence report.
- Migration proposal metadata.
- PR/check state and audit history.

Cloud must not run arbitrary repository scripts or package lifecycle hooks. The CLI itself must not execute code from the scanned repository.

## 3. Deployable processes

1. `web`: Next.js Console.
2. `api`: Fastify HTTP server, auth/session, REST API, GitHub webhook receiver.
3. `worker`: pg-boss workers for contract sync, report normalization, notifications and lifecycle processing.
4. `cli`: local executable package; not a cloud process.
5. PostgreSQL and private object storage are managed services.

## 4. Package boundaries

- `domain`: pure domain primitives and state transitions.
- `contracts`: TypeBox runtime schemas, JSON Schema artifacts and API DTOs.
- `db`: Drizzle schema, migrations and repositories.
- `openapi`: parser, validation, canonicalization and local ref resolution.
- `change-engine`: deterministic rules and stable change identities.
- `sdk-core`: adapter contracts and capability registry.
- `typescript-analyzer`: compiler API bridge, AST indexing and type evidence.
- `evidence-graph`: graph nodes, edges, provenance and stable IDs.
- `impact-engine`: graph traversal and confidence policy.
- `migration-engine`: bounded AI proposals, patch validation and policy checks.
- `github`: App auth, installation token provider, GitHub API and webhooks.
- `verification`: CI event normalization and exact commit association.
- `security`: SSRF controls, redaction, tenant context and request limits.
- `observability`: structured logs, traces and metric names.

No business rule should live in a React component, HTTP route handler or job adapter.

## 5. Request lifecycle

HTTP route → schema validation → authentication → organization authorization → domain service → repository transaction → outbox event → API response. Heavy work is enqueued; workers perform it asynchronously. API request handlers do not perform repository scans or AI generation.

## 6. Event lifecycle

Domain transaction writes state and outbox event atomically. Dispatcher publishes a pg-boss job using stable idempotency key. Worker claims job, checks current state and input hashes, runs idempotent handler, persists output, marks event delivered. Duplicate delivery is harmless.

## 7. Scaling path

Scale processes independently only when measured bottlenecks require it:
- Web replicas for read traffic.
- API replicas for webhook/request concurrency.
- Worker concurrency by job type.
- Separate analyzer worker only if customer-runner or report-ingestion patterns change.
- PostgreSQL partitioning only after table size/retention metrics require it.

## 8. Architecture diagrams

See `architecture/system-context.mmd`, `architecture/change-to-evidence-sequence.mmd` and `architecture/deployment-topology.mmd`.
