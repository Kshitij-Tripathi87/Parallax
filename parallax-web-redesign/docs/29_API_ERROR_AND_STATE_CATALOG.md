# 29 — API Error and State Catalogue

## 1. Error envelope

```json
{
  "error": {
    "code": "CONTRACT_UNSUPPORTED_DIALECT",
    "message": "The contract dialect is not enabled for this workspace.",
    "correlationId": "opaque-correlation-id",
    "details": []
  }
}
```

`message` is safe for user display. `details` contains only schema field paths/codes, never source snippets, tokens or stack traces.

## 2. Stable error codes

| Code | HTTP | Meaning | Retry? |
|---|---:|---|---|
| `AUTH_REQUIRED` | 401 | No valid user/machine identity | no |
| `ACCESS_DENIED` | 403 | Identity lacks permission | no |
| `TENANT_SCOPE_MISMATCH` | 404/403 | Resource not in active org | no |
| `VALIDATION_FAILED` | 400/422 | Request schema invalid | no |
| `IDEMPOTENCY_CONFLICT` | 409 | Same idempotency key, different request | no |
| `CONTRACT_INVALID` | 422 | Parse/validation failure | no |
| `CONTRACT_UNSUPPORTED_DIALECT` | 422 | Dialect not supported | no |
| `CONTRACT_SOURCE_UNAVAILABLE` | 502/503 | Source fetch failed | yes, bounded |
| `EXTERNAL_REF_BLOCKED` | 422 | Remote ref blocked by policy | no |
| `ADAPTER_UNSUPPORTED` | 422 | No supported SDK adapter | no |
| `ANALYSIS_INCOMPLETE` | 409/422 | Required analysis evidence missing | after config change |
| `PATCH_SCOPE_VIOLATION` | 422 | Proposed patch exceeds allowed scope | no |
| `BASE_COMMIT_MISMATCH` | 409 | Proposal base SHA changed | regenerate |
| `GITHUB_INSTALLATION_REVOKED` | 409 | Installation no longer valid | reconnect |
| `GITHUB_PERMISSION_MISSING` | 403 | App lacks required permission | upgrade permission |
| `WEBHOOK_SIGNATURE_INVALID` | 401 | HMAC signature invalid | no |
| `RATE_LIMITED` | 429 | Request/job rate limited | yes, respect Retry-After |
| `DEPENDENCY_NOT_READY` | 503 | Required dependency unavailable | yes |
| `INTERNAL_ERROR` | 500 | Unexpected failure | maybe; support correlation ID |

## 3. HTTP status conventions

- 200 read/update successful.
- 201 resource created synchronously.
- 202 accepted for asynchronous work.
- 204 deleted/acknowledged when no body.
- 400 malformed request.
- 401 unauthenticated/invalid webhook signature.
- 403 authenticated but forbidden.
- 404 absent or outside authorized scope.
- 409 conflicting state/idempotency/base SHA.
- 413 body too large.
- 422 semantically invalid/unsupported input.
- 429 rate limit.
- 500 unexpected internal failure.
- 503 not ready/temporary dependency unavailability.

## 4. State invariants

- Contract source `failed` is not `current`.
- Analysis `partial` does not become `succeeded` merely because some rules ran.
- Impact `unsupported` never counts as no impact.
- Proposal `proposed` is not `PR created`.
- PR `open_draft` is not accepted/merged.
- Verification `passed` requires all required checks on exact current head SHA.
- New PR head SHA invalidates current verification and creates a new run requirement.
- Deleted/revoked GitHub installation prevents new write actions.
