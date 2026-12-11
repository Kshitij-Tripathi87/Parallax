# 36 — Core Implementation Algorithms and Invariants

This document defines the expected algorithms behind the public symbols in `docs/21_SYMBOL_LEVEL_CONTRACTS.md`. It is deliberately implementation-oriented: developers should be able to implement from these inputs/outputs, invariants and failure cases without inventing product semantics.

## 1. Contract intake, parse and canonicalize

### Input

`ParseContractInput { bytes, fileName, maxBytes, maxDepth }`.

### Algorithm

1. Reject input when byte length exceeds `maxBytes` before decoding.
2. Decode UTF-8 strictly; reject invalid byte sequences.
3. Determine JSON or YAML from content/parser success, not filename extension alone. If ambiguous, attempt only the configured parsers and reject conflicting interpretations.
4. Parse using a safe YAML mode: no custom tags, constructors, object instantiation or executable features.
5. Traverse the parsed document with a node/depth budget; reject depth/node count overflow.
6. Reject duplicate mapping keys. Silent last-key-wins behavior is prohibited.
7. Detect OpenAPI dialect from the `openapi` field; identify Swagger 2.0 only to return an explicit unsupported-dialect diagnostic in the first alpha.
8. Calculate `rawSha256` over exact input bytes.
9. Return parsed document and parser diagnostics. Do not resolve any network reference or access the filesystem outside the supplied contract input.

### Local reference resolution

1. Accept only in-document JSON Pointer references beginning with `#`.
2. Decode pointer escapes according to JSON Pointer rules.
3. Reject URI schemes, absolute paths, `..` segments and all external references.
4. Maintain a resolution stack and visited set; detect cycles and enforce maximum ref depth.
5. Resolve against the parsed object, not through filesystem or HTTP.
6. Preserve original pointers in diagnostics and evidence.

### Canonicalization

1. Clone the parsed structure; never mutate the caller's object.
2. Remove only fields proven semantically non-operative for contract identity (for example, explicitly documented presentation-only metadata). The allowlist must be versioned.
3. Sort object keys recursively using a stable Unicode/code-point ordering.
4. Preserve array order unless the OpenAPI semantic rule explicitly defines an array as set-like and the canonicalizer has a test for that field.
5. Preserve all unknown extension fields; unknown does not mean irrelevant.
6. Serialize using a deterministic JSON serializer and calculate `canonicalSha256`.
7. Record `canonicalizerVersion`; changing canonical rules creates a new identity version and must not silently rewrite old reports.

### Invariants

- Same bytes => same raw hash.
- Semantically irrelevant object-key order changes => same canonical hash.
- Semantically significant changes => different canonical hash.
- A parse or source-fetch failure never creates a “no changes” event.

## 2. Structural contract diff

### Input

Two validated `CanonicalContract` instances with the same provider/source identity and compatible dialect support.

### Algorithm

1. Validate that base and candidate versions are from the same configured contract source; otherwise reject the comparison.
2. Extract normalized operation identities using `(path, method, operationId?)`; never use `operationId` alone as a unique key.
3. Extract schema/property identities with JSON Pointers and their parent operation/request/response context.
4. Run deterministic rules in stable `ruleId` order.
5. Each rule returns zero or more `ContractChange` records with rule ID/version, pointer, old/new values and structural severity.
6. Apply direction-aware compatibility rules: request and response changes are not interchangeable.
7. Emit `unsupported` diagnostics where schema constructs cannot be safely compared; do not coerce unsupported constructs into “compatible”.
8. Construct stable `changeId` from source identity, base/candidate canonical hashes, rule ID/version, operation identity and pointer. Use a versioned stable serialization before hashing.
9. Deduplicate by stable change identity and sort by operation, pointer, rule ID and stable ID.

### Required rule semantics

- Removed operation: structural high/critical according to configured policy, but application impact remains unassessed until code mapping.
- Added operation: informational unless a separate breaking context applies.
- Removed response property: potentially breaking; impact only when a typed customer reference is established.
- Added required request property: potentially breaking for existing callers.
- Added optional response property: normally non-breaking.
- Enum changes: direction-aware; an added response enum value can break exhaustive consumers even though the schema is additive.
- Security scheme changes: high/critical structural risk, never auto-repaired by simple field substitution.

### Invariants

- Structural severity is computed without repository source.
- Application impact is not inferred by the diff engine.
- Rule ID/version is included in every emitted change.

## 3. SDK adapter selection and mapping

