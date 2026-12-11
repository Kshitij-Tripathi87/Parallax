# Light and dark theme implementation

## User experience

The top navigation contains an explicit `Light mode` / `Dark mode` switch. The label and accessible name describe the action that will be taken. `aria-pressed` reflects whether light mode is active.

## State lifecycle

1. The root layout runs an early bootstrap script before application content is painted.
2. It reads `localStorage.parallax-theme`, accepting only `light` or `dark`; otherwise dark is the default.
3. The root `<html>` element receives `data-theme` and `color-scheme`.
4. The client component reconciles React state with the root attribute after mount.
5. User interaction updates the root attribute immediately and persists the preference.
6. If storage is unavailable, the toggle still works for the current page session.

## Design rules

- Both themes use the same semantic component system and layout.
- Light surfaces are neutral whites and light greys with visible borders.
- Dark surfaces preserve the existing charcoal palette.
- Purple is reserved for primary actions and selection states.
- Semantic status colours remain consistent across themes and meet contrast targets for text.
- Code/terminal panes remain dark in light mode for readable code presentation.
- No gradients, translucency or glassmorphism.

## Files changed

- `apps/web/app/globals.css`: property-scoped palette variables, light-theme overrides and switch styling.
- `apps/web/app/layout.tsx`: early preference bootstrap.
- `apps/web/components/ParallaxConsole.tsx`: theme state, persistence and accessible switch.
- `apps/web/package.json`: UI package version bumped to 0.3.0.
- `design/tokens.json`: dual theme token contract.

## Verification

- CSS parsed with zero top-level parse errors.
- All 288 property-scoped palette variables referenced in the stylesheet have definitions.
- All light-theme foreground tokens pass a minimum 4.5:1 contrast check against the white surface.
- Modified TSX files passed TypeScript `transpileModule` syntax validation.
- Full Next.js production build remains unverified because npm dependency installation timed out in this environment.
