# PARALLAX Console UI v2.1 — Dual theme release notes

## Change summary

The console now supports both light and dark themes through a global top-bar switch.

### Implemented
- Accessible light/dark theme toggle.
- `aria-pressed` state and descriptive labels.
- Preference persistence in `localStorage` (`parallax-theme`).
- Early theme bootstrap to avoid a wrong-theme flash on reload.
- Property-scoped palette tokens for 288 hardcoded component colors.
- Light semantic surfaces, borders, text and status palettes.
- Terminal/code areas intentionally remain dark in light mode.
- Responsive icon-only switch at narrow viewport widths.
- Dual-theme overview design previews.

### Verification
- CSS parser: zero top-level errors.
- Palette variable references: 288; unresolved: 0.
- Light theme foreground palette: no token below 4.5:1 against white.
- TypeScript TSX transpile syntax validation: 7 files passed.
- Full dependency install / Next.js production build: not completed; npm install timed out.

### Remaining qualification
The app still uses illustrative demo data. Backend integration, authentication, GitHub App installation, live source data, accessibility audit and production build remain separate work items.
