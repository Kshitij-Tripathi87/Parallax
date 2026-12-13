# 46 — Staging Qualification Checklist

**Baseline:** Parallax `main` at `56e43dff05e53efb9e45b13a0458a5cf0bd5f8a0`.
**Purpose:** Controlled qualification of the existing browser OIDC sign-in and evidence-selection explanation path.
**Release rule:** Do not move `WS-01-T01` out of queued until both Gate A and Gate B pass in the approved staging environment.

## Standing rules

- No live identity-provider or model-provider call outside the owner-approved qualification window.
- Keep `PARALLAX_AI_ENABLED` unset or `false` except for the approved Gate B window. Revert it immediately afterward.
- Do not place bearer tokens, authorization codes, cookies, provider credentials, source content or raw evidence in captured artifacts.
- Use a staging-only identity client, test principal, tenant, repository, trusted workflow and provider project.
- The staging infrastructure proposal remains approval-pending. Do not provision paid resources or incur provider charges without explicit owner approval.
- A local mock test or successful GitHub Actions run is not a substitute for either live gate.

---

## Gate A — Browser sign-in against the staging identity provider

### A0. Configuration and startup preflight

The API constructs the configured sign-in provider at startup. Invalid configuration prevents the API from starting.

| Setting | Required assertion |
|---|---|
| `PARALLAX_BROWSER_OIDC_ISSUER` | HTTPS URL; no username, password, query or fragment |
| `PARALLAX_BROWSER_OIDC_AUTHORIZE_URL` | HTTPS and same origin as issuer |
| `PARALLAX_BROWSER_OIDC_TOKEN_URL` | HTTPS and same origin as issuer |
| `PARALLAX_BROWSER_OIDC_JWKS_URL` | HTTPS and same origin as issuer |
| `PARALLAX_BROWSER_OIDC_CLIENT_ID` | Non-empty |
| `PARALLAX_BROWSER_OIDC_CLIENT_SECRET` | Non-empty confidential-client secret |
| `PARALLAX_BROWSER_OIDC_PUBLIC_ORIGIN` | HTTPS console origin, no credentials |
| `PARALLAX_BROWSER_OIDC_STATE_KEY` | Exactly 32 bytes encoded as 64 hexadecimal characters |

**Important deployment constraint:** `configuredSignIn` currently requires the authorize, token and JWKS URLs to share the issuer's origin. Some identity providers host JWKS on a separate origin. Verify this compatibility before provisioning; do not weaken the origin guard as a quick fix.

The callback is constructed as `/v1/auth/callback` on `PARALLAX_BROWSER_OIDC_PUBLIC_ORIGIN`. For this deployment, that must be the public console origin because the browser uses the same-origin `/v1` proxy.

### A1. Start route and authorization redirect

Request:

```http
GET https://<console-origin>/v1/auth/start
```

Assert:

- HTTP 302 to the configured authorize URL.
- `response_type=code`.
- `code_challenge_method=S256`.
- State and nonce are each 43-character base64url values.
- Redirect URI equals `https://<console-origin>/v1/auth/callback`.
- A `__Host-parallax-login` cookie is set with `Secure`, `HttpOnly`, `SameSite=Lax`, `Path=/` and `Max-Age=300`.
- The Next.js proxy preserves the upstream `Location` and `Set-Cookie` headers.

The staging origin must use HTTPS. A `__Host-` cookie is rejected by browsers on ordinary HTTP origins.

### A2. Console origin binding

Set `PARALLAX_BROWSER_OIDC_PUBLIC_ORIGIN` to the public console origin, not an internal API hostname.

The browser posts to the console origin. The proxy forwards the original `Origin` header. The explanation request handler compares that value with the configured public origin. A mismatch produces 403 `ACCESS_DENIED`.

Sign-in and explanation are separate flows, so a successful sign-in does not prove that the explanation origin is configured correctly.

### A3. Negative — identity not provisioned

Complete the identity-provider flow using a principal that has no matching user-and-membership record.

Expected:

- Callback returns 401 `SIGN_IN_FAILED`.
- The login-state cookie is cleared.
- No console session is issued.

Capture this negative result; it is part of the gate, not an optional sanity check.

### A4. Positive — provisioned identity

Provision a staging-only principal with:

- A matching `users.identity_provider` and `users.provider_subject` record.
- An active organization membership.
- An active repository and repository read grant for the test user.

Complete the sign-in flow.

Expected:

- Callback returns 303 redirect to `/evidence`.
- `__Host-parallax-session` cookie is set with `Secure`, `HttpOnly`, `SameSite=Lax`, `Path=/` and `Max-Age=28800`.
- A subsequent authorized evidence read succeeds.

