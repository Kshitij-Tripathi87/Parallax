# 04 — Database, Persistence, Tenant Isolation and Retention

## 1. Database strategy

PostgreSQL is the source of truth for operational state, tenant data, graph metadata, change records, proposal state, verification records, AI metadata and audit history. Private object storage stores raw approved contract snapshots and bounded report/patch artifacts. Do not deploy Neo4j or a vector database for MVP; graph queries are bounded and relational.

**Reference version:** PostgreSQL 18, pinned to an approved minor release. pg-boss supports PostgreSQL-backed job processing; test all migrations against the exact selected Postgres minor and the pg-boss version locked in the workspace.

## 2. Table groups and required fields

All tenant-owned records include `organization_id` directly or are constrained to a tenant-owned parent through composite FKs. Names below are logical names; implementation may use snake_case.

### Identity and tenancy

| Table | Important fields | Constraints |
|---|---|---|
| `users` | id, auth_subject, email_normalized, display_name, avatar_url, created_at | unique auth_subject; email handling policy |
| `organizations` | id, slug, name, plan, status, revision, created_at | unique slug |
| `memberships` | id, organization_id, user_id, role, status, joined_at | unique org/user; role enum |
| `sessions` (if app-managed) | id, user_id, token_hash, expires_at, revoked_at | store hash only; rotate/revoke |
| `idempotency_records` | organization_id, actor_id, operation_key, request_digest, resource_type, resource_id, expires_at | unique scoped key |

Use a managed OIDC/GitHub identity provider for login; Parallax stores provider subject and membership. The GitHub App installation is separate from GitHub login.

### GitHub and repositories

| Table | Important fields | Constraints |
|---|---|---|
| `github_installations` | id, organization_id, github_installation_id, account_id, account_login, permissions_json, state, installed_at, revoked_at | unique external installation ID; no private key stored here |
| `repositories` | id, organization_id, installation_id, github_repository_id, owner, name, default_branch, visibility, is_selected, last_synced_at | unique org/external repo ID; composite FK to installation |
| `trusted_workflows` | id, organization_id, repository_id, workflow_path, workflow_ref, allowed_ref, audience, repository_id_claim, enabled, revision | unique org/repo/workflow/ref tuple |
| `webhook_deliveries` | id, provider, delivery_id, event_name, payload_digest, received_at, processed_at, status | unique provider/delivery ID; store safe metadata, not unbounded raw body |

### Integrations and contracts

| Table | Important fields | Constraints |
|---|---|---|
| `providers` | id, slug, display_name, adapter_status, docs_url | global catalog; only admin-managed |
| `integrations` | id, organization_id, provider_id, repository_id, name, category, status, revision | composite tenant FKs |
| `contract_sources` | id, organization_id, integration_id, source_type, source_config_json, allowed_host, polling_interval, state, last_attempt_at, last_success_at | no secrets in JSON; encrypted secret references separately |
| `contract_versions` | id, organization_id, source_id, raw_sha256, canonical_sha256, canonicalizer_version, dialect, semantic_version, object_key, size_bytes, fetched_at | unique source/canonical hash; immutable snapshot metadata |
| `contract_changes` | id, organization_id, source_id, base_version_id, candidate_version_id, stable_change_key, operation_key, pointer, kind, structural_severity, rule_id, rule_version, state, detected_at | unique stable key; same source/base/candidate constraints |

### Analysis and evidence graph

| Table | Important fields | Constraints |
|---|---|---|
| `analysis_runs` | id, organization_id, repository_id, commit_sha, base_version_id, candidate_version_id, analyzer_version, adapter_versions_json, profile, state, stage, report_hash, started_at, completed_at | exact commit and contract pair; composite tenant FKs |
| `analysis_reports` | id, organization_id, run_id, schema_version, report_digest, artifact_key, uploaded_at, trust_identity_json, accepted_state | unique report digest per run; accepted report version immutable |
| `evidence_nodes` | id, organization_id, run_id, node_type, stable_key, display_label, attributes_json, source_hash, created_at | unique run/stable key |
| `evidence_edges` | id, organization_id, run_id, source_node_id, target_node_id, edge_type, evidence_id, confidence, attributes_json | same org and same run source/target; unique edge key |
| `evidence_records` | id, organization_id, run_id, evidence_kind, source_path, line_start, line_end, symbol_key, contract_pointer, rule_id, rule_version, adapter_id, adapter_version, explanation_code, confidence, source_commit_sha, contract_hash | explicit provenance; no source body required |
| `impact_records` | id, organization_id, change_id, run_id, node_id, impact_status, confidence, structural_severity, coverage_state, policy_version, explanation_code | one assessment per change/run/node/rule version |
| `test_evidence` | id, organization_id, run_id, test_path, test_name, mapped_symbol_id, relation_type, evidence_id, coverage_state | same tenant and same analysis run |

### Migration and verification

| Table | Important fields | Constraints |
|---|---|---|
| `migration_proposals` | id, organization_id, change_id, run_id, repository_id, base_sha, policy_revision, prompt_version, provider, model, state, patch_hash, plan_hash, created_by, created_at | immutable proposal version; exact base SHA |
| `migration_patch_files` | id, organization_id, proposal_id, file_path, operation, before_hash, after_hash, patch_object_key, line_counts | allowed path + size constraints; encrypted artifact |
| `pull_requests` | id, organization_id, proposal_id, github_repository_id, pr_number, branch, base_sha, head_sha, state, url, created_at, updated_at | unique repo/PR; approval binds patch hash/base SHA |
| `verification_runs` | id, organization_id, proposal_id, pull_request_id, tested_sha, run_id, state, policy_revision, evaluator_version, evidence_bundle_hash, started_at, completed_at | tested SHA immutable; new SHA creates new verification |
| `verification_checks` | id, organization_id, verification_run_id, external_check_id, name, required, conclusion, status, details_url, completed_at | parent run tenant FK; normalized allowed status |

