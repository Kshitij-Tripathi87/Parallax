# 09 — Database and Persistence Design

## 1. Storage choice

PostgreSQL is the source of truth for tenant-owned records, state transitions, graph metadata and audit events. Object storage stores original contract files and bounded reports/patch artifacts. No graph database/vector database for MVP.

## 2. Entity groups

### Identity and tenant
- `users`
- `organizations`
- `memberships`
- `api_clients` / machine credentials (if required; store only token hashes)

### Source control
- `github_installations`
- `repositories`
- `trusted_workflows` (GitHub Actions OIDC trust rules for report ingestion)
- `webhook_deliveries`

### Contracts
- `integrations`
- `contract_sources`
- `contract_versions`
- `contract_changes`

### Analysis and graph
- `analysis_runs` (base and candidate contract versions + commit SHA)
- `analysis_reports` (validated report receipt/hash/schema version)
- `evidence_nodes`
- `evidence_edges`
- `impact_records`
- `test_evidence`

### Migration and verification
- `migration_proposals`
- `migration_patches`
- `pull_requests`
- `verification_runs`
- `verification_checks`

### Operations
- `audit_events`
- `outbox_events`
- `idempotency_keys`
- `policy_sets`

## 3. Tenant isolation

Every tenant-owned row includes `organization_id`, or is reachable through a parent that includes it. Cross-tenant parent relationships are guarded with composite foreign keys `(parent_id, organization_id)` where both records are tenant-scoped. Application service always passes an authenticated tenant context. PostgreSQL row-level security is an additional defense, not a replacement for application authorization. All transactions set tenant context using transaction-local settings; connection pool reset/rollback behavior must be tested so tenant context cannot leak across requests.

## 4. Keys and constraints

- UUID/ULID primary IDs; do not expose sequential IDs as public identifiers.
- Unique GitHub installation ID where lifecycle permits.
- Unique `(organization_id, github_repository_id)`.
- Unique `(contract_source_id, canonical_sha256)` for semantic snapshot deduplication.
- Unique stable change key for source/base/candidate/rule/pointer identity.
- Unique evidence node key per analysis run.
- Unique edge key per analysis run.
- Unique GitHub webhook delivery ID.
- Unique migration idempotency key.
- Unique verification identity on PR + tested commit SHA + normalized check set.

## 5. Hashing and provenance

Store both raw byte SHA-256 and canonical semantic hash. Keep canonicalizer version. A changed canonicalizer creates a new analysis identity; do not silently rewrite historical results. Store adapter version, analyzer version, rule version, repository commit SHA and contract hashes with each analysis report.

## 6. Retention/deletion

- Contracts and bounded artifacts: retention by organization policy.
- Source code: no cloud storage by default.
- Source snippets for AI: transient/minimized; if persisted, short explicit TTL and audit.
- Deleting organization: revoke installation, cancel jobs, delete tenant data/artifacts, record completion and disclose backup expiry window.
- Audit events: retention policy must be documented; legal holds only if contractually required.

## 7. Migrations

All DDL changes are forward-only migration files with rollback strategy documented for destructive changes. Production migrations run as a separate release step with backup/restore readiness, not automatically on each app boot.

## 8. Index strategy

Index organization IDs on tenant tables, foreign keys, list sorting timestamps, contract hash, stable change IDs, repository + commit, event type + status, PR number, tested SHA and webhook delivery ID. Add composite indexes based on measured query plans; avoid speculative indexing every JSON field.

See `packages/db/migrations/0001_core.sql` for the proposed first schema. It is a draft and requires query/constraint/RLS integration tests before production use.

## Referential integrity details

The second migration must ensure tenant-owned child rows reference parents with the same `organization_id`. Evidence graph edges must additionally reference source and target nodes from the same `analysis_run_id`; test evidence must reference the same tenant's analysis run; verification checks must reference the same tenant's verification run. Composite FK cascades must match the lifecycle semantics of the original foreign keys. The application service also validates that the base and candidate contract versions belong to the same contract source before creating an analysis run. These invariants require clean-database integration tests; do not rely on SQL review alone.
