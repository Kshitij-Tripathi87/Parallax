# 11 — Deployment, Observability, Performance and SRE

## 1. Reference production deployment

Use managed services and containers. Do not deploy Kubernetes for the MVP.

### Reference AWS topology

- CloudFront + AWS WAF + ALB.
- ECS Fargate service for Next.js web.
- ECS Fargate service for Fastify API.
- ECS Fargate service for worker pools (same image, different queue subscriptions/concurrency config).
- RDS for PostgreSQL 18 Multi-AZ; private subnet, no public DB ingress.
- S3 private bucket with SSE-KMS and lifecycle rules for approved artifacts.
- KMS for envelope encryption/key rotation.
- Secrets Manager for GitHub App private key, AI provider API key, session secrets and database credentials.
- CloudWatch logs/metrics or an OpenTelemetry collector exporting to the selected observability provider.
- ECR for signed images; CI deploy by immutable image digest.
- Route53/ACM for DNS/TLS.

This is a reference deployment, not a claim that AWS is the only provider. Select region after customer geography, data residency, latency and cost review. Start in one region with customer-configurable residency disclosures; multi-region active-active is not MVP.

## 2. Environments

| Environment | Purpose | Data |
|---|---|---|
| Local | Compose/dev containers | Synthetic fixtures only |
| CI | Unit/integration/security jobs | Synthetic ephemeral DB |
| Staging | Release candidate and GitHub test app | Dedicated test organization, non-production repos |
| Production | Customer workloads | Real tenant data under retention and security policy |

No production DB snapshots copied into local/staging. Use separate GitHub Apps, webhook secrets, model provider projects and KMS keys per environment.

## 3. Container topology

- Web image: Next.js standalone deployment.
- API image: Fastify server.
- Worker image: same package build or worker-specific image, no public ingress.
- Migration image/job: separate release command; migration DB role not present in API runtime.
- CLI: npm distribution, package provenance/SBOM/signature process.

Run as non-root, read-only filesystem where possible, drop capabilities, no privileged mode, seccomp/AppArmor defaults, pinned base image digests and patched runtime.

## 4. Health and readiness

- `/health/live`: event loop/process liveness only.
- `/health/ready`: database connection, required config and queue connectivity readiness. No external AI provider call; readiness must not fail just because model provider is down, since deterministic platform remains useful.
- Worker heartbeat and queue age metrics separate from API health.
- GitHub webhook ingress health separate from AI task health.

## 5. Observability

OpenTelemetry trace context is propagated across:
- inbound HTTP request;
- service call;
- DB transaction;
- outbox event;
- pg-boss job;
- contract source fetch;
- analysis report ingestion;
- AI provider request;
- GitHub API request;
- webhook/check ingestion.

Mandatory trace attributes: `org_id` as non-sensitive opaque ID, resource type/id, job type, task type, model profile, prompt version, provider/model, correlation ID. Avoid high-cardinality personal data. Do not attach source code, raw prompts, API tokens, OIDC JWTs, private keys or raw contract payloads to spans/logs.

### Metrics

API: request rate, p50/p95/p99, error rate, rate-limits, session failures.  
DB: connection pool wait, query latency, deadlocks, locks, replication lag, disk.  
Queue: queued count, oldest job age, handler duration, retry/DLQ, worker heartbeat.  
Contract: fetch success, source freshness, parse failure, new-version rate.  
Analysis: report acceptance, report rejection, graph size, unresolved mapping.  
AI: per-task latency, tokens, cost, cache metrics, schema failures, provider errors, source-context egress count.  
GitHub: API rate-limit remaining, webhook delay, installation revocations, PR create failures.  
Verification: stale SHA rate, missing checks, report-to-check delay.

## 6. Initial SLO proposal

These are targets for load testing and pilot qualification, not established service promises.

| Indicator | Initial target |
|---|---|
| API availability | 99.5% pilot target; 99.9% only after operational evidence |
| Read API p95 | < 350 ms for normal list/detail payloads |
| Overview p95 | < 600 ms |
| Queue acceptance p95 | < 300 ms |
| SSE update delay | < 5 seconds after persisted event under normal load |
| AI explanation p95 | < 12 seconds, excluding queue wait |
| Migration planning p95 | < 35 seconds |
| AI patch proposal p95 | < 75 seconds excluding customer CI |
| Backup RPO | 15 minutes target |
| Recovery RTO | 4 hours target |

SLOs require synthetic load and measured production telemetry; do not publish as guarantee before measurement.

## 7. Backup and recovery

- Managed Postgres automated backups + point-in-time recovery.
- S3 versioning/object lock only if retention/compliance needs justify it; do not claim immutable without enabling and testing controls.
- Backup encryption and separate key recovery procedure.
- Restore drills at least quarterly after production launch.
- Document RPO/RTO for customers.
- Ensure DB RLS is not silently filtering backups; backup runs using a privileged, audited backup role and restore tests verify row counts.
- Reconcile outbox/jobs after restore; idempotency protects duplicate execution.

## 8. Rate limits and backpressure

- Per org request and job quotas.
- Per provider GitHub rate limit and installation-level token bucket.
- AI concurrency limit and budget reservation.
- Contract fetch limits by host.
- Worker concurrency by queue; critical event ingestion cannot be starved by AI workloads.
- Backpressure returns 429/503 with `Retry-After` and stable error codes.
- SSE client reconnection capped with jitter; fallback polling.

## 9. Deployment/release procedure

1. CI tests and security scanning complete.
2. Build SBOM; scan dependency/container; sign image.
3. Deploy schema expand migration using migration role.
4. Deploy API/worker/web compatible with expanded schema.
5. Run smoke and readiness checks.
6. Enable new capability behind feature flag for internal tenant.
7. Run canary/eval job.
8. Roll forward or disable feature flag; schema contraction happens in later release.
9. Record release version, image digest, DB migration version, model/prompt config version.

No auto schema migration on process boot.

## 10. Incident runbooks

Required runbooks:
- DB unavailable/connection pool exhaustion.
- Queue backlog/DLQ growth.
- GitHub App key rotation or compromise.
- Webhook delivery failure/replay.
- Contract source SSRF/security alert.
- AI provider outage/rate limit/cost spike.
- AI data egress policy violation.
- Tenant data exposure suspicion.
- Object storage outage/deletion.
- Verification false-green incident.
- Bad prompt/model rollout.
- PR created against stale base SHA.
- Customer deletion and backup expiry.

Every runbook specifies detection, severity, customer communication, containment, recovery, data preservation and post-incident review.
