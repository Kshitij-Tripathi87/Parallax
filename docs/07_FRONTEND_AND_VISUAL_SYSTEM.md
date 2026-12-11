# 07 — Frontend, UI and Visual System (Redesign v2)

## 1. Intent

PARALLAX should feel like serious developer infrastructure: composed, precise, confident and calm. It should be a real engineering workspace, not a generic chatbot screen or marketing dashboard. The interface exposes how upstream changes travel through contracts, SDKs, application code, tests and verification evidence.

The supplied interface reference establishes a dark, simple application shell with persistent left navigation and a focused main workspace. PARALLAX adopts that layout principle while giving each product capability a distinct, small visual illustration and a clear feature label.

## 2. Visual rules

- Dark-first, solid graphite surfaces.
- Near-black sidebar separated from the workspace by a thin border.
- Primary text is soft white; supporting text is muted gray.
- One restrained periwinkle/lavender accent for primary actions and active navigation.
- Semantic colors only: green passed, amber warning/uncertain, red critical/failed, blue informational, gray unsupported/not run.
- No gradients, glassmorphism, blur layers, neon borders, glowing cards or decorative AI artwork.
- Borders, spacing and typography create hierarchy.
- Data tables are compact but readable; code, hashes and paths use monospace.
- Small navigation illustrations are bespoke inline SVG diagrams related to each capability. They must not be unrelated stock imagery.
- All overview metrics, providers, change events and verification results in the starter UI are demo data and must be replaced by live API data before customer use.

## 3. Design tokens

The current token source is `design/tokens.json` (version 2). The Next.js implementation's CSS tokens live in `apps/web/app/globals.css`.

Primary palette:
- Background: `#17191C`
- Sidebar: `#121417`
- Surface: `#1D2024`
- Raised surface: `#22262B`
- Text: `#F1F3F6`
- Muted text: `#89919D`
- Border: `#30353C`
- Accent: `#9994FF`
- Success: `#72C6A1`
- Warning: `#E1B56F`
- Danger: `#EC8585`
- Info: `#8CB7E8`

Spacing uses a 4px base with explicit 6/8/10/12/14/16/20/24/28/32/40/48/64px steps. Standard radii are 6/8/10/12px; no exaggerated pill-card treatment.

## 4. Application shell

Desktop layout:
- Left sidebar: 258px expanded, 72px collapsed target for a later compact mode.
- Top bar: 62px, organization and page breadcrumb on the left, global search, notifications, help and user controls on the right.
- Main content: flexible, capped at 1580px, with 34px desktop horizontal padding.
- Sidebar and main workspace scroll independently where needed.

Sidebar capabilities use a 36x34px semantic SVG thumbnail, feature name and one-line description. This responds to the supplied reference while making Parallax's feature set discoverable.

Workspace navigation:
1. Overview — workspace health.
2. Changes — upstream change feed.
3. Integrations — providers and contract sources.
4. Migrations — proposals and pull requests.
5. Verification — CI results and evidence.

Developer tools:
1. CLI — local developer workflow.
2. Analysis runs — scan and report history.
3. Policies — guardrails and approvals.

Settings is a distinct bottom navigation entry. The Contract-to-Code Evidence Graph is primarily embedded in change-impact detail, not made into an unrelated standalone graph product.

## 5. Screen design

### Overview
- Page heading and concise explanation.
- Action buttons for documentation and starting an analysis.
- Hero panel with the product promise and a compact Contract-to-Code Graph visual.
- Four metrics: connected repositories, tracked contracts, open impacts and verified migrations.
- Change attention table.
- Verification activity and quick CLI start cards.

### Changes
- Search and severity filter.
- Change table showing provider/operation, structural risk, impact confidence and detection time.
- Selecting a row opens an investigation drawer with contract before/after, evidence chain, limitations and next action.

### Change-impact detail
- Source contract and hashes.
- Exact structural diff and JSON Pointer.
- Evidence path: contract → SDK method → application symbol → tests.
- Provenance and confidence for every edge.
- Unsupported or uncertain relationships remain explicit.
- No generated impact counts without underlying records.

### Integrations
- Provider cards with source format/version, repository mapping, last sync and monitoring status.
- Stale sources and ingestion failures are visually distinct from a healthy unchanged contract.

### Migrations
- Proposed patch, base commit, allowed paths, PR state and CI summary.
- Draft PR creation is a deliberate action; no merge/deploy control in MVP.

### Verification
- Run list and selected-run detail.
- Passed, failed, skipped, not-run and incomplete checks are distinguishable.
- Verification is tied to the exact tested commit SHA. A new commit invalidates the previous result.

### CLI
- Install command, terminal illustration and command reference cards.
- Copy buttons for commands.
- Clearly distinguish local CLI actions from hosted service operations.

### Analysis runs
- Scan/analysis history, repository, operation, result and start time.

### Policies
- Human merge approval, required CI checks, low-risk auto-proposal and uncertain-mapping restrictions.
- Toggles are controlled state in the prototype; production saves must use an authenticated API and audit event.

### Settings
- Workspace, members, GitHub App, API sources, security and notifications.

## 6. Components

- `ParallaxConsole`: app shell, navigation, global search and top-level state.
- `FeatureThumb`: semantic inline SVG thumbnail per capability.
- `Icon`: local inline SVG icon set; no third-party icon font.
- `PageHeading`, `Panel`, `Button`, `Badge`, `StatCard`, `EmptyState`.
- `OverviewScreen`, `ChangesScreen`, `IntegrationsScreen`, `MigrationsScreen`, `VerificationScreen`, `CliScreen`, `RunsScreen`, `PoliciesScreen`, `SettingsScreen`.
- `ChangeDrawerFallback`: demo impact investigation and evidence path.

Create shared components only where semantics repeat. Do not turn the design system into a separate product.

## 7. Interaction and accessibility

- Sidebar navigation changes the active workspace view.
- Global search opens with Ctrl/Cmd+K and supports navigation filtering.
- Change rows open a detail drawer.
- Policy controls change local demo state.
- CLI copy buttons use the Clipboard API and provide feedback.
- Run-analysis action in the visual starter explicitly says it is a demo action until connected to the backend.
- Focus rings remain visible.
- Semantic status always includes readable text; color is never the only signal.
- Graphs and diagrams need equivalent textual evidence lists.
- Mobile layout collapses the sidebar behind a menu and moves multi-column panels into a single column.

## 8. Implementation boundary

`apps/web` is a functional front-end prototype using illustrative data and local component state. It does not yet authenticate users, call the Parallax API, create GitHub PRs, persist policy changes or execute analysis. Those behaviours must be connected to the backend contracts before this interface is presented as a working customer application.

No production build or accessibility audit is claimed until dependencies are installed, a Next.js build passes, and keyboard/screen-reader testing is completed.
