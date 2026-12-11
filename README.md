# PARALLAX Console UI v2.1 — Dual Theme

The root npm workspace contains the existing console and an offline OpenAPI
comparison CLI. The archived redesign and backend/AI references are outside
the npm workspace. Use Node.js 26.13.0 and npm 11.20.0 for the workspace checks.

```sh
npm ci --ignore-scripts
npm test
npm run build
node cli/src/index.ts contract diff baseline.openapi.yaml candidate.openapi.yaml
```

See [the CLI README](cli/README.md) for supported inputs, exit codes and limits.
The [Stripe qualification and graph notes](docs/44_STRIPE_QUALIFICATION_AND_EVIDENCE_GRAPH.md)
record the pinned public corpus, reproduction commands and current evidence limits.
See [hosted evidence and validation](docs/45_HOSTED_EVIDENCE_VALIDATION.md) for
the current API, evidence view, and native PostgreSQL and matrix checks.
For the local PostgreSQL 18 service defined in `infra/compose.yaml`, set
`PARALLAX_DB_PASSWORD` in your shell and run
`docker compose -f infra/compose.yaml up -d postgres`. The CI database job
applies the database migrations on an empty PostgreSQL database and
exercises tenant isolation and graph finalization with restricted roles. Production role grants,
application tenancy enforcement, and the broader qualification suite are pending.

This package contains the Parallax console frontend with persistent light and dark themes.

## Run locally

Requirements: Node.js 26 LTS (or a compatible runtime satisfying the package engine), npm 10+.

```bash
cd apps-web
npm install
npm run dev
```

Open `http://localhost:3000`. Use the **Light mode / Dark mode** control in the top bar to switch themes. The preference is saved in `localStorage` under `parallax-theme` and applied before the page paints to avoid a theme flash.

## Theme implementation

- `app/globals.css`: semantic theme tokens and component palette tokens for both modes.
- `app/layout.tsx`: early theme bootstrap to avoid a flash of the wrong theme.
- `components/ParallaxConsole.tsx`: accessible theme switch, theme state and persistence.
- The dark terminal surfaces remain intentionally dark in light mode for code legibility.
- No gradients or glassmorphism are used.

## Important

The console uses illustrative demo data. Live backend connectivity,
authentication and GitHub App installation are pending.