1. Read dependency manifests and lockfiles without executing package managers or lifecycle scripts.
2. Resolve installed package name and version from lockfile metadata where supported; do not guess from package.json range alone.
3. Select an adapter only if exactly one adapter manifest matches package name and version range.
4. If zero adapters match, return `ADAPTER_UNSUPPORTED`; if multiple match, return `ADAPTER_AMBIGUOUS` and require explicit configuration.
5. Adapter maps a contract operation to a specific SDK method signature and, where supported, maps SDK response type to contract schema.
6. Every positive match includes adapter ID/version, package version, declaration source location and a reason code.
7. If an SDK version falls outside a tested range, downgrade to unsupported/probable or refuse analysis according to adapter policy.

No heuristic function-name similarity may produce `confirmed` evidence.

## 4. TypeScript project loading and source indexing

### Safe project load

1. Resolve repository root using `realpath`.
2. Enumerate files with an allowlisted source extension and configured include/exclude rules.
3. Skip `.git`, `node_modules`, build outputs, generated files and symlinks that resolve outside repository root.
4. Enforce maximum file count, file size, total bytes and scan time.
5. Read `tsconfig` as data; resolve `extends` and project references only within configured repository/workspace boundaries, with depth limits.
6. Never execute package scripts, test commands, build commands, compiler plugins or repository code.
7. Load TypeScript through `CompilerHostAdapter`; compiler-specific APIs do not leak out of `packages/typescript-analyzer/src/compiler/bridge.ts`.

### Indexing pass

1. Build a normalized project graph of source files and module imports.
2. Resolve configured SDK package imports and aliases.
3. Visit call expressions and ask adapter whether the symbol resolves to a supported operation.
4. For each operation call, use type/symbol queries to identify the return/response type.
5. Follow variable declarations and typed assignments within supported data-flow boundaries.
6. Identify property access expressions whose receiver type is derived from the mapped SDK response type.
7. Emit source locations with repository-relative path, line/column and scanned commit SHA.
8. Discover test files and explicit references to mapped symbols/types using supported test framework patterns.
9. Stop or downgrade when values cross unsupported dynamic boundaries, `any`, broad casts, reflection, wrapper layers or generated types without adapter evidence.

### Confidence policy

- `confirmed`: exact supported adapter mapping + resolved SDK symbol/type + property access + contract pointer + source location; no unresolved jump in the evidence chain.
- `probable`: mapping is strongly supported but at least one link is indirect (for example, wrapper or inferred type).
- `uncertain`: possible relation based on partial/ambiguous evidence.
- `unsupported`: analysis cannot establish a useful mapping or a construct is outside support.

Confidence is not a probability percentage. It is a deterministic evidence category. LLM output is prohibited from increasing it.

## 5. Evidence graph construction

### Node types

`contract_source`, `contract_version`, `operation`, `schema`, `sdk_package`, `sdk_method`, `sdk_type`, `repository`, `source_file`, `source_symbol`, `property_access`, `test`, `change`, `impact`, `migration`, `pull_request`, `verification_run`, `verification_check`.

### Edge types

`HAS_VERSION`, `DECLARES_OPERATION`, `USES_SDK`, `MAPS_TO_METHOD`, `RETURNS_TYPE`, `REFERENCES_SCHEMA`, `READS_PROPERTY`, `DEFINED_IN`, `COVERED_BY_TEST`, `AFFECTED_BY_CHANGE`, `ASSESSED_AS`, `PROPOSED_BY`, `SUBMITTED_AS`, `VERIFIED_BY`.

### Builder algorithm

1. Create node stable keys from canonical source identities; never use transient array index or scan order.
2. Create an edge only when the required evidence and provenance object exist.
3. Include source location, contract pointer, adapter/rule ID/version, commit SHA and canonical contract hash as applicable.
4. Reject edges with missing endpoints, missing provenance or unsupported confidence.
5. Validate acyclic expectations only for edge classes where cycle-free semantics are required; do not impose a global DAG constraint if legitimate graph paths may be cyclic.
6. Sort nodes and edges deterministically before serialization.
7. Emit unresolved paths as explicit unresolved records; do not invent missing nodes to make a complete-looking graph.

## 6. Impact assessment and test coverage

1. For each structural `ContractChange`, locate contract/operation/schema graph nodes by exact pointer and source version.
2. Traverse only allowed relationship types and enforce a configured maximum depth/node count.
3. Collect source references and provenance paths.
4. Group multiple references to the same change and repository symbol without losing distinct evidence IDs.
5. Determine application impact from the strongest complete path, while preserving weaker/unresolved paths separately.
6. Search test graph nodes linked to affected symbols; report `covered`, `partially_covered`, `not_found` or `not_analyzed`.
7. Do not interpret “test not found” as proof of missing runtime coverage; label it as scanner-observed evidence only.
8. Keep three dimensions independent: structural severity, application impact and test coverage.
9. Produce explicit limitations for unsupported wrappers, dynamic calls, untyped code and incomplete project analysis.

