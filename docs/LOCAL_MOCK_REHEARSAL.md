# PARALLAX — Local Compose and Mock Rehearsal Runbook

**Target baseline:** Checkpoint 2, commit d96265eedb960f0ae2bb34d35b13f09bd4d4561d172771d3823287a5c88befba  
**Purpose:** prepare the provider-neutral local database dependency and rehearse browser sign-in and explanation-provider behavior using test doubles only.  
**Spend target:** USD 0.  
**AI runtime state:** disabled.  
**Staging qualification:** WS-01-T01 remains queued.

This runbook does not provision cloud resources, configure DNS, create external identity-provider clients, contact GitHub OIDC, contact OpenAI, or authorize staging spend.

## 1. Scope and operating model

The existing infra/compose.yaml is the provider-neutral local infrastructure baseline. It runs PostgreSQL 18 only:

- PostgreSQL is bound to 127.0.0.1:5432; it is not exposed on a public interface.
- The named Docker volume preserves local database state between restarts.
- The health check waits for PostgreSQL readiness.
- The database password is supplied through the operator's local shell environment; there is no committed password.
- No cloud-specific networking, secret manager, IAM identity, DNS record, load balancer, or managed database is required.

The CI database job parses this Compose file with a throwaway config-only password; it does not start this local service. The API, worker and Next.js console are still workspace applications, not Compose-built application images. For this checkpoint, do not invent Dockerfiles or container entrypoints merely to make the Compose file look like a full production stack. Run application code through the pinned npm workspace when needed. The local authentication and explanation rehearsal below uses Fastify injection and mocked provider transport; it does not require an API process, an identity-provider container, a model container, or a database.

The test doubles exercise the actual sign-in route and configured OIDC adapter, as well as the actual explanation validator and OpenAI Responses adapter. The OIDC mock signs a short-lived ID token with an ephemeral RSA key and serves its JWKS from an intercepted fetch. The Responses mock intercepts the worker's fetch and returns fixture JSON. Neither mock binds a public port or makes an outbound request.

## 2. Safety invariants

Keep these conditions true throughout the rehearsal:

1. PARALLAX_AI_ENABLED=false in the operator shell and in any local API/worker process.
2. Tenant policy aiEnabled remains false. Do not enable it to run the unit rehearsal.
3. Do not create or paste an OpenAI API key, generic gateway token, OIDC client secret, GitHub token, or cloud credential.
4. The rehearsal script starts the child process with only the required system paths, temporary directory settings and mock rehearsal flags.
5. The test provider's fixture-only values are hard-coded non-credentials inside tests and are consumed only by an intercepted fetch.
6. PARALLAX_TEST_DATABASE_URL is removed from the rehearsal child process, so this command cannot mutate a database.
7. Do not use real provider endpoints, real issuer URLs, DNS, a cloud project or a staging environment.
8. Do not change the task state of WS-01-T01. Only two passing live staging checks—human sign-in and a gateway-backed explanation—can unlock it.

The mock worker test deliberately constructs a test-only provider configuration with AI enabled so it can exercise the adapter. That configuration exists only in the test object; the rehearsal process environment is explicitly set to false, the test intercepts fetch, and no real API key is provided.

## 3. Prerequisites

Use the toolchain pinned by the repository:

- Node.js 26.13.0
- npm 11.20.0
- Docker Engine or Docker Desktop with Docker Compose v2, only if you want the local PostgreSQL service
- A clean working tree or a separate worktree for the rehearsal branch

Check the workspace:

~~~powershell
node --version
npm --version
git status --short
git rev-parse HEAD
~~~

Expected toolchain output is Node v26.13.0 and npm 11.20.0. Do not change the repository's toolchain to match a different machine.

## 4. Start the provider-neutral PostgreSQL service (optional for the mock tests)

The sign-in and provider mock tests do not require PostgreSQL. Start the database only when you also need to rehearse later database-backed application flows.

### Windows PowerShell

Generate a random local password in memory and export it to the current shell. Do not commit it or paste it into documentation.