### AI, policies and operations

| Table | Important fields | Constraints |
|---|---|---|
| `policy_sets` | id, organization_id, revision, policy_json, created_by, created_at, effective_at | immutable versions; active revision pointer |
| `ai_provider_configs` | id, organization_id nullable, provider, credential_secret_ref, allowed_models_json, data_region, enabled, created_at | global defaults or org BYOK; credentials in KMS/secret manager |
| `ai_tasks` | id, organization_id, task_type, resource_type, resource_id, state, idempotency_key, input_digest, prompt_version, schema_version, provider, model, retry_count, created_at, completed_at | unique scoped idempotency key |
| `ai_usage` | id, organization_id, ai_task_id, provider, model, input_tokens, cached_input_tokens, output_tokens, latency_ms, estimated_cost, currency, status, recorded_at | usage metadata only; no prompt/source content |
| `ai_outputs` | id, organization_id, ai_task_id, output_type, schema_version, output_digest, object_key, validation_state, created_at | store validated structured output; retention policy |
| `ai_feedback` | id, organization_id, ai_task_id, actor_id, rating, category, comment_redacted, created_at | bounded feedback; no automatic model training |
| `audit_events` | id, organization_id, actor_type, actor_id, action, resource_type, resource_id, decision, correlation_id, metadata_redacted, created_at | append-only application role; no raw secrets |
| `outbox_events` | id, organization_id, aggregate_type, aggregate_id, event_type, schema_version, payload, idempotency_key, created_at, published_at | unique idempotency key; payload excludes secrets |
| `notifications` | id, organization_id, user_id, category, resource_type, resource_id, body_json, read_at, created_at | tenant/user parent integrity |

## 3. Tenant integrity rules

- Composite foreign keys enforce same organization for parent/child relations.
- Graph edges must reference nodes in the same `analysis_run_id`, not merely same organization.
- Test evidence must reference the same run and repository commit.
- Verification checks must reference the same verification run and tenant.
- Migration proposal base SHA must equal the analysis report commit or a documented rebase/refresh result.
- PR approval is invalidated by patch hash, base SHA, repository ID or policy revision changes.
- Contract versions paired for analysis must belong to the same source.

## 4. Row-level security pattern

1. Runtime DB user is not table owner and has no `BYPASSRLS`.
2. Tenant tables enable and force RLS.
3. The service opens a transaction and executes `SELECT set_config('app.organization_id', $1, true)`.
4. RLS policy compares row `organization_id` with `current_setting('app.organization_id', true)`.
5. The transaction ends/rolls back; pool connection returns without tenant context.
6. Integration tests use the real runtime DB role, not a migration owner/superuser.
7. Admin migration role is separate and never used by API/worker request paths.

RLS is defence in depth; application authorization remains mandatory. PostgreSQL documents that table owners and roles with bypass privileges can bypass RLS unless forced/controlled, so runtime roles and migration roles must be separated. Refer to the official PostgreSQL row security documentation.

## 5. Object storage keys

Use private encrypted object storage with server-generated keys:

- `org/{orgId}/contracts/{sourceId}/{versionId}.json` (raw contract snapshot, bounded retention).
- `org/{orgId}/reports/{runId}/{reportDigest}.json` (sanitized analysis report).
- `org/{orgId}/ai/{taskId}/{outputDigest}.json` (validated structured output; no raw prompt by default).
- `org/{orgId}/patches/{proposalId}/{patchHash}.diff` (bounded diff only when policy permits).
- Temporary source context is not written to object storage by default.

No user-controlled path becomes an object key. Signed download URLs are short-lived and resource authorization precedes URL creation.

## 6. Retention defaults (policy configurable)

| Data | Default proposal | Notes |
|---|---|---|
| Contract versions | 365 days | Configurable; keep hashes/provenance longer if contract permits |
| Sanitized reports | 180 days | User export/delete controls |
| Graph metadata | 180 days | Linked to report/run retention |
| AI task metadata/usage | 90 days | No prompt/source content |
| AI structured explanation | 180 days | User-facing artifact tied to change |
| AI raw request/response text | Not retained | Debug logs must not capture content |
| Source context sent to model | Request lifetime only in Parallax memory/temp | Explicit opt-in; cleanup in `finally` and ephemeral worker volume |
| Audit records | 1 year initial proposal | Longer customer policy/contractual requirements may apply |
| Webhook delivery raw body | Avoid retaining; digest + minimal normalized event | For incident forensics retain redacted limited metadata |

Deletion jobs revoke integrations, cancel jobs, delete tenant objects and DB records according to policy, then record completion and backup-expiry window. Legal hold behavior requires separate contract and product design.

## 7. Migration strategy

- Forward-only, numbered SQL migrations.
- Backward-compatible expand/contract changes.
- Deploy migrations as release job with single-runner lock.
- Back up before destructive migrations.
- Never migrate automatically on API process startup.
- Test clean install, upgrade from previous schema, rollback/restore and RLS with least-privilege roles.
