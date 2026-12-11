# 21 — Existing Frontend Component to Backend Data Binding Matrix

This document binds the supplied dual-theme Next.js console components to the backend contract. The frontend currently uses demonstration data; these mappings are the integration plan for replacing fixtures with live resources.

## 1. Application shell

| Existing file/component | Live data / actions | Required behavior |
|---|---|---|
| `components/ParallaxConsole.tsx` | `/me`, `/organizations`, `/search`, `/notifications`, `/events/stream` | Resolve active org, search, notification count and event invalidation. Theme remains local-first and must not block rendering. |
| `components/FeatureThumb.tsx` | None | Pure presentational feature illustration; no API. |
| `components/Icon.tsx` | None | Pure presentational icon map. |
| `components/ui.tsx` | None | Shared presentational primitives. |

## 2. Screen mapping

| Existing component | Backend resources | UI interactions |
|---|---|---|
| `OverviewScreen` | `GET /organizations/{orgId}/overview`; latest changes/migrations/verification embedded in read model | Navigate to change, run scan (create run), open migration, open verification |
| `ChangesScreen` | `GET /changes`; detail, graph, coverage and latest explanation endpoints | Filter, select change, acknowledge/suppress, explain change, request migration |
| `IntegrationsScreen` | `/integrations`, source detail, source versions, source sync, repository list | Create/update integration, attach source, trigger sync, see source-health state |
| `MigrationsScreen` | `/migration-proposals`, proposal detail, approve-pr, reject, regenerate | Compare plan/patch, review diff, approve draft PR, reject with reason |
| `VerificationScreen` | `/verification-runs`, verification detail, proposal verification | Show exact tested SHA, check statuses, stale/incomplete/failed states and evidence |
| `CliScreen` | `/cli/bootstrap`, `/trusted-workflows` | Copy install and CI examples, register trusted workflow, show CLI version/support matrix |
| `RunsScreen` | `/analysis-runs`, run detail, report | Show state, stage, progress, errors, findings and report digest |
| `PoliciesScreen` | `/policies`, policy revision updates | Edit versioned controls; require owner/admin and show optimistic-concurrency conflict |
| `SettingsScreen` | workspace, members, GitHub installation, repositories, notifications, security preferences | Every sensitive change is a separate authorized mutation with confirmation and audit record |

## 3. Query keys

Use tenant-aware query keys, for example:

```ts
['org', orgId, 'overview', window]
['org', orgId, 'changes', filters]
['org', orgId, 'change', changeId]
['org', orgId, 'change-graph', changeId, depth]
['org', orgId, 'integrations', filters]
['org', orgId, 'migrations', filters]
['org', orgId, 'verification', filters]
['org', orgId, 'runs', filters]
['org', orgId, 'policies']
```

Never omit `orgId` from a tenant-owned query key. On organization switch, cancel old requests and clear tenant-scoped cache entries before rendering the next org.

## 4. Mutations and event invalidation

A mutation returns an operation/resource ID and idempotency receipt. The frontend invalidates relevant query keys and shows pending state. SSE events contain resource ID/type/revision only; the UI re-fetches the resource through normal authorization. The event stream is not a data API and is not authoritative state.

## 5. AI interaction placement

| Contextual action | Backend task | UI presentation |
|---|---|---|
| Explain change | `change_explanation` | Summary, facts, uncertainties, evidence chips |
| Explain affected code | `evidence_qa` | Claim-by-claim answer tied to graph evidence |
| Plan migration | `migration_plan` | Ordered steps, files, tests, risks, unknowns |
| Generate candidate patch | `patch_proposal` | Unified diff preview, allowed paths, base SHA, approval action |
| Explain CI failure | `verification_summary` | Observed failure vs likely cause vs recommended investigation |

There is no chat surface that is allowed to mutate system state. Any future “Ask Parallax” experience must use read-only graph tools and the same policy/data gates.

## 6. Frontend integration migration

1. Keep `demo-data.ts` only as a storybook/local-preview fixture.
2. Introduce `lib/api/client.ts` with typed session handling and correlation IDs.
3. Add query keys, per-screen hooks and mutation hooks.
4. Add explicit loading/empty/permission/error/stale states.
5. Replace fixtures one screen at a time, starting Overview and Changes.
6. Connect SSE only after authenticated read/query behavior is correct.
7. Remove demo-only action toasts from production builds; disable the demo provider in production.
