# Hosted evidence and validation

## Validation evidence

`npm run test:matrix` executes the 3,000 published combination rows against
local graph construction, traversal, authorization policy, and exact-commit
verification policy. The generated inventory includes all 3,164 published IDs
and preserves their order and scenario names. Named obligations without an
attested test remain marked separately. Local policy fixtures cannot attest
OIDC, tenant database authorization, browser behavior, or provider behavior.

The CI database job applies the SQL migrations to native PostgreSQL and runs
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

Apply `0011_git_object_ids.sql` before rolling out SHA-256 ingestion. It
widens the workflow, run, receipt and graph commit columns while preserving
existing 40-character SHA-1 IDs and the composite foreign keys. The API
validates both full Git object formats and matches the complete workflow and
commit strings. The proofs exercise locally signed OIDC tokens and native
PostgreSQL. Qualify GitHub's live claims separately on the approved workflow.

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
source and free-form factual claims. AI is disabled unless
`PARALLAX_AI_ENABLED=true` is set explicitly on the API and worker. Keep the
switch unset or set it to `false` for local development. With the switch off,
the API refuses new explanation jobs and the worker loads no provider.

For an approved activation, set `PARALLAX_EXPLANATION_PROVIDER_KEY` on the
worker and match it in the active tenant policy's `explanationProvider` with
`aiEnabled: true`. The `openai-responses` selector uses an explicit
`PARALLAX_OPENAI_MODEL` and the secret `PARALLAX_OPENAI_API_KEY`. It calls
the official Responses endpoint with storage disabled, bounded response
size and output tokens, and a strict schema for evidence ID selection.
For the generic HTTPS gateway, use a distinct provider key and set
`PARALLAX_EXPLANATION_PROVIDER_URL` and `PARALLAX_EXPLANATION_PROVIDER_TOKEN`.
Tests use local fixtures and mocked HTTP responses. [OpenAI Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create)

The evidence stream accepts a repository ID and the prior opaque revision.
Each connection reauthorizes the session and checks the latest 128 finalized
snapshots for that repository. An invalidation contains an empty payload.
Clients can use it to refresh the authenticated REST data.

## Qualification gates

