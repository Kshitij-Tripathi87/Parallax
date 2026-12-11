# 08 — Backend API and Service Contracts

## 1. API principles

- Base path `/v1`.
- JSON request/response.
- OpenAPI 3 contract in `contracts/parallax-api.v1.openapi.yaml`.
- All tenant-owned requests derive organization scope from authenticated membership; clients cannot choose arbitrary `organizationId` without authorization.
- Cursor pagination for list endpoints.
- Idempotency keys for create/trigger operations.
- Consistent error envelope with stable code and correlation ID.
- Webhooks use raw body for signature verification before JSON processing.

## 2. Initial endpoints

### Identity / organizations
- `GET /v1/me`
- `GET /v1/organizations`
- `POST /v1/organizations`
- `GET /v1/organizations/{orgId}`
- `GET /v1/organizations/{orgId}/members`

### GitHub and repositories
- `GET /v1/organizations/{orgId}/github/installations`
- `POST /v1/github/installations/callback`
- `GET /v1/organizations/{orgId}/repositories`
- `POST /v1/organizations/{orgId}/repositories/{repositoryId}/sync`

### Integrations and contract sources
- `GET /v1/organizations/{orgId}/integrations`
- `POST /v1/organizations/{orgId}/integrations`
- `GET /v1/organizations/{orgId}/integrations/{integrationId}`
- `POST /v1/organizations/{orgId}/integrations/{integrationId}/sources`
- `POST /v1/organizations/{orgId}/contract-sources/{sourceId}/sync`
- `GET /v1/organizations/{orgId}/contract-sources/{sourceId}/versions`

### Changes and analysis
- `GET /v1/organizations/{orgId}/changes`
- `GET /v1/organizations/{orgId}/changes/{changeId}`
- `POST /v1/organizations/{orgId}/analysis-runs`
- `GET /v1/organizations/{orgId}/analysis-runs/{runId}`
- `GET /v1/organizations/{orgId}/analysis-runs/{runId}/report`
- `POST /v1/organizations/{orgId}/analysis-reports` (runner/CLI report ingestion; GitHub Actions OIDC identity, no static secret by default)
- `POST /v1/ci/identity/validate` (optional diagnostic endpoint for workflow trust validation)

### Migration and verification
- `POST /v1/organizations/{orgId}/changes/{changeId}/migration-proposals`
- `GET /v1/organizations/{orgId}/migration-proposals/{proposalId}`
- `POST /v1/organizations/{orgId}/migration-proposals/{proposalId}/approve-pr`
- `GET /v1/organizations/{orgId}/migration-proposals/{proposalId}/verification`

### Webhooks / health
- `POST /v1/webhooks/github`
- `GET /health/live`
- `GET /health/ready`

## 3. Error envelope

```json
{
  "error": {
    "code": "CONTRACT_UNSUPPORTED_DIALECT",
    "message": "The uploaded contract dialect is not enabled for this workspace.",
    "correlationId": "opaque-id",
    "details": []
  }
}
```

Never expose stack traces, secrets, tokens, raw repository content or provider credential payloads.

## 4. Authorization model

Roles: `owner`, `admin`, `member`, `viewer`.
- Owner: manage organization, billing and integrations.
- Admin: manage repositories, sources and members (except ownership transfer).
- Member: view and request analysis/migration actions allowed by policy.
- Viewer: read-only.

Resource checks always verify organization membership and resource parent organization. Machine identities are separate from user sessions. Customer CI report ingestion should validate GitHub Actions OIDC JWT claims against a pre-registered trusted workflow (repository ID, workflow path/ref, audience and commit SHA); do not embed a long-lived Parallax API token in repository secrets by default.

## 5. Rate and resource limits

- Body size limits per route.
- Upload file size limit and decompressed-size limit.
- Pagination max page size.
- Per-organization rate limits for analysis/migration triggers.
- Worker concurrency and provider rate limits.
- Timeouts on external requests and parsers.
- Request correlation ID propagated to jobs.

## 6. API implementation boundaries

Routes parse/validate, authenticate, authorize and call an application service. Application services orchestrate domain operations and repositories. Repositories own SQL. Routes do not contain SQL, graph rules, LLM prompts or GitHub request construction.
