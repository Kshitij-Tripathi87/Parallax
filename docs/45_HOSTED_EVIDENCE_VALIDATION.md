# Hosted evidence and validation

## Validation evidence

`npm run test:matrix` executes the 3,000 published combination rows against
local graph construction, traversal, authorization policy, and exact-commit
verification policy. The generated inventory includes all 3,164 published IDs
and preserves their order and scenario names. Named obligations without an
attested test remain marked separately. Local policy fixtures cannot attest
OIDC, tenant database authorization, browser behavior, or provider behavior.

The CI database job applies the ten migrations to native PostgreSQL and runs
the matrix with a restricted database role and headless Chromium. It requires
a passing result for every published ID. Browser tests use rendered console
markup and local API fixtures. Staging sign-in and gateway verification require
the deployment and its configured providers.

## Local host configuration

Apply migrations to a development PostgreSQL database. Provision an API login
without table ownership or `BYPASSRLS`, then apply
`parallax-web-redesign/packages/db/runtime-grants.sql` with `api_role` set to
that role. The API uses `PARALLAX_DATABASE_URL` and `PARALLAX_CI_AUDIENCE` and
starts with `npm start --workspace @parallax/api`. It binds loopback by
default. Externally hosted traffic requires TLS, a configured database and
the deployment's standard rate limiting.

Intake requires a registered active installation and repository, a pinned
workflow SHA, exact subject, audience, owner and workflow claims, and an
existing run bound to the commit and contract version. See the
`CiGraphSubmission` request schema in the canonical OpenAPI document.
The API verifies GitHub's signature and writes the receipt, audit event and
outbox event in one transaction. A competing identical retry returns the
existing receipt.

Run `npm start --workspace @parallax/worker` with
`PARALLAX_WORKER_DATABASE_URL`, a separate restricted role using
`worker-grants.sql`, and the pg-boss schema already provisioned by the
migration administrator. The worker sends and marks an outbox event using
one database transaction. An independently authorized reviewer must check
the submitted evidence and call `record_graph_review` with its exact
intake, request and graph digests. Grant that function to the review service
only. It requires tenant and reviewer transaction context and an active
owner or admin membership. The worker rejects unbound claims, serializes
promotion by run, and publishes graph, provenance and impact atomically.

Retention uses the active tenant policy's integer `graphRetentionDays` setting
between 1 and 3650. An absent setting leaves automatic expiry disabled. Apply
`retention-grants.sql` to a dedicated restricted role, set
`PARALLAX_RETENTION_DATABASE_URL`, and schedule
`npm run retention --workspace @parallax/worker -- <organization-id>` for
each configured tenant. Each invocation expires up to 32 finalized graphs,
clears their intake payloads, preserves replay receipts, and records a
redacted audit event for each expiry in the same transaction.

Set `PARALLAX_API_URL` in the server-side web environment to open the live
`/evidence` view. The API accepts an opaque `__Host-parallax-session` from a
trusted session issuer, checks the stored digest and expiry, and requires
both an active membership and a repository read grant. The web console reads
only finalized assessments. Browser sign-in uses an OIDC code exchange,
PKCE, state, nonce and a secure opaque session cookie. Configure
`PARALLAX_BROWSER_OIDC_ISSUER`, `AUTHORIZE_URL`, `TOKEN_URL`, `JWKS_URL`,
`CLIENT_ID`, `CLIENT_SECRET`, `PUBLIC_ORIGIN` and `STATE_KEY` with that
same prefix. Use a 32-byte state key encoded as hex. Route `/v1` to the API
on the web origin, register the callback at `/v1/auth/callback`, and enable
the web sign-in link with `PARALLAX_BROWSER_SIGN_IN=enabled`. The canonical
issuer and subject must already exist in the user table. Unconfigured
consoles continue to show the demo.

The explanation API queues one job per assessment, requester, and policy.
The worker checks current consent and repository access before and after
the provider call and stores the result separately. The packet contains
bounded evidence metadata and accepts only selected IDs. It excludes raw
source and free-form factual claims. Set `PARALLAX_EXPLANATION_PROVIDER_KEY`,
`PARALLAX_EXPLANATION_PROVIDER_URL` and `PARALLAX_EXPLANATION_PROVIDER_TOKEN`
on the worker for an approved HTTPS gateway returning `{ "evidenceIds": [...] }`.
The tenant policy must set `aiEnabled` and the matching
`explanationProvider`. Native integration tests use a fake gateway and
exercise job enqueueing and replay without sending data externally.

The evidence stream accepts a repository ID and the prior opaque revision.
Each connection reauthorizes the session and checks the latest 128 finalized
snapshots for that repository. An invalidation contains an empty payload.
Clients can use it to refresh the authenticated REST data.

## Qualification gates

`WS-01-T01` remains queued pending a successful GitHub Actions run and
staging verification of browser sign-in with the configured identity provider
and explanations through the configured model gateway.