GitHub Actions passed the build, contracts and database jobs. Live browser
sign-in and gateway-backed explanations remain pending. `WS-01-T01` stays
queued until both pass in staging. [Passing GitHub Actions run](https://github.com/Kshitij-Tripathi87/Parallax/actions/runs/48715499588)

The [staging infrastructure proposal](STAGING_INFRASTRUCTURE_PROPOSAL.md)
records the deployment, cost and trust decisions pending approval.

## Trusted CI verification evidence

Migration `0012_trusted_ci_verification.sql` adds `trusted_workflows.required_checks`.
Required check names are configured on the trusted workflow record by the operator; they
are not accepted from a submitted graph. For example:

```sql
UPDATE trusted_workflows
SET required_checks = ARRAY['Build', 'Unit tests']::text[]
WHERE organization_id = '<organization-uuid>'
  AND repository_id = '<repository-uuid>'
  AND workflow_path = '.github/workflows/parallax.yml';
```

Names are exact and case-sensitive. An empty array preserves discovery-only behavior and
can never produce a `passed` result. Keep the list to the checks that must succeed before
the change is considered verified.

A submitted `verification_check` must include its name, the exact trusted OIDC workflow
reference, workflow run attempt, tested commit and conclusion. It must be connected to
the pinned commit with a `VERIFIED_BY` edge and a `ci_verification` provenance record.
That record must identify the `github-actions` producer at the trusted workflow's pinned
SHA. Promotion rejects mismatched workflow references, attempts, provenance, missing
edges, and synthetic-fixture evidence. The independent graph-review gate remains in
place.

The decision evaluator considers only configured required checks. It selects the newest
attempt per check, rejects conflicting conclusions for one attempt, and compares results
to the exact analysis commit. The read model reports `passed`, `failed`, `stale`,
`incomplete`, `untrusted`, `discovered` or `not_observed`; a pending, skipped,
neutral or action-required result cannot be green.

This is a signed trusted-workflow attestation carried through the authenticated OIDC
intake path. Parallax does not independently poll the GitHub Checks API in this increment.

## Server-bound evidence scope

Migration `0013_trusted_evidence_scope.sql` adds an explicit scan policy to
each trusted workflow. Existing workflow rows have no configured scope, so
promotion rejects them with `SCOPE_POLICY_UNCONFIGURED` until an owner
provisions the policy. Submitted reports cannot widen or redefine their own
evidence scope.

Configure roots, language allowlist, scan ceilings, required limitations,
analyzer identity and adapter identity on the trusted workflow record. Example:

```sql
UPDATE trusted_workflows
SET expected_include_roots = ARRAY['src']::text[],
    expected_exclude_roots = ARRAY['src/generated']::text[],
    allowed_languages = ARRAY['typescript']::text[],
    required_limitations = ARRAY[]::text[],
    expected_max_files = 20000,
    expected_max_file_bytes = 1048576,
    expected_max_total_bytes = 52428800,
    expected_analyzer_name = 'parallax-analyzer',
    expected_adapter_name = 'openapi-adapter',
    expected_adapter_version = '1'
WHERE organization_id = '<organization-uuid>'
  AND repository_id = '<repository-uuid>'
  AND workflow_path = '.github/workflows/parallax.yml';
```

Names and language identifiers are exact. Include and exclude roots are exact
sets; reported languages must be a unique, non-empty subset of allowed
languages. Reported resource limits may be stricter than configured ceilings
but cannot exceed them. The reported file count must be at least the number
of unique file paths represented in the graph and cannot exceed the trusted
maximum. Every policy-required limitation must be present. Analyzer and
adapter names and versions are pinned to server-side values. Any mismatch is
rejected before promotion.

The API role receives column-level SELECT on intake metadata used for
idempotency and receipts, but no SELECT privilege on the raw
`ci_report_intake.report` payload. The worker retains separate access and
reads the payload only for promotion.

## CI identity provider availability and request diagnostics

A GitHub Actions JWKS fetch timeout or network failure is reported as
`503 CI_IDENTITY_PROVIDER_UNAVAILABLE` with `Retry-After: 5`. The intake
endpoint does not persist the report in this case. Invalid signatures, issuer,
audience, token lifetime, claims and unknown signing keys remain
`401 CI_IDENTITY_INVALID`; clients should not retry an invalid token as if it
were a temporary provider outage.

API request logs use the server-generated request ID, route template, method,
status and a bounded error classification. Authorization, cookies, response
cookies and request bodies are redacted. Worker queue and outbox failures emit
structured events with error class and a safe error code only; raw exception
messages, connection strings, report contents and credentials are not logged.

## Graph supersession edges

`SUPERSEDES` now supports acyclic historical replacement relationships
between nodes of the same type. The evidence graph validator rejects
cross-type supersession and cycles; PostgreSQL persists the same relation
through migration `0015_supersedes_edges.sql`. This is graph-history metadata,
not an assertion that the newer node has been verified.


## Live staging qualification

Use [the staging qualification checklist](46_STAGING_QUALIFICATION.md) for the browser OIDC sign-in and gateway-backed explanation gates. The checklist distinguishes locally testable behavior from live trust-boundary evidence and documents the current per-job AI bounds without overstating them as a monetary budget. Keep `WS-01-T01` queued until both live gates pass.

## Authenticated workspace discovery

The API exposes `GET /v1/organizations` to list organizations for the signed-in user and `GET /v1/organizations/:orgId/repositories` to list repositories for which the user has an explicit `repository_read_grants` row. Both endpoints use the opaque console session cookie, transaction-local user/tenant context and `Cache-Control: private, no-store`. Organization membership alone does not grant repository visibility. The API runtime role therefore needs SELECT on `organizations`; the table's existing RLS policy limits visible rows to the authenticated user's memberships. Reapply `runtime-grants.sql` as the migration administrator when deploying this permission change.
