# ADR-006 — PostgreSQL-Backed Job Queue

**Status:** Accepted for MVP, subject to load test.

## Context
MVP async jobs are moderate in volume and PostgreSQL is already required.

## Decision
Use pg-boss with PostgreSQL. Persist domain state and outbox records transactionally. Dispatcher/worker handlers are idempotent. Do not add Redis/Kafka at MVP.

## Consequences
- Fewer infrastructure dependencies.
- Database load must be monitored.
- Revisit if queue latency, throughput or workload isolation becomes a measured bottleneck.
