# 03 — User Journeys, State Machines and UX Contracts

## 1. Onboarding journey

1. Visitor creates a Parallax account using the configured identity provider.
2. User creates or joins an organization.
3. User installs the Parallax GitHub App on selected repositories.
4. App installation callback is validated and stored.
5. User selects a repository and default branch.
6. Repository metadata is synced; repository content is not cloned by the cloud API.
7. User adds a contract source by file upload or approved GitHub path.
8. User selects the supported provider/SDK adapter.
9. Parallax validates contract and adapter compatibility.
10. Customer runs the Parallax CLI in their GitHub Actions runner to produce the first analysis report.
11. Report is uploaded only after explicit cloud mode is configured; secret scanning and payload minimization run before upload.
12. Dashboard displays the report with limitations and source provenance.

## 2. Upstream change journey

1. Contract source sync is requested by schedule or explicit user action.
2. Source connector validates host/path and fetches bounded content.
3. Content is parsed and validated.
4. Raw and canonical hashes are stored.
5. New version is compared with prior version.
6. Structural changes are stored with rule version and JSON Pointer.
7. Analysis job is requested for selected repository commit.
8. Customer runner executes local analyzer and returns a report.
9. Report ingestion validates schema, tenant, repo and exact commit.
10. Impact records display source references, confidence, coverage and limitations.

Source failure states: `failed`, `stale`, `unsupported`; never show `unchanged` unless a valid fetch and comparison succeeded.

## 3. Migration journey

1. User opens an impact finding.
2. User reviews contract delta and graph provenance.
3. User chooses `Prepare migration`.
4. Policy service checks adapter support, confidence threshold, allowed files and repository state.
5. AI provider receives bounded context and strict patch-task schema; no secrets.
6. Output is parsed and validated.
7. Patch is checked against base SHA and file allowlist.
8. Customer runner applies patch in its own working tree or a scoped GitHub operation is used under explicit permission.
9. Draft PR is created.
10. CI runs in customer's workflow.
11. Check results are ingested and tied to PR head SHA.
12. Engineer reviews and merges through normal GitHub process.

## 4. State machines

### Contract source
`configured → syncing → current | stale | failed | unsupported`

### Contract version
`received → parsing → valid | invalid | unsupported`

### Analysis run
`queued → running → succeeded | failed | cancelled | timed_out`

### Impact
`pending → confirmed | probable | uncertain | unsupported | no_evidence`

### Migration proposal
`requested → generating → proposed | blocked | failed → approved_for_pr | rejected | expired`

### Pull request
`not_created → creating → open_draft → ready_for_review → merged | closed | creation_failed`

### Verification
`not_requested → queued → running → passed | failed | incomplete | cancelled | timed_out | stale_commit`

## 5. UI semantics

- `Detected` means source contract change verified.
- `Confirmed impact` means configured deterministic evidence supports a mapping; it does not mean runtime failure is proven.
- `Probable` means relevant but incomplete evidence.
- `Uncertain` means lexical/dynamic/indirect evidence only.
- `Unsupported` means no analyzer rule covers the construct.
- `Migration proposed` does not mean patch applied.
- `PR created` does not mean accepted.
- `CI passed` means configured checks passed for a specific commit; it does not guarantee all business behavior.
- `Accepted` means customer merged or explicitly accepted.

## 6. Critical empty/partial/error states

- No contracts connected: explain contract source setup.
- Contract stale: show last valid fetch and failed attempt.
- No adapter: do not show zero risk; show unsupported coverage.
- No impacted code: state no matching evidence found, not proof of no impact.
- No relevant tests: state test evidence absent.
- CI not configured: verification is not run/incomplete.
- GitHub permission revoked: block PR actions and show reauthorization steps.
- AI unavailable: preserve analysis; migration proposal can be retried or manually reviewed.
