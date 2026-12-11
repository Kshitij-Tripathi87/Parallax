# 02 — Frontend-to-Backend Integration Contract

This document maps the existing Parallax Console screens and visible controls to real backend endpoints, query models, loading/error states and AI features. The frontend supplied in the current UI workspace uses demo data; the mapping below is the contract for replacing it.

## 1. Global application shell

| UI element | Backend/API | Behavior |
|---|---|---|
| Organization/workspace selector | `GET /v1/organizations`; `GET /v1/organizations/{orgId}` | Lists only organizations where the signed-in user is a member |
| Global search | `GET /v1/organizations/{orgId}/search?q=` | Search repositories, integrations, changes, runs and PRs; results permission-filtered |
| Notification indicator | `GET /v1/organizations/{orgId}/notifications` | Unread count and recent events |
| Real-time updates | `GET /v1/organizations/{orgId}/events/stream` | SSE invalidation hints, not full privileged objects |
| Theme switch | Local persisted preference; optionally `PATCH /v1/me/preferences` | Theme does not require server storage in MVP |
| User menu | `GET /v1/me` | Profile, active orgs, session actions |

## 2. Screen integration matrix

### Overview

**Endpoint:** `GET /v1/organizations/{orgId}/overview?window=7d`

The endpoint returns an aggregate read model. It must not call an LLM to fabricate a summary. If an optional AI summary is shown, it references the returned facts and is a separate resource.

Required UI fields:
- `metrics.repositoriesTotal`
- `metrics.contractsMonitored`
- `metrics.changesOpen`
- `metrics.verifiedMigrations`
- `health[]`: provider, status, lastSyncAt, activeChanges
- `recentChanges[]`: changeId, title, provider, structuralSeverity, impactStatus, createdAt
- `recentMigrations[]`: proposalId, title, repo, prNumber, proposalState, verificationState
- `recentVerifications[]`: verificationId, repository, commitSha, state, checksPassed, checksTotal, completedAt
- `activity[]`: safe display event, actor label, timestamp, target URL
- `updatedAt`

Do not return raw source snippets in overview payload.

### Changes

**List:** `GET /v1/organizations/{orgId}/changes?severity=&impactStatus=&providerId=&repositoryId=&state=&cursor=&limit=`

**Detail:** `GET /v1/organizations/{orgId}/changes/{changeId}`

List fields: `id`, `title`, `provider`, `operation`, `contractPointer`, `structuralSeverity`, `impactStatus`, `confidenceSummary`, `affectedReferences`, `coveredReferences`, `openQuestions`, `detectedAt`, `workflowState`.

Detail sections:
1. Header and workflow state.
2. Contract comparison: old/new value, pointer, operation, diff artifact link.
3. Impact: confirmed/probable/uncertain/unsupported counts.
4. Contract-to-Code Evidence Graph subgraph (nodes/edges with provenance IDs).
5. Affected files/symbols with source locations; snippets only through explicit authorized retrieval.
6. Test coverage evidence and missing/unknown states.
7. AI explanation with facts, citations, uncertainty and prompt/model metadata hidden behind an audit drawer.
8. Actions: acknowledge, suppress (reason required), create migration proposal.

AI feature: **Explain change** is queued only if policy enables it. It must never replace deterministic facts or confidence labels.

### Integrations

**List:** `GET /v1/organizations/{orgId}/integrations?cursor=&limit=`

**Detail:** `GET /v1/organizations/{orgId}/integrations/{integrationId}`

**Create:** `POST /v1/organizations/{orgId}/integrations`

**Add source:** `POST /v1/organizations/{orgId}/integrations/{integrationId}/sources`

**Sync source:** `POST /v1/organizations/{orgId}/contract-sources/{sourceId}/sync`

UI fields: providerName, category, repository, contractDialect, activeVersion, lastSuccessfulSyncAt, sourceHealth, openChangeCount, sourceType, sourceUrl (redacted/safe), syncState, nextScheduledSyncAt, enabled.

Source health states: `healthy`, `stale`, `auth_required`, `fetch_failed`, `invalid_contract`, `unsupported_dialect`, `disabled`. Never map failed fetch to healthy/unchanged.

### Migrations

**List:** `GET /v1/organizations/{orgId}/migration-proposals?state=&cursor=&limit=`

**Detail:** `GET /v1/organizations/{orgId}/migration-proposals/{proposalId}`

**Request proposal:** `POST /v1/organizations/{orgId}/changes/{changeId}/migration-proposals`

**Approve PR creation:** `POST /v1/organizations/{orgId}/migration-proposals/{proposalId}/approve-pr`

UI fields: proposalId, changeId, title, repository, baseSha, patchHash, allowedPaths, authoringModel (display only if permitted), promptVersion, planState, validationState, prState, prUrl, prNumber, createdAt, updatedAt.

