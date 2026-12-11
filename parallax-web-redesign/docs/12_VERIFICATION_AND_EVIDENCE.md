# 12 — Verification, Evidence and Provenance

## 1. What verification means

A check result is evidence only for the exact commit and check that ran. It is not a universal guarantee that the application is correct or safe.

## 2. Evidence record

Required fields:
- `verificationRunId`.
- `organizationId`.
- `repositoryId` and GitHub repository ID.
- `pullRequestNumber` and URL.
- `testedCommitSha`.
- `baseCommitSha`.
- `workflowRunId`.
- `checkRunIds[]` / status context IDs.
- Check name, app/source, conclusion, started/completed timestamps, URL.
- Required check policy version.
- Ingestion timestamp and source event ID.

## 3. Status definitions

- `not_run`: no verification requested.
- `queued`: customer CI expected but not started.
- `running`: required checks running.
- `passed`: every configured required check succeeded for the current PR head SHA.
- `failed`: one or more required checks failed.
- `incomplete`: one or more required checks skipped, cancelled, missing or timed out.
- `stale_commit`: PR head SHA changed after tested SHA.

## 4. State rules

A new PR head SHA resets current verification to `queued` or `not_run`. A check for an earlier SHA remains historical but cannot qualify the new head. Out-of-order webhook events trigger a reconciliation query against GitHub.

## 5. Evidence bundle

For every migration:
- Original and candidate contract hashes.
- Contract change IDs and rule versions.
- Analyzer/adapter versions.
- Repository commit SHA analyzed.
- Evidence graph fragment.
- Impact records and confidence.
- Migration proposal and patch hash.
- Changed paths.
- PR number/head SHA.
- Verification run/check IDs and conclusions.
- Human review/merge state.

Evidence bundle includes provenance, not hidden model reasoning. Use a deterministic JSON schema and optionally a signed manifest in a later security milestone.

## 6. UI language

Say `Configured checks passed for commit abc123`, not `Code is verified safe`. Say `No supported reference found`, not `No impact`. Say `Verification incomplete` when a required check did not run.

## 7. Evidence integrity

- Hash contract snapshots and patch artifacts.
- Store object metadata with content hashes.
- Append state transitions/audit events; do not claim tamper-proof immutability unless WORM/retention/signature controls are implemented and tested.
- Validate report schema and repository/commit context before ingestion.
- Bind every report to analyzer and adapter versions.
