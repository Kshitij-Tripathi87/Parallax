# 05 — Domain Model and Contract-to-Code Evidence Graph

## 1. Graph purpose

The graph is a provenance-backed representation of how an external API contract element maps through an SDK into application code and test evidence. A graph edge is a claim with evidence, not a free-form AI association.

## 2. Node types

- `provider`: external API publisher.
- `contract`: logical API contract identity.
- `contract_version`: immutable version snapshot/hash.
- `operation`: HTTP method/path/operationId identity.
- `schema_element`: JSON Pointer/schema property/enum/type.
- `sdk_package`: package name and resolved version.
- `sdk_operation`: adapter-mapped method/function.
- `sdk_type`: type declaration or exported response type.
- `source_file`: repository-relative path plus commit SHA.
- `source_symbol`: function/class/property access/import symbol.
- `test`: test file and test/suite identifier.
- `change`: structural change event/rule.
- `migration`: proposal/patch identity.
- `pull_request`: repository/PR identifier and head SHA.
- `verification`: run and exact tested commit/check IDs.

## 3. Edge types

- `PUBLISHED_BY`: provider → contract.
- `HAS_VERSION`: contract → contract_version.
- `CONTAINS_OPERATION`: contract_version → operation.
- `CONTAINS_SCHEMA_ELEMENT`: operation/schema → schema_element.
- `SDK_IMPLEMENTS`: sdk_operation → operation.
- `RETURNS_TYPE`: sdk_operation → sdk_type.
- `USES_PACKAGE`: repository → sdk_package.
- `CALLS`: source_symbol → sdk_operation.
- `READS_PROPERTY`: source_symbol → schema_element via typed property mapping.
- `DEFINED_IN`: source_symbol → source_file.
- `COVERED_BY`: source_symbol → test.
- `AFFECTS`: change → graph node.
- `PROPOSED_BY`: change/impact → migration.
- `REALIZED_AS`: migration → pull_request.
- `TESTED_AS`: pull_request → verification.

## 4. Evidence payload on every edge

Required fields:
- `evidenceId`.
- `evidenceKind` (AST node, TypeChecker type, adapter rule, contract JSON Pointer, test discovery, user-confirmed mapping).
- `confidence` (`confirmed`, `probable`, `uncertain`, `unsupported`).
- `ruleId` and `ruleVersion`.
- `adapterId` and `adapterVersion` when adapter-specific.
- `repositoryCommitSha` when source-specific.
- `contractCanonicalSha256` when contract-specific.
- `sourcePath`, `line`, `column`, `endLine`, `endColumn` where relevant.
- `contractPointer` where relevant.
- `explanationCode` and concise explanation.
- `createdAt`.

Do not store arbitrary model chain-of-thought. Store machine-verifiable reasons, citations to source positions and bounded user-facing explanations.

## 5. Confidence rules

- `confirmed`: the configured adapter and analyzer establish the contract → SDK → typed source relationship for the specific rule. This is an analysis classification, not proof of runtime failure.
- `probable`: relationship is supported but one or more links are incomplete.
- `uncertain`: lexical, dynamic or unresolved reference only.
- `unsupported`: construct/provider/version is outside adapter coverage.

LLM output can never upgrade confidence. User-confirmed mapping is stored as a separate evidence kind, with actor and timestamp.

## 6. Structural severity versus impact

Keep separate fields:
- `structuralSeverity`: deterministic contract rule classification.
- `applicationImpact`: `confirmed`, `probable`, `uncertain`, `none_observed`, `unsupported`.
- `testCoverage`: `covered`, `partially_covered`, `not_found`, `not_analyzed`.
- `operationalVerification`: `not_run`, `incomplete`, `passed`, `failed`, `stale`.

Do not combine into one opaque numeric score in MVP. If a composite risk score is later added, disclose dimensions and policy version.

## 7. Stable identifiers

Stable change identity uses contract source ID + base canonical hash + candidate canonical hash + rule ID/version + operation identity + JSON Pointer. Stable graph identity includes tenant/project scope, source key, commit or contract hash and analyzer version. IDs must be reproducible, collision-resistant and independent of display labels.

## 8. Graph query scope

MVP queries:
- For a given change, find directly affected SDK operations and source symbols.
- For a source symbol, show defining file and test references.
- For a migration, show affected evidence and exact verification run.
- For an analysis run, enumerate unresolved/unsupported relationships.