## 7. Migration proposal generation

### Eligibility checks

Before any model call:

1. Require a supported change kind and at least one eligible impact record.
2. Require customer policy to allow proposal generation.
3. Reject unsupported/uncertain-only impact unless the user explicitly requests an advisory-only proposal.
4. Verify the analysis report commit equals the proposal base commit.
5. Collect only relevant source excerpts, declarations, tests and adapter migration guidance.
6. Exclude secrets, `.env` files, credentials, generated/vendor files and unrelated repository content.
7. Apply byte/file/token/time/cost budgets.

### Structured proposal

The model may return only a schema-constrained proposal: summary, rationale evidence IDs, assumptions, unresolved questions, proposed file operations, patch content and risk notes. The model cannot provide a success status, change confidence, select its own verification policy or merge/deploy.

### Patch validation algorithm

1. Verify proposal schema and referenced evidence IDs exist.
2. Verify proposal base SHA matches current target base.
3. Normalize every path; reject absolute path, `..`, drive prefix, UNC path, null bytes and symlink escape.
4. Enforce allowlisted path prefixes and file extensions.
5. Verify preimage hashes match repository contents.
6. Reject files above byte limits, binary files, generated/vendor files and secret-bearing files.
7. Apply patch in a temporary workspace only if all prior checks pass.
8. Parse changed source with syntax parser; do not execute it.
9. Store patch hash and validation diagnostics.
10. Any validation failure blocks PR creation; no “warning-only” bypass for security checks.

## 8. Draft PR creation

1. Verify customer approval is bound to the exact proposal ID, repository ID, base SHA and allowed path list.
2. Re-read current default/base branch head; if it differs from proposal base SHA, mark proposal stale and require regeneration/review.
3. Acquire a scoped short-lived GitHub App installation token for the selected repository and permissions.
4. Check idempotency key before creating branch/commit.
5. Create branch `parallax/migration/<stable-id>` and commit only validated files.
6. Create draft PR with original contract change, affected references, patch summary and verification limitations.
7. Persist GitHub URL, PR number, base SHA, head SHA and event correlation.
8. Do not merge or deploy.

## 9. Verification evaluation

1. Normalize GitHub check suite/run events to a stable internal `NormalizedCheck` shape.
2. Associate every check with exact repository ID, PR ID and tested commit SHA.
3. Retrieve authoritative current PR head from GitHub when webhook ordering or completeness is uncertain.
4. Compare tested SHA against current PR head SHA.
5. If different, status is `stale_commit`; never retain `passed` as current.
6. Evaluate configured required checks: all must complete successfully, except explicitly policy-accepted neutral results.
7. Missing, skipped (unless explicitly allowed), cancelled, timed out or action-required required checks yield incomplete/failed according to policy.
8. Preserve raw conclusion as bounded normalized metadata and link the check URL.
9. Record evaluator version and policy version.

## 10. CI report ingestion and OIDC

1. Receive bearer GitHub Actions OIDC JWT only over TLS.
2. Validate signature against current issuer JWKS; cache keys with safe refresh/key rotation.
3. Validate issuer, audience, expiry, not-before, subject, repository ID, workflow ref, allowed ref and commit SHA.
4. Match claims to an active pre-registered trusted workflow record.
5. Validate report schema; compare signed repository/commit claims against report repository/commit.
6. Enforce body/decompression limits and report idempotency.
7. Store safe claim subset and token key ID, never raw JWT.
8. Accept report only after durable write/outbox event; duplicate same digest returns prior receipt; conflicting duplicate is rejected.

## 11. Background jobs and outbox

1. Commit state changes and outbox event in one PostgreSQL transaction.
2. Outbox event includes tenant ID, event type/schema version, idempotency key and correlation ID; no secrets/source code.
3. Dispatcher claims rows with `FOR UPDATE SKIP LOCKED` and bounded batch size.
4. Publish pg-boss job with stable ID/idempotency key.
5. Worker re-reads authoritative entity state and validates tenant scope before acting.
6. Handler is idempotent; it records attempt and terminal state.
7. Retry only transient codes with exponential backoff/jitter and maximum attempts.
8. Permanent failures are dead-lettered and shown as explicit failed state.

## 12. Cross-cutting algorithmic constraints

- All sorting, IDs and report serialization are deterministic given the same versioned inputs.
- All external IO has timeouts, retry ceilings and payload limits.
- All file paths remain repository-root confined.
- All tenant-owned DB queries derive organization from verified server context.
- All asynchronous work carries tenant, request/correlation and idempotency identity.
- No model output is authoritative evidence.
- No CI status is authoritative for a different SHA.
- No source-fetch failure is represented as “unchanged”.
