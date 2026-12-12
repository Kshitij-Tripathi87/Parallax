# Local application Compose stack

Use [compose.app.yaml](../infra/compose.app.yaml) to run a local Next.js console, Fastify API, pg-boss worker, and PostgreSQL 18. The Compose project has its own persistent database volume. [The PostgreSQL-only configuration](../infra/compose.yaml) is still available for workspace processes.

The API and console bind their published ports to loopback. PostgreSQL, the bootstrap job, and the worker share an internal Docker network. The worker has no published port. The local API rejects CI report submissions without contacting GitHub OIDC, and browser sign-in and explanations are disabled. The console exposes a same-origin `/v1/*` proxy that forwards only `GET` and `POST` to the configured API origin; in local mode the only plain-HTTP destination allowed besides loopback is the internal `http://api:3001/` service. If the console requests evidence, it uses the same URL rules as the proxy. Run the [mock rehearsal](LOCAL_MOCK_REHEARSAL.md) for provider behavior.

## Start the stack

Use Docker Engine or Docker Desktop in Linux container mode with the Docker Compose plugin. The stack pins the Node 26.13.0 and PostgreSQL 18 image digests and installs workspace dependencies from the lockfile. The first build may pull public images and npm packages. It uses no cloud project or provider credentials.

In PowerShell, generate three passwords in the current shell. Keep the same values for subsequent commands that reuse the volume.

```powershell
$env:PARALLAX_LOCAL_DB_ADMIN_PASSWORD = [Convert]::ToHexString([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
$env:PARALLAX_LOCAL_DB_API_PASSWORD = [Convert]::ToHexString([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
$env:PARALLAX_LOCAL_DB_WORKER_PASSWORD = [Convert]::ToHexString([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
docker compose -f infra/compose.app.yaml config --quiet
docker compose -f infra/compose.app.yaml up --build --wait
```

On macOS or Linux:

```bash
export PARALLAX_LOCAL_DB_ADMIN_PASSWORD="$(openssl rand -hex 32)"
export PARALLAX_LOCAL_DB_API_PASSWORD="$(openssl rand -hex 32)"
export PARALLAX_LOCAL_DB_WORKER_PASSWORD="$(openssl rand -hex 32)"
docker compose -f infra/compose.app.yaml config --quiet
docker compose -f infra/compose.app.yaml up --build --wait
```

For repeated sessions, save those local values to an ignored `.env.local-app` file or inject them from a local secret store. Use `--env-file .env.local-app` on each Compose command if using a file. The administrator password is set when PostgreSQL creates the volume. Replacing the environment variable alone cannot change that password on an existing volume.

## Verify startup

- Open the console at <http://127.0.0.1:3000/> and API readiness at <http://127.0.0.1:3001/v1/health/ready>.
- The console proxies `/v1/*` to the API: <http://127.0.0.1:3000/v1/health/ready> returns the same readiness result.
- Run `docker compose -f infra/compose.app.yaml ps -a`. PostgreSQL, API, worker and console should be healthy. Bootstrap should exit with code zero. The worker health check observes the running dispatch loop.
- Requesting `/v1/auth/start` in this stack returns 404, directly or through the proxy. The console demo and local readiness checks are separate from authenticated staging access. In a non-Compose deployment with `PARALLAX_BROWSER_SIGN_IN=enabled`, an unauthenticated evidence page links to the same-origin `/v1/auth/start`.

The bootstrap waits for PostgreSQL, applies the checked-in SQL in order, provisions separate API and worker logins with the existing restricted grants, and initializes pg-boss. It records each migration and checksum in the same transaction as the migration. A repeat run checks the history and applies only new migrations. Runtime logins, grants and queue schema ownership are set up in one transaction. The worker owns its queue schema, while the bootstrap administrator owns the application tables. Runtime services start after bootstrap and receive their own database passwords.

Use a dedicated local database. Bootstrap stops if it finds application tables with no corresponding migration ledger. If it fails, use `docker compose -f infra/compose.app.yaml logs bootstrap` to identify the phase. Keep existing volumes while investigating.

## Stop and clean up

```sh
docker compose -f infra/compose.app.yaml down
```

This stops the stack and keeps its database. Add `--volumes` only when you intend to discard that local app database. The separately named PostgreSQL-only Compose project has a different volume.

The local stack does not satisfy the live staging gates. `WS-01-T01` stays queued until real staging sign-in and a gateway-backed explanation pass.
