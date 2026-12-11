# Light and dark theme implementation

## User experience

The top navigation contains an explicit `Light mode` / `Dark mode` switch. The label and accessible name describe the action that will be taken. `aria-pressed` reflects whether light mode is active.

## State lifecycle

1. The root layout runs a tiny early bootstrap script before the app content is painted.
2. It reads `localStorage.parallax-theme`, accepting only `light` or `dark`; otherwise dark is the default.
3. The root `<html>` element receives `data-theme` and `color-scheme`.
4. The client component reconciles React state with the root attribute after mount.
5. User interaction updates the root attribute immediately and persists the preference.
6. If storage is unavailable, the toggle still works for the current page session.

## Design rules

- Both themes use the same semantic component system and layout.
- Light surfaces are neutral whites and light greys with visible borders.
- Dark surfaces preserve the current charcoal palette.
- Purple is reserved for primary actions and selection states.
- Semantic status colours remain consistent across themes.
- Code/terminal panes remain dark in light mode for readable code presentation.
- No gradients, translucency or glassmorphism.

## Files changed

- `apps-web/app/globals.css`: converted hardcoded component color literals to property-scoped palette variables; introduced light-theme overrides and toggle styling.
- `apps-web/app/layout.tsx`: early preference bootstrap.
- `apps-web/components/ParallaxConsole.tsx`: theme state, persistence and accessible switch.
- `apps-web/package.json`: package version bumped to 0.3.0.

## Verification

CSS parsed with zero top-level parse errors. All 288 property-scoped palette variables referenced in the stylesheet have definitions. Modified TSX files passed TypeScript `transpileModule` syntax validation. A full Next.js build remains unverified because npm dependency installation timed out in this environment.
