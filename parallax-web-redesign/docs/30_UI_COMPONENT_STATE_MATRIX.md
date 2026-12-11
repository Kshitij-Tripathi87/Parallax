# 30 — UI Component and Screen State Matrix

| Screen/component | Loading | Empty | Error | Partial/stale | Permission denied | Key action |
|---|---|---|---|---|---|---|
| Overview | metric skeletons + queue rows | onboarding checklist | retry with correlation ID | stale-source banner, stale metrics labelled | workspace access request | open change |
| Changes inbox | table skeleton | add first contract source | retry/filter reset | show per-source sync failures | hide actions, retain readable state if allowed | open detail |
| Change detail | diff/graph skeleton | no mapped impact with explicit `no evidence` | contract/source diagnostic | unresolved graph nodes, unsupported feature notice | no repository source locations | inspect provenance / request migration |
| Integrations | list skeleton | add integration prompt | provider error | stale/current/unsupported badges | admin-only configuration hidden | add/edit source |
| Migration detail | proposal status skeleton | no proposal yet | proposal error/blocked reason | partial patch/check list | approval disabled | request proposal / approve PR creation |
| Verification | timeline skeleton | no runs yet | check retrieval failed | incomplete/stale SHA | read-only visibility per role | open GitHub check |
| Evidence graph | graph skeleton | graph unavailable with reason | render error + accessible list fallback | unresolved nodes remain visible | source refs redacted | select node/edge |
| Contract diff viewer | line skeleton | no structural change | parser/compare error | unsupported section shown | contract content restricted | select JSON Pointer |
| PR creation dialog | disabled while loading | no eligible impact | permission/conflict message | policy warning | hidden/disabled | confirm exact repo/branch/files |

## Global UI rules

- Never show a fake metric or fabricated graph edge.
- Use semantic status text, not color alone.
- Every visible value has a data source/API field.
- Preserve filters in query parameters.
- Do not expose absolute filesystem paths or secret-bearing URLs.
- All buttons correspond to real backend actions; no inert call-to-action.
- Destructive/permission-expanding actions display scope and consequence.
- Graph has a keyboard-accessible ordered edge list alternative.
- Time displays use user locale, while audit records preserve UTC timestamp.
