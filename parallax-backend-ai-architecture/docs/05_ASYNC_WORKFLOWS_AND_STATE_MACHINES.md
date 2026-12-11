# 05 — Asynchronous Workflows, Events, Queues and State Machines

## 1. Why the queue exists

Contract fetching, specification parsing, CLI report normalization, graph persistence, AI calls, GitHub operations and notifications have variable latency and may outlive an HTTP request. The API must write an operation record and outbox event in one DB transaction, return `202 Accepted`, and let workers process the job.

Use PostgreSQL + pg-boss for MVP. pg-boss provides durable PostgreSQL-backed jobs, retry/backoff, concurrency controls, scheduling and transaction integration. Treat delivery as **at least once at the application boundary** and make handlers idempotent. Do not base correctness on a marketing claim of exactly-once delivery.

## 2. Event envelope

Every domain/outbox event includes:

```json
{
  "eventId": "evt_opaque",
  "eventType": "contract.version.created",
  "schemaVersion": 1,
  "occurredAt": "2026-12-10T10:00:00Z",
  "organizationId": "org_opaque",
  "aggregate": { "type": "contract_source", "id": "src_opaque", "revision": 7 },
  "correlationId": "req_opaque",
  "causationId": "job_opaque",
  "idempotencyKey": "org:src:canonicalHash:jobType",
  "payload": { "versionId": "cv_opaque", "canonicalSha256": "..." }
}
```

No secrets, raw source code, GitHub private keys, API tokens, OIDC JWTs, or unrestricted model prompts are allowed in an event payload.

## 3. Queue names and handlers

| Queue | Example job | Handler owner | Retry policy |
|---|---|---|---|
| `contract-sync` | `sync-contract-source` | contracts worker | transient network/provider errors only; capped exponential backoff |
| `contract-parse` | `parse-contract-version` | contracts worker | no retry for invalid contract; one retry for transient storage errors |
| `analysis-report` | `normalize-analysis-report` | analysis worker | retry transient DB/object errors; reject permanent schema/version errors |
| `graph-persist` | `persist-evidence-graph` | graph worker | idempotent upsert; bounded retry |
| `impact-evaluate` | `evaluate-change-impact` | impact worker | deterministic replay; retry transient DB failures |
| `ai-explain` | `generate-change-explanation` | AI worker | provider-aware; at most one retry for transient errors unless policy permits |
| `ai-migration-plan` | `generate-migration-plan` | AI worker | bounded retries and budget checks |
| `ai-patch` | `generate-patch-proposal` | AI worker | no blind retry after partial artifact; use task idempotency/input digest |
| `github-pr` | `create-draft-pr` | GitHub worker | GitHub rate-limit aware; idempotent by proposal+patch hash+base SHA |
| `notification` | `deliver-notification` | notification worker | channel-specific retry, dead-letter after cap |
| `retention` | `expire-artifacts` | retention worker | idempotent deletion |

Use separate worker concurrency limits for AI and GitHub operations. Do not allow a queue backlog in AI to starve webhook processing or contract-sync jobs.

## 4. Outbox and dispatcher

1. API/domain transaction writes domain record + outbox row.
2. Dispatcher polls unpublished rows using `FOR UPDATE SKIP LOCKED` in bounded batches.
3. Publish to pg-boss with stable job ID/idempotency key.
4. Mark outbox published after successful queue handoff.
5. If dispatcher crashes after publish but before marking, duplicate jobs may occur; handler checks its operation/idempotency table and returns prior result.
6. Reconciler identifies rows/jobs stuck beyond threshold and safely requeues or marks intervention-needed.

## 5. Contract source sync state machine

States: `configured → queued → fetching → fetched → parsing → valid → versioned → analyzed`.

Failure/alternative states: `auth_required`, `fetch_failed`, `source_unavailable`, `invalid_contract`, `unsupported_dialect`, `blocked_ssrf`, `payload_too_large`, `disabled`.