Actions: open diff, regenerate under a new proposal version, approve draft PR, reject with reason, request human changes. An approval is bound to exact `patchHash`, `baseSha`, repository ID and policy version. Any change invalidates the approval.

### Verification

**List:** `GET /v1/organizations/{orgId}/verification-runs?state=&repositoryId=&cursor=&limit=`

**Detail:** `GET /v1/organizations/{orgId}/verification-runs/{verificationId}`

Fields: verificationId, proposalId, prNumber, headSha, testedSha, state, checks[], startedAt, completedAt, evaluatorVersion, policyVersion, evidenceBundleId, staleReason.

States: `not_run`, `queued`, `running`, `passed`, `failed`, `incomplete`, `cancelled`, `stale`, `untrusted`. A new PR head SHA turns prior passing evidence into `stale` until the new SHA is checked.

### CLI

The CLI screen should display install instructions and generated snippets from `GET /v1/organizations/{orgId}/cli/bootstrap` and `GET /v1/organizations/{orgId}/trusted-workflows`. It must not imply that the cloud runs the CLI. CLI analysis runs locally or in customer CI.

CLI command docs are static/versioned docs, not dynamically generated model text.

### Analysis Runs

**List:** `GET /v1/organizations/{orgId}/analysis-runs?state=&kind=&repositoryId=&cursor=&limit=`

**Detail:** `GET /v1/organizations/{orgId}/analysis-runs/{runId}`

**Report:** `GET /v1/organizations/{orgId}/analysis-runs/{runId}/report`

Fields: runId, kind, repository, commitSha, baseContractVersionId, candidateContractVersionId, state, stage, progressMessage, startedAt, completedAt, findingsCount, unresolvedCount, reportHash, errorCode.

### Policies

**Read:** `GET /v1/organizations/{orgId}/policies`

**Update:** `PATCH /v1/organizations/{orgId}/policies/{policyId}`

Fields include: `aiEnabled`, `aiSourceContextEnabled`, `approvedProviders`, `maxSourceBytesPerRequest`, `maxAiCostPerMonth`, `maxAiCallsPerRun`, `allowAutoExplain`, `allowMigrationPlan`, `allowPatchProposal`, `allowDraftPr`, `requireHumanApproval`, `requiredCiChecks`, `blockUncertainMappings`, `retentionDays`, `allowedContractHosts`, `denyPathGlobs`, `redactionRules`, `policyVersion`.

Policy updates require admin/owner authorization, schema validation, audit record and a new version. Existing proposals retain the policy version used to authorize them.

### Settings

Settings is a view across endpoints, not one unbounded arbitrary settings document:
- Workspace: `GET/PATCH /v1/organizations/{orgId}`.
- Members: `GET /v1/organizations/{orgId}/members`; invite/role changes are separate admin actions.
- GitHub App: `GET /v1/organizations/{orgId}/github/installations` and repository list/sync routes.
- API sources: integrations and contract-source routes.
- Security: policy and trusted workflow routes.
- Notifications: `GET/PATCH /v1/organizations/{orgId}/notification-preferences`.

## 3. Loading, empty and error states

Every screen must implement:
- Initial skeleton/loading state.
- Empty state with a useful next action.
- Permission denied (not a silent empty list).
- Source stale / sync failed states.
- Background action pending state.
- Partial data warning when one section failed but others loaded.
- Retry with stable idempotency key for retriable create actions.
- Error correlation ID exposed in a support/details panel.

## 4. Query strategy

- List endpoints use cursor pagination (`nextCursor`, `hasMore`); no page-number offset for large event lists.
- Filter state is reflected in URL search params so deep links are shareable.
- Use client query caching with tenant-aware query keys: `['org', orgId, 'changes', filters]`.
- Never hydrate one organization’s cached state into another organization’s UI.
- Mutations invalidate only affected query keys and show the returned operation ID.
- Long-running state is updated by SSE events and confirmed with a GET read; SSE is not the source of truth.
- Use ETags/revision IDs for policy/settings optimistic concurrency.

## 5. SSE event contract

`GET /v1/organizations/{orgId}/events/stream` uses an authenticated session and emits small invalidation messages:

```json
{
  "id": "evt_opaque",
  "type": "analysis.run.updated",
  "occurredAt": "2026-12-10T10:00:00Z",
  "resource": { "type": "analysis_run", "id": "run_opaque" },
  "revision": 12
}
```

Supported event types include: `contract.source.updated`, `change.created`, `change.updated`, `analysis.run.updated`, `migration.proposal.updated`, `migration.pr.updated`, `verification.updated`, `notification.created`, `policy.updated`.

SSE messages carry no code snippets, secrets or full resource bodies. Clients re-fetch authorized resources. Reconnect supports `Last-Event-ID`; server replay window is bounded. Polling fallback is mandatory.
