# 03 — Backend API Catalog and Payload Contracts

This catalog defines every current console screen and backend operation. The canonical wire-level contract is `contracts/parallax-api.v1.openapi.yaml` (OpenAPI 3.1.0, 67 operations). The earlier `docs/appendix-historical-api-addendum.md` is retained as a historical design addendum only; do not use it as a second runtime specification. This document defines semantics and examples. Route handlers must validate inputs and serialize outputs using the same versioned contracts. The merged OpenAPI schemas are implementation contracts; any operation still using a generic envelope must be replaced with its route-specific request/response schema before production release.

## 1. API conventions

- Base path: `/v1`.
- Content type: `application/json`; streaming endpoint uses `text/event-stream`.
- Authentication: secure HttpOnly session for browser routes; GitHub webhook signature for webhook route; GitHub Actions OIDC JWT for report ingestion.
- Tenant: `orgId` in path selects context; membership authorization is always performed server-side.
- IDs: opaque UUID/ULID-style IDs; never expose sequential database IDs.
- Mutating request: require `Idempotency-Key` for create/trigger operations; preserve normalized request hash.
- Concurrency: use `If-Match` or `expectedRevision` for policies/settings with revision-sensitive updates.
- Lists: cursor pagination; limit defaults to 25, maximum 100.
- Time: RFC 3339 UTC timestamps.
- Error: stable `error.code`, human-safe `message`, `correlationId`, optional safe field details.
- Response bodies never include raw installation private keys, GitHub tokens, OIDC JWTs, model API keys, raw prompts, full source contents or secrets.

## 2. Error envelope

```json
{
  "error": {
    "code": "IMPACT_MAPPING_UNCERTAIN",
    "message": "The dependency relationship could not be confirmed.",
    "correlationId": "req_01J...",
    "retryable": false,
    "details": [{ "field": "sourceReference", "reason": "dynamic_access" }]
  }
}
```

HTTP mapping:
- `400`: malformed request / schema invalid.
- `401`: unauthenticated or invalid machine identity.
- `403`: authenticated but action disallowed.
- `404`: resource absent or intentionally undisclosed due tenant isolation.
- `409`: state conflict, stale revision, idempotency conflict.
- `413`: request/report/spec size too large.
- `422`: well-formed request but unsupported/invalid domain input.
- `429`: rate/quota limit.
- `500`: unexpected internal error; safe generic message.
- `502/503/504`: dependency unavailable, service unavailable or timeout.

## 3. Screen and resource endpoints

### Identity

| Method | Path | Description |
|---|---|---|
| GET | `/v1/me` | Current user and identity memberships summary |
| PATCH | `/v1/me/preferences` | Theme/locale preference; theme may remain local-only |
| GET | `/v1/organizations` | Organizations for authenticated user |
| POST | `/v1/organizations` | Create organization and owner membership atomically |
| GET | `/v1/organizations/{orgId}` | Workspace detail |
| PATCH | `/v1/organizations/{orgId}` | Update workspace settings with expected revision |
| GET | `/v1/organizations/{orgId}/members` | List members |
| POST | `/v1/organizations/{orgId}/members/invitations` | Invite member; admin/owner only |
| PATCH | `/v1/organizations/{orgId}/members/{membershipId}` | Change role; no implicit ownership transfer |

### Overview and search

| Method | Path | Description |
|---|---|---|
| GET | `/v1/organizations/{orgId}/overview` | Aggregated dashboard read model |
| GET | `/v1/organizations/{orgId}/search` | Search allowed resource metadata |
| GET | `/v1/organizations/{orgId}/notifications` | Notification inbox and unread count |
| PATCH | `/v1/organizations/{orgId}/notifications/{notificationId}` | Mark read/dismiss |
| GET | `/v1/organizations/{orgId}/notification-preferences` | Read preferences |
| PATCH | `/v1/organizations/{orgId}/notification-preferences` | Update channels/categories |
| GET | `/v1/organizations/{orgId}/events/stream` | SSE invalidation stream |

### GitHub and repositories

| Method | Path | Description |
|---|---|---|
| GET | `/v1/organizations/{orgId}/github/installations` | List installation connections |
| POST | `/v1/github/installations/callback` | Complete signed OAuth/App installation callback |
| DELETE | `/v1/organizations/{orgId}/github/installations/{installationId}` | Disconnect/revoke integration |
| GET | `/v1/organizations/{orgId}/repositories` | List selected repositories |
| POST | `/v1/organizations/{orgId}/repositories/{repositoryId}/sync` | Request metadata refresh |
| PATCH | `/v1/organizations/{orgId}/repositories/{repositoryId}` | Configure default branch/monitoring state |