Rules:
- Every attempt records started/finished time, source revision/ETag if any, status and safe error code.
- Fetch failure never creates a no-change event.
- `304 Not Modified` is valid only when source supports validators and the prior version metadata is present.
- Redirect targets are revalidated against host/IP policy on every hop.
- Canonical hash includes canonicalizer version.
- A newly observed identical canonical hash may update `last_checked_at` but does not create a duplicate version/change.

## 6. Analysis run state machine

States: `requested → awaiting_runner → report_received → validating_report → persisting_graph → impact_pending → completed`.

Alternative states: `cancelled`, `failed`, `incomplete`, `rejected_untrusted`, `expired`.

Run invariants:
- Run binds organization, repository ID, commit SHA, analyzer version, adapter versions and contract version IDs at creation.
- Report commit SHA must equal run commit SHA.
- OIDC trust must match registered repo/workflow/ref/audience and allowed SHA/ref claims.
- Report digest is idempotent; same digest returns same receipt; conflicting digest for the same report slot is rejected or recorded as a new attempt, never silently overwrites.
- Graph write is atomic at the report acceptance boundary or uses staging + promote so partially persisted graph isn't presented as complete.
- Every unsupported/uncertain item is reported explicitly.

## 7. Migration proposal state machine

States: `requested → context_assembled → planning → plan_validated → patching → patch_validating → awaiting_approval → approved_for_pr → pr_creating → pr_created`.

Alternative states: `blocked_by_policy`, `insufficient_evidence`, `source_context_denied`, `failed_model`, `invalid_structured_output`, `patch_rejected`, `validation_failed`, `rejected_by_user`, `expired`, `cancelled`.

Rules:
- Proposal references a change ID, analysis run, base commit SHA and policy revision.
- Plan and patch are immutable versions. Regeneration creates a new proposal/revision and invalidates prior approval.
- Patch scope is constrained to an allowlist derived from evidence and user approval.
- Model output is validated against strict schema and then against existing evidence IDs, paths, symbols and contract pointers.
- A patch must parse/apply cleanly and pass deterministic validators before PR approval.
- The system never interprets model-generated statements as verification.

## 8. Draft PR state machine

States: `not_requested → approval_pending → approved → creating → created → open → merged/closed`.

Alternatives: `creation_failed`, `permission_missing`, `installation_revoked`, `base_branch_advanced`, `proposal_stale`, `rejected`.

Approval binding contains exact tuple: `(organizationId, repositoryId, changeId, proposalId, patchHash, baseSha, policyRevision)`. Any tuple mismatch requires new approval. GitHub PR is draft by default. No merge API action is exposed to model/tool layer.

## 9. Verification state machine

States: `not_run → queued → running → passed | failed | incomplete`.

Additional states: `cancelled`, `stale`, `untrusted`, `timed_out`.

Rules:
- Verification is bound to exact `testedSha` and GitHub check/run IDs.
- If PR head SHA changes, prior verification becomes `stale` immediately.
- All policy-required checks must complete successfully. Missing/skipped/cancelled/timeouts follow explicit policy and cannot silently be treated as pass.
- `neutral` may be accepted only when a named policy explicitly permits it.
- A passed result states the configured checks passed for the exact commit; it does not claim semantic correctness beyond those tests.

## 10. Retry and dead-letter policy

- Retry only transient categories: network reset, 429 with retry-after, 5xx, short DB failover.
- Do not retry deterministic errors: invalid schema, unsupported dialect, blocked destination, policy denial, invalid patch path.
- Exponential backoff with jitter, bounded attempts, max elapsed time.
- Model provider 429/5xx respects retry headers and budget; cap to one or two retries and ensure the caller's task deadline.
- DLQ records include safe error code, attempt count and correlation ID. Redrive requires operator permission and idempotent handler.
- Never store secrets or prompt/source bodies in DLQ payloads.

## 11. Cancellation and supersession

Cancel queued work when resource is disabled/revoked or user cancels. In-progress provider calls may not be cancellable immediately; mark cancellation requested and discard result if state/policy/input digest changed. A new contract candidate or commit supersedes stale analysis. Use input hashes to prevent old work from overwriting current state.
