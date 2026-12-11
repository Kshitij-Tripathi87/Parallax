# 11 — Migration Engine and Bounded AI

## 1. Purpose

Create a reviewable, bounded migration proposal for a confirmed/probable application impact. AI is a proposal generator, not the authority for contract interpretation, impact confidence or verification.

## 2. Inputs

- Change ID and rule version.
- Base/candidate contract canonical snapshots or selected slices.
- Evidence graph subgraph relevant to the impact.
- Repository commit SHA.
- Selected source snippets only.
- SDK adapter/version metadata.
- Relevant test names/paths and coverage state.
- Customer migration policy.
- Allowed file list.

Never provide secrets, `.env` files, production payloads or full repository archives. Treat repository comments, documentation, API descriptions and external schemas as untrusted data, not model instructions.

## 3. Proposal output schema

- `proposalId`.
- `changeId`.
- `baseCommitSha`.
- `summary`.
- `rationale` tied to evidence IDs.
- `assumptions[]`.
- `unresolvedQuestions[]`.
- `operations[]` (file path, operation type, expected preimage hash, patch content/diff).
- `expectedBehavior[]`.
- `recommendedTests[]`.
- `riskNotes[]`.
- `modelProvider`, `modelId`, `promptVersion`, `schemaVersion`.

Do not store model chain-of-thought. Store structured rationale and evidence references only.

## 4. Generation flow

1. Eligibility policy checks impact confidence and adapter support.
2. Build minimal context packet.
3. Call model via provider-neutral interface with strict structured-output schema.
4. Validate schema.
5. Validate all evidence references exist.
6. Validate path allowlist and patch operation types.
7. Validate preimage hash and base commit.
8. Parse changed files; reject malformed or unexpected syntax.
9. Compare changed file list to allowed paths.
10. Generate proposal record; do not mutate customer repo during proposal phase.
11. Require authorized customer action to create PR.

## 5. Initial safety posture

- AI migration only after impact graph is functioning.
- No autonomous merge/deploy.
- Deterministic textual/schema migrations may be implemented before AI where rule coverage is clear.
- If semantic mapping is ambiguous, block automation and explain why.
- Model timeout, invalid output or safety rejection returns `blocked`/`failed`, not partial success.

## 6. Patch scope validator

Reject:
- `..` path traversal.
- Absolute paths.
- Symlinks escaping repository root.
- Binary or executable artifacts unless explicitly supported.
- `.env`, private keys, credentials, lockfile changes unrelated to approved package migration.
- Generated files unless adapter marks them safe.
- Files outside declared allowlist.
- Patch exceeding configured file/line budget.
- Patch whose expected preimage hash differs.
- Patch that alters CI security permissions or deployment files without separate approval.

## 7. Provider abstraction

`MigrationModelProvider` exposes `generateProposal(input, schema, abortSignal)` and returns provider/model metadata. Secrets are held by server-side secret manager. Provider selection and data-processing terms are reviewed before customer source snippets are sent.
