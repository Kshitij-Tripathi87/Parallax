# Parallax Console

The canonical web application is the root workspace package at `apps-web/` (npm
workspace `@parallax/console`). The older `parallax-web-redesign/apps/web`
tree is a historical design copy; new console work belongs in `apps-web/`.

## Toolchain

Use the repository-pinned versions: Node.js 26.13.0 and npm 11.20.0.

From the repository root:

```sh
npm ci --ignore-scripts
npm run dev --workspace @parallax/console
```

Open `http://localhost:3000`. For the full local API, worker, console and PostgreSQL
stack, use [the local application Compose runbook](../docs/LOCAL_APPLICATION_COMPOSE.md).

## Verification evidence

The live evidence route is `/evidence`. It reads the authenticated API read model and
shows the impact assessment, required CI checks and their provenance receipts. The
console home page does not silently fall back to fabricated metrics when the API is
unconfigured. The illustrative prototype is available only when
`PARALLAX_DEMO=enabled` is explicitly set.

## Checks

From the repository root:

```sh
npm test
npm run lint
npm run build
```

`npm test` executes the complete validation matrix, including the console's server-render
tests and cross-contract enum parity checks. `npm run lint` runs the Next.js 16 flat
ESLint configuration for this package. `npm run build` builds all npm workspaces.

## Design and source ownership

- `app/globals.css`: light/dark semantic tokens and responsive application styling.
- `app/evidence/page.tsx`: evidence and verification receipt view.
- `components/ParallaxConsole.tsx` and `components/Screens.tsx`: the explicitly enabled illustrative prototype.
- `lib/demo-data.ts`: illustrative fixtures only; never use these as live customer metrics.