### A5. Authentication negative controls

Each case must be rejected without issuing a session:

- State mismatch.
- Replayed or invalid authorization code.
- Expired login-state cookie (older than five minutes).
- ID token with wrong audience.
- ID token with missing or incorrect nonce.
- Invalid signature or issuer.

Expected callback failure is 401 `SIGN_IN_FAILED`, with the state cookie cleared.

### A6. Sign-in UI binding

`PARALLAX_BROWSER_SIGN_IN=enabled` controls whether the sign-in button is rendered. The configured API route and the UI button are separate controls.

Test both configurations on `/evidence` with valid workspace/repository/change IDs and no session:

- Flag unset: text indicates sign-in is required; no sign-in button is shown.
- Flag enabled: sign-in button appears and submits to `/v1/auth/start`.

### Gate A pass/fail

**Pass:** A1–A6 all observed; A3 is rejected for the expected reason; A4 creates a valid session and the session can read the authorized repository.

**Fail:** Any unexpected 500, successful session for an unprovisioned identity, acceptance of an invalid ID token, or access to an unauthorized repository.

---

## Gate B — One approved gateway-backed explanation

### Existing controls and limitations

The current implementation provides structural per-job bounds:

- A unique job key across organization, snapshot, assessment, policy and requester.
- A queued-to-running state claim which prevents duplicate workers from claiming the same queued job.
- An interrupted-call guard that marks a long-running interrupted job failed rather than blindly retrying a potentially billed provider request.
- At most 32 candidate evidence records in the packet.
- At most eight unique evidence IDs accepted as output.
- OpenAI Responses output cap of 512 tokens and `store: false`.
- Bounded response body (32 KiB for the OpenAI adapter; 8 KiB for the generic HTTPS adapter).
- A two-second explanation timeout.
- Policy and repository-access checks before the provider call and again before saving the result.

**Important limitation:** There is no per-organization daily/monthly monetary budget, quota ledger or provider-cost reconciliation table in the current implementation. These controls bound the number and size of calls per job; they do not establish a dollar-denominated monthly spend cap. Do not describe them as a full billing budget.

### B0. Enable both application processes

`PARALLAX_AI_ENABLED=true` is required on both:

- API: permits creation of explanation jobs.
- Worker: permits construction of the configured provider.

If the API flag is disabled, a new request returns 403 `AI_DISABLED`. A worker without provider configuration cannot complete a queued provider-backed task.

Enable only for the approved Gate B window.

### B1. Provider configuration

For OpenAI Responses:

- `PARALLAX_EXPLANATION_PROVIDER_KEY=openai-responses`
- `PARALLAX_OPENAI_MODEL=<approved exact model ID>`
- `PARALLAX_OPENAI_API_KEY=<staging-only key>`

For an approved generic HTTPS gateway:

- `PARALLAX_EXPLANATION_PROVIDER_KEY=<configured policy key>`
- `PARALLAX_EXPLANATION_PROVIDER_URL=https://<approved-gateway-endpoint>`
- `PARALLAX_EXPLANATION_PROVIDER_TOKEN=<staging-only token>`

The worker fails startup on incomplete or invalid provider configuration. The gateway URL must use HTTPS and cannot contain user information, query or fragment. Credentials cannot contain CR/LF.

### B2. Tenant policy binding

The current active `policy_sets` row must have:

- `config.aiEnabled = true`.
- `config.explanationProvider` exactly equal to the configured job provider key.
- The policy must remain the newest active policy for the organization.

The provider-key strings are exact and case-sensitive. Verify the policy and worker configuration before enabling the test.

### B3. Happy path

Using the provisioned user, authorized repository and a finalized `customer_authorized` assessment:

Request:

```http
POST /v1/organizations/:org/repositories/:repo/changes/:change/explanations
Origin: https://<console-origin>
Cookie: __Host-parallax-session=<staging-session>
```

Expected:

- HTTP 202 with a task ID and `state: queued`.
- Poll `GET …/explanations/:taskId` until terminal state.
- Job reaches `completed`; outcome has `state: ready`.
- One to eight selected evidence claims are returned.
- Every selected evidence ID exists in the assessment's authorized provenance.
- The stored assessment digest matches the assessment being explained.

Do not assume synchronous completion.

### B4. Duplicate request / at-most-one call

Submit the identical request twice with the same user, assessment and active policy.

Assert:

