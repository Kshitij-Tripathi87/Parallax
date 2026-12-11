# Parallax Console — visual redesign v2

This is the React/Next.js front-end prototype for the Parallax dependency-intelligence console.

## Run locally

Use Node.js 26 (see `.nvmrc`).

```bash
cd apps/web
npm install
npm run dev
```

Then open `http://localhost:3000`.

## Design direction

- Dark-first solid graphite surfaces.
- No gradients, glassmorphism, blur panels or neon glow.
- Persistent left sidebar with a small semantic SVG illustration and a two-line label for each feature.
- Main workspace emphasizes dependency evidence, changes and verification state.
- Responsive behaviour for desktop, tablet and mobile.

## Screens included

- Overview
- Changes and change-investigation drawer
- Integrations
- Migrations
- Verification
- CLI
- Analysis runs
- Policies
- Settings

The Contract-to-Code Evidence Graph is presented contextually within the change-investigation experience, and in the overview's compact relationship illustration.

## Important implementation boundary

This package is a functional UI prototype with local state and illustrative data. It does not yet authenticate users or call the Parallax backend. Buttons that would require backend services are intentionally demo-only. Replace `lib/demo-data.ts` with typed API clients when the API service is implemented.

## Visual references

- `../../design/previews/parallax-overview-dark.png` — overview composition.
- `../../design/previews/overview.html` — static HTML style preview.
- `../components/FeatureThumb.tsx` — small feature illustrations.
- `../app/globals.css` — visual tokens and responsive rules.

## Validation

The TS/TSX files were parsed with TypeScript 5.8.3 using `transpileModule` with zero syntax diagnostics. A full Next.js build, lint, runtime test, accessibility audit and API integration have not been run because package installation and a backend are not yet qualified.
