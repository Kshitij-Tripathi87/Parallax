# 02 — MVP Scope and Acceptance Criteria

## 1. Scope tiers

### P0: technical alpha (first 10–14 days)
- Local CLI init/doctor.
- OpenAPI input validation for explicitly supported dialects.
- Safe local `$ref` resolution; remote refs blocked by default.
- Contract canonicalization and stable hashing.
- Deterministic structural diff.
- One provider/SDK adapter chosen from customer discovery.
- TypeScript AST/type evidence through isolated compiler adapter.
- Evidence graph JSON report.
- Impact report with confidence and limitations.
- Fixture corpus with positive and negative samples.

### P0: customer MVP (following 6–8 weeks, conditional on alpha)
- Web authentication and organizations.
- GitHub App installation and repository inventory.
- Contract source registry.
- Scheduled or webhook-triggered contract refresh for supported sources.
- Hosted analysis orchestration (analysis code still runs in customer-controlled runner where source access is needed).
- Changes and impact UI.
- Migration proposal generation.
- Patch path/scope validation.
- Draft PR creation with explicit customer authorization.
- GitHub Actions verification collection.
- Audit history and customer data deletion workflow.

### P1
- Multiple SDK adapters selected by demand.
- Slack notifications.
- Advanced organization roles/SSO.
- Cross-repository change campaign.
- Rich test-to-symbol coverage analysis.
- Provider changelog adapters.

### P2
- Python/Java/Go/.NET analyzers.
- GraphQL, gRPC, AsyncAPI/webhooks and database contracts.
- MCP tool-contract reliability.
- Private cloud/VPC/air-gapped deployment.
- Autonomous low-risk remediation policy (only after safety evidence).

## 2. Acceptance criteria by epic

### PAR-CLI-001 — Init
- Creates a versioned config file only if absent.
- `--force` is required to replace an existing file.
- Adds `.parallax/` output path to `.gitignore` idempotently.
- Does not make network requests.
- Test: empty repo, existing config, force overwrite, existing gitignore, no git repo.

### PAR-CON-001 — Contract validation
- Accepts only documented input formats and OpenAPI dialects.
- Reports parser version and dialect.
- Rejects malformed/unsupported documents with stable machine-readable errors.
- Resolves local references within file size/depth limits.
- Blocks external references unless a separately designed allowlisted ingestion flow is used.
- Test: JSON/YAML, invalid syntax, local ref loop, missing pointer, external ref, size limit, OAS 3.0/3.1 fixtures and 3.2 spike fixtures.

### PAR-DIFF-001 — Contract diff
- Same canonical input yields same change IDs.
- Every change stores base/candidate hash, path/method/operationId, JSON Pointer, rule ID and rule version.
- Structural severity is separate from application impact.
- Rules cover operation removed/added, request/response properties, requiredness, types, enum values and authentication/security metadata only where tested.
- Test every rule, directionality, nested refs, arrays, nullable/optional behavior and false-positive examples.

### PAR-SDK-001 — SDK adapter
- Adapter declares package identity and version range.
- Adapter maps contract operation identity to SDK method using checked evidence.
- Adapter maps SDK return type to response schema where possible.
- Every mapping includes adapter version and evidence source.
- Unsupported constructs stay unsupported/uncertain.
- Test aliases, import renames, wrappers, async calls, destructuring, generics, package-version differences and negative controls.

### PAR-GRAPH-001 — Evidence graph
- Node/edge IDs are deterministic for the same repository commit, contract hash and analyzer version.
- Every edge has provenance and a reason code.
- Graph supports contract → operation → SDK method → app symbol/property → test reference.
- Orphan and uncertain nodes remain visible.
- Test duplicate node merging, cross-file references, edge provenance and no-evidence cases.

### PAR-IMPACT-001 — Impact report
- Reports structural risk, app impact, confidence, test coverage and unresolved evidence separately.
- No language-model output may promote confidence.
- Findings include exact source locations and contract pointers.
- Test manually adjudicated corpus; proposed internal threshold: ≥90% precision for `confirmed` findings across at least 50 adjudicated findings before marketing the feature as dependable. If the corpus is smaller, report sample size and do not make broad claims.

### PAR-MIG-001 — Migration proposal
- Proposal is opt-in and references one impact report and base commit.
- Proposed file list is explicit.
- Model output validates against a strict schema.
- Patch validator rejects path traversal, binary changes, secrets, generated files and out-of-scope paths.
- Proposal cannot merge or deploy.
- Test prompt injection in repository comments/specs, empty patch, unrelated file, malformed output, timeout and invalid base SHA.

### PAR-GH-001 — Pull request
- GitHub App access is repository-scoped and least-privilege.
- PR is draft by default.
- Stable idempotency key prevents duplicates.
- Branch name includes stable migration identifier.
- PR body states source contract transition, impact references, limitations and checks.
- Test revoked installation, insufficient permission, concurrent request and base-branch update race.

### PAR-VER-001 — Verification
- Every run records repository, PR, tested commit SHA, workflow/check IDs, start/end timestamps and conclusion.
- Missing checks yield `incomplete`, never `passed`.
- A later head SHA invalidates prior verification for the new commit.
- Test pending, success, failure, cancelled, skipped, stale SHA and out-of-order webhook delivery.

### PAR-WEB-001 — Web UI
- Onboarding, Overview, Changes, Impact Detail and Migration/Verification are functional.
- Every route has loading, empty, error, permission-denied and partial states.
- Evidence graph edges expose provenance.
- No fake metrics or fabricated customer data.
- Keyboard navigation and accessible status text are tested.

## 3. MVP exit checklist

- [ ] One real provider/SDK adapter selected via discovery.
- [ ] Authorized real repositories analyzed.
- [ ] Adjudicated expected outputs available.
- [ ] Confirmed-impact precision target measured and disclosed.
- [ ] Source does not leave customer environment unless explicitly opted in.
- [ ] GitHub App reviewed and permissions documented.
- [ ] Draft PR works against real repository.
- [ ] CI result ties to exact commit SHA.
- [ ] No auto-merge/deploy pathway exists.
- [ ] Tenant isolation, data deletion and backup restore tests pass before production SaaS designation.
- [ ] At least one paid pilot or an explicit decision to pivot/revise ICP.