~~~powershell
$bytes = [byte[]]::new(32)
[System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
$env:PARALLAX_DB_PASSWORD = [Convert]::ToBase64String($bytes)
docker compose -f infra/compose.yaml config --quiet
docker compose -f infra/compose.yaml up -d postgres
docker compose -f infra/compose.yaml ps
docker compose -f infra/compose.yaml exec -T postgres pg_isready -U parallax_admin -d parallax
~~~

### macOS / Linux shell

~~~bash
export PARALLAX_DB_PASSWORD="$(openssl rand -base64 32)"
docker compose -f infra/compose.yaml config --quiet
docker compose -f infra/compose.yaml up -d postgres
docker compose -f infra/compose.yaml ps
docker compose -f infra/compose.yaml exec -T postgres pg_isready -U parallax_admin -d parallax
~~~

Expected result: only the local PostgreSQL service is started and pg_isready reports that it accepts connections. Docker may need to download the PostgreSQL image the first time. This is local development infrastructure, not cloud provisioning.

Do not expose port 5432 beyond loopback. Do not point the local service at staging or production. The named volume is persistent. docker compose down stops the service but preserves the volume. docker compose down -v deletes the local database volume and is intentionally destructive; use it only when you explicitly want to discard local data.

## 5. Install the pinned workspace dependencies

From the repository root:

~~~powershell
npm ci --ignore-scripts
~~~

Use the lockfile exactly. Do not run npm install to rewrite dependency resolution as part of this rehearsal. The mock test command needs the dependencies already installed by the clean install.

## 6. Run the hermetic local sign-in and explanation rehearsal

Run:

~~~powershell
npm run rehearse:local-mocks
~~~

The command starts four targeted test files in a child process with a sanitized environment. It does not start the API, worker, browser, database, identity-provider server, model gateway or cloud resources.

### 6.1 Browser sign-in checks

The rehearsal executes both the route-level sign-in test and a mock of the production configuredSignIn OIDC adapter.

The production adapter is exercised using:
- an ephemeral RSA key pair generated at test time;
- a mock JWKS response returned by intercepted fetch;
- an ephemeral, short-lived ID token signed for the mock issuer and expected client audience;
- a mock token endpoint that checks authorization-code grant parameters, client ID, fixture-only client secret, callback URL and PKCE verifier;
- the actual application callback route and session-issuance interface.

Expected assertions:
- /v1/auth/start creates a cryptographically protected, short-lived state cookie.
- The authorization redirect includes state, nonce, client ID, callback URL, and an S256 PKCE challenge.
- The callback exchanges the mock authorization code using the matching verifier.
- The ID token signature, issuer, audience, subject, expiry and nonce are checked through the real JOSE verification path.
- An incorrect issuer, audience or nonce, a malformed subject, an expired token or an invalid signature rejects the callback before a session is issued.
- Session issuance receives only the hash of the opaque session token, not the raw cookie value.
- The resulting session cookie is Secure, HttpOnly, SameSite=Lax, host-only, and time-bounded.
- The login state cookie is cleared after completion.
- Unexpected network destinations fail the mock test immediately; the test permits only the mock issuer URLs.

The existing route test additionally checks state mismatch and one-time code replay rejection.

### 6.2 Explanation and model gateway checks

The rehearsal executes the API explanation validator tests and the worker Responses adapter tests.

Expected assertions:
- With the runtime feature flag absent or false, provider configuration returns unavailable and no fetch is permitted.
- The mock-only adapter test verifies the Responses request shape without calling OpenAI.
- The request uses store=false, bounded output tokens, strict JSON Schema and no tools.
- The packet contains only allowed evidence identifiers and minimized metadata, not free-form source excerpts.
- Only evidence IDs included in the request may be returned.
- Refusals, incomplete Responses, function/tool calls, malformed JSON, oversized response bodies, unknown IDs and attempts to add fields such as confidence or test status are rejected.
- The deterministic assessment digest and confidence are preserved; the model cannot rewrite impact, severity, confidence or verification facts.
- Timeouts and provider errors return unavailable states rather than fabricated explanations.

The mock transport uses Node's test mock for globalThis.fetch. The test process has no OpenAI API key or generic gateway credential. A regression that attempts an unexpected provider call fails the test instead of silently contacting a provider.

## 7. Expected local rehearsal output and interpretation

The exact TAP formatting depends on the Node release, but the targeted suite should complete with no failed, cancelled or skipped tests. The files cover:

| Test file | Behavior rehearsed |
|---|---|
| apps/api/test/sign-in.test.ts | Callback route, protected state cookie, state mismatch, replay rejection, session cookie hashing |
| apps/api/test/configured-sign-in-mock.test.ts | Production OIDC configuration, mock token exchange, JWKS signature verification, nonce, audience and PKCE |
| apps/api/test/explanation.test.ts | Evidence selection validation, bounded inputs, invalid claims and timeout |
| apps/worker/test/provider.test.ts | Default-off provider, intercepted Responses request, strict schema and failure cases |

These results prove local application behavior under test doubles. They do not prove that a third-party identity provider is configured, that a real browser can complete a hosted login, or that a live model gateway accepts and bills a request.

## 8. Broader local validation after the mocks pass

Run the standard repository checks:

~~~powershell
npm test
npm run test:matrix
npm run build
~~~

The native PostgreSQL integration test is conditional on PARALLAX_TEST_DATABASE_URL. The dedicated mock rehearsal strips that variable by design. Do not set it to an arbitrary database. To run the native flow later, use a disposable local PostgreSQL 18 database, apply every migration in numeric order, provision the separate non-owner API and worker roles, apply their grant scripts, and follow the existing database integration-test setup. Never use the migration administrator or table owner as an application runtime login.

The CI database job already supplies a disposable native PostgreSQL service and exercises the restricted role, tenant isolation, graph promotion and browser/API fixtures. Preserve its result as separate evidence from the local in-memory mock rehearsal.

## 9. Optional local application development

If you want to inspect the visual console independently, you can run the existing Next.js development server. It may show the current illustrative/demo state when the live API and browser identity configuration are absent. Do not interpret the demo view as authenticated staging behavior.

The API and worker are not included as Compose services in this checkpoint. Starting them requires a migrated disposable database, the restricted runtime roles, the worker queue schema, trusted test identities and an explicitly configured local data set. Do not bypass readiness checks or grant superuser privileges to make startup succeed.

## 10. Cleanup

Stop the optional local database:

~~~powershell
docker compose -f infra/compose.yaml down
Remove-Item Env:PARALLAX_DB_PASSWORD -ErrorAction SilentlyContinue
Remove-Item Env:PARALLAX_AI_ENABLED -ErrorAction SilentlyContinue
~~~

On macOS/Linux:

~~~bash
docker compose -f infra/compose.yaml down
unset PARALLAX_DB_PASSWORD
unset PARALLAX_AI_ENABLED
~~~

The normal down command preserves the named database volume. Use down -v only if the database content is disposable and you intend to delete it. No provider credentials should have been created or rotated as part of this exercise.

## 11. Evidence record and qualification boundary

Record:
- tested Git commit SHA;
- Node and npm versions;
- exact command;
- targeted test files and counts;
- full workspace/matrix/build result, if run;
- Docker Compose and PostgreSQL health result, if started;
- confirmation that real provider credentials and database URLs were not passed to the mock test process;
- confirmation that runtime AI stayed disabled and no external provider call was made.

Do not record raw tokens, client secrets, database passwords, cookies, or private-key material. Do not attach .env files or local database dumps to the evidence record.

**Release state remains unchanged:** AI runtime is disabled, spend remains $0, no staging infrastructure or DNS has been provisioned, and WS-01-T01 remains queued. It can be considered only after (1) human browser sign-in passes against the approved live staging identity provider and (2) one explanation passes through the approved live model gateway with the required evidence validation and spend controls.