### Integrations and contract sources

| Method | Path | Description |
|---|---|---|
| GET | `/v1/organizations/{orgId}/integrations` | List provider/repo integrations |
| POST | `/v1/organizations/{orgId}/integrations` | Create integration mapping |
| GET | `/v1/organizations/{orgId}/integrations/{integrationId}` | Integration detail |
| PATCH | `/v1/organizations/{orgId}/integrations/{integrationId}` | Update provider/repo mapping |
| POST | `/v1/organizations/{orgId}/integrations/{integrationId}/sources` | Add contract source |
| GET | `/v1/organizations/{orgId}/contract-sources/{sourceId}` | Source detail/status |
| POST | `/v1/organizations/{orgId}/contract-sources/{sourceId}/sync` | Enqueue sync |
| PATCH | `/v1/organizations/{orgId}/contract-sources/{sourceId}` | Enable/disable/update schedule/source |
| GET | `/v1/organizations/{orgId}/contract-sources/{sourceId}/versions` | List immutable versions |
| GET | `/v1/organizations/{orgId}/contract-versions/{versionId}` | Version metadata and safe diff metadata |

### Changes and analysis

| Method | Path | Description |
|---|---|---|
| GET | `/v1/organizations/{orgId}/changes` | Filtered change list |
| GET | `/v1/organizations/{orgId}/changes/{changeId}` | Change detail, subgraph, impacts, coverage and explanation state |
| PATCH | `/v1/organizations/{orgId}/changes/{changeId}` | Acknowledge/suppress/reopen with reason |
| POST | `/v1/organizations/{orgId}/analysis-runs` | Request analysis run |
| GET | `/v1/organizations/{orgId}/analysis-runs` | List run history |
| GET | `/v1/organizations/{orgId}/analysis-runs/{runId}` | Run state/progress |
| GET | `/v1/organizations/{orgId}/analysis-runs/{runId}/report` | Normalized report metadata and paged findings |
| POST | `/v1/organizations/{orgId}/analysis-reports` | Ingest customer-runner report using OIDC identity |
| POST | `/v1/ci/identity/validate` | Optional workflow identity diagnostic; never logs raw token |

### Graph and impact

| Method | Path | Description |
|---|---|---|
| GET | `/v1/organizations/{orgId}/changes/{changeId}/graph` | Bounded subgraph around one change |
| GET | `/v1/organizations/{orgId}/graph/nodes/{nodeId}` | Node detail and provenance |
| GET | `/v1/organizations/{orgId}/graph/nodes/{nodeId}/lineage` | Bounded upstream/downstream lineage |
| GET | `/v1/organizations/{orgId}/changes/{changeId}/coverage` | Test coverage mapping and gaps |

Graph APIs must enforce node/edge caps and depth limits. No whole-tenant graph export in MVP.

### AI and migration

| Method | Path | Description |
|---|---|---|
| POST | `/v1/organizations/{orgId}/changes/{changeId}/explanations` | Request AI explanation (policy-gated; idempotent) |
| GET | `/v1/organizations/{orgId}/changes/{changeId}/explanations/latest` | Read latest explanation and state |
| POST | `/v1/organizations/{orgId}/changes/{changeId}/migration-proposals` | Request migration plan/patch according to mode |
| GET | `/v1/organizations/{orgId}/migration-proposals` | List proposals |
| GET | `/v1/organizations/{orgId}/migration-proposals/{proposalId}` | Proposal detail, patch and validation |
| POST | `/v1/organizations/{orgId}/migration-proposals/{proposalId}/approve-pr` | Approve a specific patch/base SHA for draft PR creation |
| POST | `/v1/organizations/{orgId}/migration-proposals/{proposalId}/reject` | Reject with reason |
| POST | `/v1/organizations/{orgId}/migration-proposals/{proposalId}/regenerate` | Create a new proposal version; never mutate approved proposal |
| GET | `/v1/organizations/{orgId}/migration-proposals/{proposalId}/verification` | Verification state for proposal |
| POST | `/v1/organizations/{orgId}/ai/feedback` | Capture structured usefulness/correctness feedback |

AI explanation and migration endpoints return `202` with task/proposal IDs unless an identical completed result can be safely reused.

### Verification, policies and settings

