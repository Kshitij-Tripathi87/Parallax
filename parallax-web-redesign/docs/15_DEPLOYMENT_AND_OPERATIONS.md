# 15 — Deployment, Operations and Production Qualification

## 1. Environments

- Local developer environment via Docker Compose (PostgreSQL, optional object store emulator).
- CI ephemeral environment for unit/integration/E2E.
- Staging with separate secrets, database and GitHub App sandbox.
- Production in one selected region after pilot requirements/data-residency decision.

## 2. Proposed cloud topology

Portable container images deployed on managed container service (AWS ECS Fargate is the default reference architecture, not a mandatory vendor lock). Managed PostgreSQL, private S3 bucket, KMS, Secrets Manager, WAF/load balancer, managed DNS and email provider. No EKS/Kubernetes for MVP. Deploy web/API/worker separately as containers; worker concurrency is independently configurable.

## 3. Process health

- `/health/live`: process event loop is alive; no dependency checks.
- `/health/ready`: database, queue and required configuration verified; returns 503 if not ready.
- Worker heartbeat and queue-age metrics.
- Graceful shutdown stops accepting new jobs and releases locks safely.

## 4. Observability

Structured JSON logs with request/job correlation ID, tenant ID (opaque), resource IDs, state and duration. Never log tokens, source code, prompts, secrets or full webhook payloads. OpenTelemetry traces cover HTTP → DB → outbox → worker → GitHub provider. Metrics: request latency/error, queue wait/run time, retry counts, source sync status, parser failures, analysis duration, report size, webhook duplicates, GitHub API rate limits and verification lag.

## 5. Backup/recovery

- Automated encrypted database backups/PITR per managed service capability.
- Object storage versioning and lifecycle policy.
- Document RPO/RTO only after tested configuration.
- Quarterly restore drill initially; increase frequency with risk/customer requirements.
- Key backup/recovery and rotation procedure.
- Test restore into isolated environment and compare integrity hashes.

## 6. Release/rollback

- Immutable container images tagged by commit SHA.
- Database migrations reviewed and run as release step.
- Backward-compatible expand/migrate/contract migration pattern.
- Feature flags for new analysis rules and migration generation.
- Rollback procedure for each service and migration; destructive schema changes require forward-fix plan.

## 7. Incident response

Runbooks: DB unavailable, GitHub webhook failure, GitHub token/key rotation, worker backlog, object-store outage, model provider outage, cross-tenant access suspicion, secret leak, incorrect migration PR and data deletion failure. Assign owner, detection signals, containment, customer communication, recovery and post-incident review.

## 8. Production qualification checklist

- [ ] Tenant isolation and RLS tests pass.
- [ ] GitHub permissions and app security reviewed.
- [ ] Webhook signature/replay/idempotency pass.
- [ ] SSRF/egress controls pass.
- [ ] Data deletion path and backup expiry documented.
- [ ] Backup restore drill complete.
- [ ] Alerting and incident runbooks exercised.
- [ ] Load and abuse tests completed.
- [ ] Secret/dependency/SBOM review completed.
- [ ] Privacy terms, DPA and subprocessor list complete.
- [ ] Public SLO/availability claims measured and approved.
- [ ] Production support and escalation ownership assigned.

A controlled pilot may run before all enterprise certification programmes are completed, but it must have an explicitly limited scope and cannot be marketed as fully production-qualified beyond demonstrated controls.
