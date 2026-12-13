# Parallax — API Dependency Intelligence and Reliability

The root npm workspace contains the existing console, offline OpenAPI comparison CLI,
Evidence Graph and local hosted-evidence components. Use Node.js 26.13.0 and npm 11.20.0
for workspace checks. `npm test` runs the complete validation matrix across the API,
worker, console, CLI, evidence graph and impact engine, including browser tests and the
3,164-case published inventory. `npm run test:matrix` remains available when you want
to invoke that runner explicitly.

~~~sh
npm ci --ignore-scripts
npm test
npm run build
node cli/src/index.ts contract diff baseline.openapi.yaml candidate.openapi.yaml
~~~

See [the CLI README](cli/README.md) for supported inputs, exit codes and limits.
The [Stripe qualification and graph notes](docs/44_STRIPE_QUALIFICATION_AND_EVIDENCE_GRAPH.md)
record the pinned public corpus, reproduction commands and evidence limits.
See [hosted evidence and validation](docs/45_HOSTED_EVIDENCE_VALIDATION.md) for
the API, evidence view, native PostgreSQL and matrix checks.
See [the local Compose and mock rehearsal runbook](docs/LOCAL_MOCK_REHEARSAL.md)
for provider-neutral local PostgreSQL and the hermetic sign-in/explanation tests.

Use `infra/compose.yaml` for PostgreSQL 18 with workspace development. It binds to
loopback, uses a persistent named volume and reads `PARALLAX_DB_PASSWORD` from
the local shell. The [full local application stack](docs/LOCAL_APPLICATION_COMPOSE.md)
runs the API, worker and console alongside PostgreSQL in a separate Compose project.

The canonical console lives in `apps-web/`; the API and background worker live in `apps/api/` and `apps/worker/`. The older `parallax-web-redesign/apps/web/` directory is a historical design copy, not the active application.

## Run the console locally

Requirements: Node.js 26.13.0 and npm 11.20.0.

~~~sh
npm run dev --workspace @parallax/console
~~~

Open http://localhost:3000. Use the **Light mode / Dark mode** control in the top bar to
switch themes. The preference is saved in localStorage under parallax-theme.

## Theme implementation

- apps-web/app/globals.css: semantic theme tokens and component palette tokens for both modes.
- apps-web/app/layout.tsx: early theme bootstrap to avoid a flash of the wrong theme.
- apps-web/components/ParallaxConsole.tsx: accessible theme switch and persistence.
- No gradients or glassmorphism are used.

## Qualification boundary

The console's demo state is illustrative. Live provider-backed sign-in and explanation
verification require the separately approved staging identity provider and gateway.
The local mock rehearsal is not live staging qualification. Runtime AI remains disabled,
no provider credentials are needed for the mock run, and WS-01-T01 remains queued
until both live staging checks pass.

## Licensing

No license has been selected or published for this repository. Do not assume that the
code is MIT-licensed or that public visibility grants reuse or redistribution rights.
The repository owner must choose and add an explicit license before external reuse is
permitted.
