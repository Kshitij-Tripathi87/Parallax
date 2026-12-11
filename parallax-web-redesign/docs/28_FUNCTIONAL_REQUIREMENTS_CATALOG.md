# 28 — Functional Requirements Catalogue

IDs are referenced by implementation issues and tests. All requirements are scoped to the supported provider/SDK matrix; universal coverage is not implied.

## Contract intake and lifecycle

- **FR-001:** Accept supported OpenAPI JSON/YAML from local path.
- **FR-002:** Validate declared OpenAPI dialect and supported feature matrix.
- **FR-003:** Preserve raw contract hash and canonical semantic hash separately.
- **FR-004:** Resolve local references safely with recursion and size limits.
- **FR-005:** Reject remote references by default.
- **FR-006:** Record source revision, timestamp, parser version and validation status.
- **FR-007:** Distinguish valid sync with no changes from fetch/parse failure.
- **FR-008:** Suppress duplicate semantic contract versions without losing source revision history.

## Structural change analysis

- **FR-009:** Detect supported removed/added operations.
- **FR-010:** Detect supported request/response property changes.
- **FR-011:** Detect requiredness/type/enum changes where semantics are supported.
- **FR-012:** Detect supported security scheme changes.
- **FR-013:** Assign rule ID/version and stable change identity.
- **FR-014:** Keep structural severity independent from application impact.
- **FR-015:** Report unsupported schema constructs.

## SDK and source analysis

- **FR-016:** Detect configured SDK package and resolved version.
- **FR-017:** Map API operation to SDK method using adapter evidence.
- **FR-018:** Map response type to contract schema where supported.
- **FR-019:** Identify typed property reads from mapped response values.
- **FR-020:** Identify source symbol, file and line/column.
- **FR-021:** Respect tsconfig, project references and path aliases where supported.
- **FR-022:** Exclude generated/build/dependency directories by default.
- **FR-023:** Never execute repository code or package scripts.
- **FR-024:** Mark dynamic/untyped/wrapper patterns uncertain or unsupported.

## Evidence graph and impact

- **FR-025:** Create contract, operation, schema, SDK, source, test, change, migration and verification nodes as applicable.
- **FR-026:** Create only explainable edges with provenance.
- **FR-027:** Record commit SHA, contract hash, analyzer/adapter/rule versions.
- **FR-028:** Classify confidence using deterministic policy.
- **FR-029:** Never allow AI output to increase confidence.
- **FR-030:** Distinguish test coverage from code impact.
- **FR-031:** Preserve unresolved and unsupported paths.
- **FR-032:** Produce a versioned report with limitations.

## CLI and CI

- **FR-033:** CLI init creates versioned config idempotently.
- **FR-034:** CLI doctor validates runtime/config/filesystem/adapter readiness.
- **FR-035:** CLI check applies deterministic policy exit codes.
- **FR-036:** JSON/Markdown/SARIF outputs are deterministic and schema-validated.
- **FR-037:** No telemetry/source upload by default.
- **FR-038:** Reports redact absolute local paths by default.

## Hosted control plane

- **FR-039:** Authenticate user and derive organization membership.
- **FR-040:** Maintain organizations, roles, repositories and GitHub installations.
- **FR-041:** Maintain integration and contract-source registry.
- **FR-042:** Trigger contract source sync and store outcomes.
- **FR-043:** Ingest signed/authorized runner reports with tenant/repo/commit validation.
- **FR-044:** Display change queue, evidence graph and impact limitations.
- **FR-045:** Create migration proposal only when policy allows.
- **FR-046:** Create draft PR only after explicit customer authorization.
- **FR-047:** Ingest GitHub check events and reconcile out-of-order state.
- **FR-048:** Bind verification to exact tested commit SHA.
- **FR-049:** Record audit events for security-sensitive operations.
- **FR-050:** Support tenant data deletion and artifact lifecycle enforcement.