- Both responses refer to the same task ID.
- Only one explanation job exists for that unique key.
- Only one corresponding outbox event is created.
- The approved gateway's own access log records exactly one provider request.

Use the gateway access log as the authoritative provider-call count, not only Parallax's database.

### B5. Fail-closed cases

| Trigger | Expected behavior |
|---|---|
| AI flag disabled on API | 403 `AI_DISABLED`; no job or provider request |
| Request Origin differs from configured public origin | 403 `ACCESS_DENIED`; no provider request |
| Active policy disabled or provider key mismatch | Job blocked with `policy_or_provider_unavailable`; no provider request |
| Assessment is not `customer_authorized` | Job fails with `unsupported_assessment`; no provider request |
| Gateway 5xx or timeout | Job fails with `provider_error` or `timeout` |
| Gateway returns non-JSON or wrong content type | Job fails with `provider_error` |
| Valid JSON contains malformed schema or unknown evidence IDs | Output rejected as `invalid_output` |

The distinction in the last two rows reflects the current provider adapter: transport/content-type failures are provider errors; JSON that reaches evidence-output validation but fails it is invalid output.

### B6. Policy kill switch during an in-flight call

Start a provider-backed task and, while it is running, disable AI in the active tenant policy.

Expected:

- The worker rechecks policy before saving the result.
- The result is not persisted as completed.
- The job transitions to `blocked` with `policy_changed`.

### Gate B pass/fail

**Pass:** B3 completes with provenance-valid claims; B4 proves exactly one gateway request; B5 rejects all listed invalid conditions; B6 blocks a result when policy changes during execution.

**Fail:** Any completed outcome references evidence absent from the authorized packet, a duplicate produces an additional provider call, or a disabled policy permits result persistence.

---

## Operational checks and known gaps

### Worker readiness

The worker exposes an internal `GET /ready` health endpoint on `PARALLAX_WORKER_HEALTH_HOST` and `PARALLAX_WORKER_HEALTH_PORT` (defaults: `0.0.0.0:3002`). It reports ready only after the outbox-dispatch loop has completed a successful dispatch within the last 15 seconds.

Keep this port private to the staging service network. Do not route it through the public console/API reverse proxy or expose it to the internet. This heartbeat proves that the worker process and dispatch loop are progressing; it does not prove that a particular provider call or queue handler succeeded. Use task/job state and logs for that evidence.

### Explanation UI

The `/evidence` page now includes an **AI evidence selection** panel for customer-authorized assessments. The console action is rendered only when `PARALLAX_AI_UI_ENABLED=enabled` is set on the web deployment. This flag controls the UI affordance only; it does not enable provider access.

Gate B still requires `PARALLAX_AI_ENABLED=true` on both the API and worker, an active tenant policy with the exact provider key, and the approved provider configuration. The browser POST goes through the same-origin `/v1` proxy with the user's session and console `Origin`; the API returns a task ID, and the panel polls the task until it reaches a terminal state.

The UI deliberately calls this **evidence selection**, not a free-form explanation: the provider can select only existing provenance IDs. It displays each selected evidence class, confidence and reason code, and links to a provenance record when that record is present on the current page. Structural severity, source impact, verification status and all deterministic facts remain server-derived and unchanged by the model.

For Gate B capture, retain the authenticated POST, task state transitions, final outcome and gateway access-log count. A screenshot may supplement those artifacts, but it does not replace the API, database and gateway evidence.

### Monetary spend

A real monetary budget remains a follow-up implementation item. Until a server-side per-tenant budget reservation, usage ledger and reconciliation path exist, keep the staging provider key project-restricted, set provider-side project limits where available, cap the qualification to one approved happy-path call plus necessary negative tests, and monitor the provider's own usage dashboard.

---

## Evidence capture

For each individual assertion, capture:

- Gate ID and item ID.
- UTC timestamp and staging origin.
- Deployed commit SHA and image digests.
- Test script/workflow run and redacted output.
- HTTP status and safe error code.
- Relevant task/job ID and state transitions.
- Redacted `ai_explanation_jobs` state, outcome and timestamps for Gate B.
- Gateway request reference and provider-side request count for B4.
- Safe database verification output for staging provisioning and policy state.

Never include secrets, cookies, bearer tokens, authorization codes, raw repository source or unredacted evidence payloads.

Record each assertion as pass or fail. A gate with one failed required item has not passed.

## Release transition

Move `WS-01-T01` only after both Gate A and Gate B have passed and their evidence has been reviewed. If either external provider or infrastructure approval is unavailable, leave the gate queued and record the blocker; local mocks do not substitute for a live pass.
