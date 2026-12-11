# PARALLAX implementation workspace v1.2

This workspace contains the Parallax product and engineering blueprint plus the Next.js console UI. The console now supports switchable light and dark themes.

## Web console

```bash
cd apps/web
npm install
npm run dev
```

Use the Light mode / Dark mode control in the top bar. The preference persists in local storage. See `docs/42_LIGHT_AND_DARK_THEME_IMPLEMENTATION.md` and `docs/43_UI_DUAL_THEME_RELEASE_NOTES.md`.

## Qualification

The console screens still use illustrative demo data. The full Next.js production build, live backend integration, authentication, GitHub App connection and production security qualification remain outstanding.
