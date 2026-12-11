# 37 — API Route, Service, Persistence and Authorization Matrix

This matrix is the implementation contract joining HTTP routes to application services, repositories, side effects and tests. Route handlers must remain thin: parse → authenticate → authorize → call service → map result. No SQL, graph traversal, LLM prompt or GitHub HTTP request belongs in a route handler.

| Method and path | Auth | Role / scope | Service | Persistence / side effect | Main tests |
|---|---|---|---|---|---|
| `GET /v1/me` | Session | Authenticated user | `identity.service.getCurrentUser` | Read users and memberships | identity mapping; no other user's memberships |
| `GET /v1/organizations` | Session | Own memberships only | `identity.service.listOrganizations` | Read memberships/orgs under identity RLS path | only memberships of caller |
| `POST /v1/organizations` | Session | Authenticated user | `identity.service.createOrganization` | Insert organization + owner membership in one transaction; audit | atomic rollback; slug conflict |
| `GET /v1/organizations/{orgId}` | Session | Member | `identity.service.getOrganization` | Read tenant row | non-member returns indistinguishable 404 |
| `GET /v1/organizations/{orgId}/members` | Session | Owner/admin (viewer read policy may be narrowed) | `identity.service.listMembers` | Read membership/user summaries | role visibility and no email leakage |
| `GET /v1/organizations/{orgId}/github/installations` | Session | Admin/owner | `github-installation.service.list` | Read installation metadata | revoked installation state |
| `POST /v1/github/installations/callback` | Session + signed state | Owner/admin | `github-installation.service.complete` | Store installation; audit; outbox sync | CSRF state, duplicate callback |
| `GET /v1/organizations/{orgId}/repositories` | Session | Member | `repository.service.list` | Read repos linked to active install | installation/repo selection scope |
| `POST /v1/organizations/{orgId}/repositories/{repositoryId}/sync` | Session | Admin/owner | `repository.service.requestSync` | Idempotency row + outbox job | duplicate key, revoked installation |
| `GET /v1/organizations/{orgId}/integrations` | Session | Member | `integration.service.list` | Read integration registry | tenant pagination |
| `POST /v1/organizations/{orgId}/integrations` | Session | Admin/owner | `integration.service.create` | Insert integration + audit | duplicate/provider validation |
| `GET /v1/organizations/{orgId}/integrations/{integrationId}` | Session | Member | `integration.service.get` | Read detail and mappings | foreign tenant not found |
| `POST /v1/organizations/{orgId}/integrations/{integrationId}/sources` | Session | Admin/owner | `contract-source.service.create` | Insert source config + audit | source allowlist/SSRF input |
| `POST /v1/organizations/{orgId}/contract-sources/{sourceId}/sync` | Session | Member/admin according to policy | `contract-source.service.requestSync` | Idempotency + outbox | duplicate sync and disabled source |
| `GET /v1/organizations/{orgId}/contract-sources/{sourceId}/versions` | Session | Member | `contract-source.service.listVersions` | Read versions | tenant/source membership |
| `GET /v1/organizations/{orgId}/changes` | Session | Member | `change.service.list` | Cursor-paginated changes/impacts | stable cursor and filter validation |
| `GET /v1/organizations/{orgId}/changes/{changeId}` | Session | Member | `change.service.getDetail` | Read change, graph fragment, provenance | graph incomplete and unsupported states |
| `POST /v1/organizations/{orgId}/analysis-runs` | Session | Member+ | `analysis.service.createRun` | Insert run + outbox job | same source pair, idempotency, repo access |
| `GET /v1/organizations/{orgId}/analysis-runs/{runId}` | Session | Member | `analysis.service.getRun` | Read run state | tenant and status |
| `GET /v1/organizations/{orgId}/analysis-runs/{runId}/report` | Session | Member | `analysis.service.getReport` | Read accepted report artifact | schema version and redaction |
| `POST /v1/organizations/{orgId}/analysis-reports` | GitHub Actions OIDC | Registered workflow/repository | `analysis.service.ingestReport` | Validate claims/report, persist report/graph and outbox | OIDC claims, report digest, replay |
| `POST /v1/ci/identity/validate` | GitHub Actions OIDC | Registered workflow | `analysis.service.validateCiIdentity` | No persistent change; security log without token | wrong issuer/aud/ref/expiry |
| `POST /v1/organizations/{orgId}/changes/{changeId}/migration-proposals` | Session | Member+ and policy eligible | `migration.service.requestProposal` | Insert requested proposal + job + audit | unresolved impact and disabled AI policy |
| `GET /v1/organizations/{orgId}/migration-proposals/{proposalId}` | Session | Member | `migration.service.getProposal` | Read proposal/patch/PR | patch contents redacted and scoped |
| `POST /v1/organizations/{orgId}/migration-proposals/{proposalId}/approve-pr` | Session | Owner/admin or explicit policy role | `migration.service.approveDraftPr` | Record approval, enqueue PR creation, audit | base SHA, repository, allowed path binding |
| `GET /v1/organizations/{orgId}/migration-proposals/{proposalId}/verification` | Session | Member | `verification.service.listForProposal` | Read run/checks | stale SHA and missing checks |
| `POST /v1/webhooks/github` | GitHub HMAC | Valid signature and delivery ID | `github-installation.service.receiveWebhook` / `verification.service.ingestEvent` | Durable delivery dedupe + outbox | invalid signature, replay, out-of-order |
| `GET /health/live` | None | Infrastructure probe | no service | no DB requirement | responds while process is alive |
| `GET /health/ready` | None | Infrastructure probe | dependency readiness | DB/queue/config checks | 503 when required dependency is unavailable |

## Mandatory behavior for every tenant route

1. Resolve session or machine identity before tenant authorization.
2. Derive organization membership from verified server-side identity; never trust organization ID in body as proof of access.
3. Load parent resource with organization predicate; do not first load by global ID and then trust it.
4. Use transaction-local DB context; clear automatically at transaction completion.
5. Apply role/policy check at service layer even when UI hides a button.
6. Emit audit event for security-sensitive mutations.
7. Use idempotency for retriable create/trigger operations.
8. Return stable error envelope with correlation ID and safe details only.

## Idempotency scope

- `POST /organizations`: user ID + operation + idempotency key.
- Repository sync: organization + repository + idempotency key.
- Contract sync: organization + source + idempotency key.
- Analysis run: organization + repository + contract pair + commit SHA + idempotency key.
- Report ingestion: registered workflow + repository ID + commit SHA + report digest.
- Migration proposal: organization + change + repository + base SHA + idempotency key.
- PR creation: proposal ID + base SHA + approved patch hash.

Same key and same normalized request returns the original receipt. Same key and different request returns `IDEMPOTENCY_CONFLICT`.

## Error mapping

Use `docs/29_API_ERROR_AND_STATE_CATALOG.md` as the canonical error catalogue. Route modules must not invent one-off error names. Any new stable API error requires a catalogue update, OpenAPI response update and tests.
