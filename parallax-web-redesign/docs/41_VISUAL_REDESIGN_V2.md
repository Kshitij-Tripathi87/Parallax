# 41 — PARALLAX Visual Redesign v2

## Reference interpretation

The user supplied a dark application interface with a persistent vertical feature navigation on the left, concise feature names and a focused main workspace. The Parallax redesign adopts the layout and simplicity rather than copying the chatbot's product-specific content.

## Requested visual decisions

- Dark, solid, neutral surfaces.
- No gradients.
- No glassmorphism.
- No blurred translucent surfaces.
- No neon or glow effects.
- No generic stock illustrations.
- Left navigation must pair every feature name with a small, relevant visual.
- Main content must display Parallax's real product capabilities, not a generic chat home page.

## Feature navigation visuals

`FeatureThumb.tsx` defines semantic line-art thumbnails for Overview, Changes, Integrations, Migrations, Verification, CLI, Analysis Runs, Policies and Settings. They are rendered as inline SVG, ensuring no remote image dependency and crisp scaling at small sizes.

The main Overview hero includes a larger Contract-to-Code Graph illustration. The Change Investigation drawer includes the evidence chain from API contract to SDK method to application symbol to test reference.

## Main visual preview

`design/previews/parallax-overview-dark.png` is a 1600×1000 design preview. It shows the left navigation, workspace selector, top search and account controls, overview hero, graph illustration, metric cards, change attention table, verification activity and CLI quick-start card.

`design/previews/overview.html` is a static style preview. The implementation source of truth is the React/Next.js application under `apps/web`, not the static preview.

## Acceptance checklist

- [x] Feature navigation uses a thumbnail and text for each feature.
- [x] Sidebar separates workspace, developer tools and settings.
- [x] Main workspace has clear heading, purpose and primary action.
- [x] Contract-to-Code Graph is visible in contextual form.
- [x] Changes, integrations, migrations, verification and CLI have dedicated screens.
- [x] Design uses solid surfaces and borders, not gradients or glass.
- [x] Desktop and mobile layout rules are present.
- [x] Demo data is explicitly labelled.
- [ ] Full Next.js production build.
- [ ] Pixel-level review in browser at target desktop and mobile sizes.
- [ ] WCAG contrast and keyboard/screen-reader audit.
- [ ] API integration and real loading/error/permission states.
- [ ] Brand and legal clearance for public Parallax naming.