| Method | Path | Description |
|---|---|---|
| GET | `/v1/organizations/{orgId}/verification-runs` | List verification records |
| GET | `/v1/organizations/{orgId}/verification-runs/{verificationId}` | Detailed check result and evidence |
| GET | `/v1/organizations/{orgId}/policies` | Current policy set + revision |
| PATCH | `/v1/organizations/{orgId}/policies/{policyId}` | Versioned update with expected revision |
| GET | `/v1/organizations/{orgId}/trusted-workflows` | OIDC trust configuration |
| POST | `/v1/organizations/{orgId}/trusted-workflows` | Register allowed repository/workflow/ref |
| PATCH | `/v1/organizations/{orgId}/trusted-workflows/{workflowId}` | Change/revoke trust policy |
| GET | `/v1/organizations/{orgId}/cli/bootstrap` | Safe CLI config and workflow instructions |

### Webhooks and health

| Method | Path | Description |
|---|---|---|
| POST | `/v1/webhooks/github` | Raw-body HMAC validation, durable dedupe and outbox |
| GET | `/health/live` | Process liveness; no DB dependency |
| GET | `/health/ready` | Readiness of required config/DB/queue dependencies |
| GET | `/metrics` | Private metrics endpoint, restricted network |

## 4. Example: overview response

```json
{
  "revision": 41,
  "window": "7d",
  "metrics": {
    "repositoriesTotal": 8,
    "contractsMonitored": 12,
    "changesOpen": 4,
    "verifiedMigrations": 9
  },
  "health": [
    {
      "integrationId": "int_opaque",
      "providerName": "Payments API",
      "status": "healthy",
      "lastSyncAt": "2026-12-10T09:20:00Z",
      "activeChanges": 1
    }
  ],
  "recentChanges": [],
  "recentMigrations": [],
  "recentVerifications": [],
  "activity": [],
  "updatedAt": "2026-12-10T09:22:00Z"
}
```

This is a response shape, not real customer data. The current frontend fixture values must be removed before production.

## 5. Example: change detail response

```json
{
  "id": "chg_opaque",
  "title": "Response property removed",
  "provider": { "id": "provider_opaque", "name": "Payments API" },
  "operation": { "method": "GET", "path": "/v1/customers/{id}", "operationId": "retrieveCustomer" },
  "contractChange": {
    "pointer": "/components/schemas/Customer/properties/email",
    "kind": "schema_property_removed",
    "oldValue": { "type": "string", "format": "email" },
    "newValue": null,
    "baseContractHash": "sha256:...",
    "candidateContractHash": "sha256:..."
  },
  "structuralSeverity": "high",
  "impactStatus": "probable",
  "counts": { "confirmed": 0, "probable": 2, "uncertain": 1, "unsupported": 0 },
  "coverage": { "covered": 1, "partiallyCovered": 1, "notFound": 1, "notAnalyzed": 0 },
  "explanation": { "state": "completed", "id": "aiexp_opaque" },
  "graph": { "nodeCount": 8, "edgeCount": 7, "truncated": false },
  "createdAt": "2026-12-10T09:20:00Z"
}
```

## 6. Example: analysis run request

```json
{
  "repositoryId": "repo_opaque",
  "commitSha": "40-character-git-sha",
  "contractVersionIds": ["cv_base", "cv_candidate"],
  "adapterIds": ["typescript-sdk:vendor-package"],
  "analysisProfile": "default",
  "requestedOutputs": ["contract_diff", "dependency_map", "impact", "coverage"]
}
```

The API verifies both contract versions share the same contract source and the repository is linked to the requesting organization. The API records the run and queues the work; CLI/runner later uploads its report.

## 7. Example: AI migration proposal request

```json
{
  "mode": "plan_and_patch",
  "baseSha": "40-character-git-sha",
  "policyRevision": 8,
  "allowedEvidenceIds": ["ev_1", "ev_2"],
  "sourceContextConsent": true,
  "maxFilesChanged": 4
}
```

Consent is not accepted solely because the client sets `sourceContextConsent`. The server checks persisted organization/user policy, actor role, allowed paths, source redaction and provider configuration. If policy is false, return `AI_SOURCE_CONTEXT_DISABLED` and offer explanation-only/no-code context alternatives.

## 8. Idempotency

Scope key by `organizationId + actor/machine identity + operation + idempotency key`. Store normalized request digest and response resource reference. Same key/same body returns same operation receipt. Same key/different body returns `409 IDEMPOTENCY_CONFLICT`. Ensure webhook delivery ID, OIDC report digest and PR operation have dedicated unique constraints.
