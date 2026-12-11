# 00 — Executive Decisions and Technical Baseline

## 1. Product decision

Build a local-first CLI and deterministic evidence engine first. Add a hosted control plane after a selected SDK adapter can accurately map a real upstream contract change to consumer application code.

## 2. Positioning

**PARALLAX — API Dependency Intelligence & Reliability.**

Promise: **Know what changed upstream. Know what it affects. Know whether the proposed repair passed the checks that actually ran.**

Do not position PARALLAX as an API changelog, generic AI code reviewer, generic coding agent, universal connector platform or autonomous production deployer.

## 3. Architecture decisions

| Decision | Locked direction | Reason / boundary |
|---|---|---|
| Repository | `parallax-platform` monorepo | One coordinated product, shared contracts, domain types and tests |
| Package manager | npm workspaces | Minimizes migration from the existing starter; commit lockfile |
| Runtime | Node.js 26 Active LTS | Current LTS line as of plan date; review at each major runtime update |
| Web | Next.js 16 App Router | Officially supported active LTS line; React server components where useful |
| Backend | Fastify modular monolith | Clear API boundary without premature microservices |
| Worker | Separate Node process | Long-running jobs never run in request handlers |
| Database | PostgreSQL | System of record for tenant metadata, state, graph and evidence |
| ORM/migrations | Drizzle | SQL-visible schema and controlled migrations |
| Queue | pg-boss over PostgreSQL | Avoid Redis/Kafka at MVP; evaluate throughput before changing |
| Source analyzer | Adapter over TypeScript compiler API | Compiler API is version-sensitive; isolate behind `CompilerHostAdapter` |
| Compiler API | TypeScript 6 compatibility API initially | TS 7.0 native compiler has no programmatic API; 7.1 API is still RC on plan date |
| OpenAPI | Support OAS 3.0/3.1 first; 3.2.1 qualification spike | Do not claim dialect support before parser + fixtures pass |
| Git | GitHub App | Fine-grained installation permissions and webhook events |
| CI execution | Customer-controlled GitHub-hosted Actions | PARALLAX does not execute customer code in shared infrastructure |
| AI | Provider adapter, opt-in per migration | AI proposes; deterministic validation and customer CI decide evidence |
| Graph persistence | Relational tables in PostgreSQL | No graph DB/vector DB until measured need exists |
| Object storage | Private S3-compatible object store | Store contracts and bounded artifacts, not whole repositories |
| Deployment | Managed containers + managed PostgreSQL | No Kubernetes/EKS for MVP |

## 4. Important TypeScript version decision

As of 10 December 2026, TypeScript 7.0 is the stable native compiler and does not expose the previous JavaScript programmatic API. TypeScript 7.1 has introduced a new API but is only at release-candidate status in current official announcements. For the first analyzer, use the stable TypeScript 6 compatibility package/API behind a local adapter. Do not couple analysis rules to compiler implementation details. Run an explicit compatibility spike before adopting TypeScript 7.1 stable.

The application build toolchain may use the supported stable TypeScript version compatible with Next.js. Exact versions are fixed only after install/build validation; no floating `latest` dependencies in the committed lockfile.

## 5. Naming decisions

- Brand: PARALLAX.
- Internal repo slug: `parallax-platform`.
- CLI binary: `parallax` as a working name, subject to npm/binary collision checks.
- Workspace scope: `@parallax/*` as an internal placeholder, not a claim that an npm scope is available or owned.
- App: Parallax Console.
- Product modules: Graph, Changes, Impact, Migrate, Verify.

## 6. What is intentionally not locked yet

- First provider and SDK: choose using customer discovery and authorized repository access.
- Commercial domain and public package scope: name/trademark/domain clearance.
- AI vendor: choose after a migration task and data-handling policy are established.
- Cloud region: choose based on pilot customers and data residency needs.
- Public SLO: do not publish until production telemetry and load tests exist.

## 7. Release gates

1. Technical alpha: local contract diff + real SDK adapter + evidence-backed impact report.
2. Customer MVP: authenticated control plane + GitHub App + customer CI + reviewable draft PR + exact commit verification.
3. Production SaaS: tenant isolation, backup/restore drills, incident response, security review, operational alerts, deletion controls and load testing all evidenced.

A calendar date, demo or green UI badge is not a qualification result.
