# Runbook — Background queue backlog or worker stall

## Signals
- Queue age or pending count grows.
- Worker heartbeat is stale.
- Dead-letter count increases.
- Outbox rows are not dispatched.

## Immediate assessment
1. Identify affected queue classes: contract sync, report ingest, graph, AI, GitHub PR, notifications or retention.
2. Protect report ingestion and verification-critical processing from low-priority AI/notification work.
3. Check PostgreSQL connections, locks, CPU, disk and query latency.
4. Check provider throttling and external dependency failures.

## Containment
- Reduce or pause noncritical producers.
- Set bounded worker concurrency; do not indiscriminately scale workers against a saturated database.
- Pause expensive AI tasks when they are starving deterministic work.
- Leave jobs in retry/backoff or dead-letter; do not bulk-delete.

## Recovery
1. Fix the handler or dependency causing stalls.
2. Verify idempotency before redrive.
3. Redrive a small dead-letter sample and inspect side effects.
4. Increase concurrency gradually while observing DB and queue-age metrics.
5. Reconcile outbox and application resource state.

## Exit criteria
Queue age returns to normal, no duplicate PR/analysis side effects occurred, dead-letter items are accounted for and producer rates are stable.
