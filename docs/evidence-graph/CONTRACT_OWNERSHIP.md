# EGP-00-02 — Contract ownership and field reconciliation

**Status:** Current workspace map verified. The standalone SDK/Evidence Graph alpha report must be checked against this map when its source is supplied. Changes to published schemas or identity semantics await ADR review.

## Authoritative boundaries

| Contract family | Current source of truth | Owner for the next change |
| --- | --- | --- |
| Local CLI config | [`parallax.config.schema.json`](../../parallax-web-redesign/contracts/parallax.config.schema.json), validated by the CLI | CLI |
| Local contract analysis and diff | [CLI command](../../cli/src/index.ts), [parser](../../cli/src/openapi.ts), [diff producer](../../cli/src/diff.ts) | CLI owns production of the observed v1 shape. Evidence Contracts owns the proposed shared schema once compatibility is accepted. |
| Local SDK findings | [Stripe qualification](../../cli/src/stripe-qualification.ts) and [compiler inspection](../../cli/src/sdk-call.ts) | CLI owns the qualification output. A standalone reusable `AnalysisReportVn` schema is absent. Its proposed owner is Evidence Contracts. |
| Graph, context, node, edge and provenance | [TypeScript types](../../packages/evidence-contracts/src/index.ts) and [graph schema](../../packages/evidence-contracts/schema/graph-snapshot.v1.schema.json) | Evidence Contracts defines the wire shape. Evidence Graph owns identity and semantic validation of that shape. |
| Impact assessment | [Assessment schema](../../packages/evidence-contracts/schema/impact-assessment.v1.schema.json) | Evidence Contracts owns the shape. Impact Engine produces and versions the assessment rules. |
| Test discovery and verification | [Graph node types](../../packages/evidence-contracts/src/index.ts) and [pure policy evaluator](../../packages/impact-engine/src/evidence-policy.ts) | Evidence Contracts is the proposed owner of standalone discovery and attestation DTOs. Neither is present as its own versioned runtime schema. The API must own authenticated trust resolution. |
| CI authentication, submission and receipt | [OpenAPI](../../parallax-backend-ai-architecture/contracts/parallax-api.v1.openapi.yaml), [OIDC verifier](../../apps/api/src/oidc.ts) and [intake](../../apps/api/src/intake.ts) | OpenAPI governs the HTTP wire boundary. API owns validation and receipt creation. The current submission embeds a graph snapshot. |
| API errors, graph views, pagination and explanations | [Canonical OpenAPI](../../parallax-backend-ai-architecture/contracts/parallax-api.v1.openapi.yaml) | API publishes the wire surface. Console consumes it. Its inline `ReadyImpact` and `EvidencePage` types are presentation projections pending EGP-09-01. |
| Domain event envelope | [`domain-event.v1.schema.json`](../../parallax-backend-ai-architecture/contracts/events/domain-event.v1.schema.json) | The backend contract pack owns the envelope. The worker's `QueueScope` projects only organization and aggregate IDs for internal job dispatch. |
| AI explanation output | [HTTP explanation task DTO](../../parallax-backend-ai-architecture/contracts/parallax-api.v1.openapi.yaml) and [provider adapter boundary](../../apps/api/src/explanation.ts) | The provider's ID-selection shape is internal. External response compatibility and the richer planning schema belong to EGP-10 review. |

## Analyzer report envelope

This table reconciles the programme fields with the current workspace and the public SDK qualification output. The standalone CommonJS alpha files and their sample report are unavailable for direct field comparison. No value should be synthesized to fill a missing required field in a future hosted report.

| Programme field | Observed representation | Compatibility decision or gap |
| --- | --- | --- |
| `schemaVersion` | `1` on CLI analysis and nested diff. `context.schemaVersion: 1` on graph. No shared analyzer-report version in the Stripe result. | Version each wire envelope explicitly. Keep graph v1 semantics for existing readers. |
| `reportId` | String on CI submission and receipt. CLI diff changes use SHA-256 IDs. | Define the producer report ID separately from change IDs, digests and idempotency keys. |
| `evidenceOrigin` | Graph `mode` is `synthetic_fixture` or `customer_authorized`. CLI emits local analysis types. Stripe result labels itself `public_static_sample`. | Specify the mapping for fixture, local and authenticated origins. Public qualification and unbound local evidence stay distinct from customer evidence. |
| `repository` | CLI inventory records Git status and declared scan context. Stripe records the public repository name. CI binds the numeric provider repository ID to the server's repository UUID. Graph also has `repositoryLocator`. | Keep provider ID, tenant-scoped internal ID and display locator distinct. Bind hosted identities server-side. |
| `commitSha` | Stripe records the pinned full SHA. Graph carries `commitSha` and admits an explicit unbound fixture marker. Submission validation compares the hosted commit with CI claims. | Keep exact full-SHA binding and the restricted local marker. |
| `analysisRunId` | Graph context and receipt. Hosted trust lookup binds its internal run to the repository, commit and contract version. | Define the offline invocation identity and its mapping to registered hosted runs. |
| `contractRef` | Diff has `sourceId`, `baselineHash` and `candidateHash`. Graph has `contractDigest` and optional `contractSourceId` and `contractVersionId`. Stripe qualification uses two pinned provider OpenAPI file digests. | Distinguish canonical contract digest from a raw downloaded file digest. Bind the candidate contract and keep the baseline identity available for change direction. |
| `analyzer` | Graph `analyzerName` and `analyzerVersion`. Qualification result reports TypeScript via `compiler`. Diff has `ruleVersion` and `canonicalizerVersion`. | Define the compiler/parser provenance fields separately from analyzer and rule versions. |
| `adapter` | Graph `adapterName` and `adapterVersion`. Public qualification records two supported operations and their SDK declarations. | Add explicit supported package/version constraints and qualification state before generating customer evidence. |
| `scope` | Graph includes scan roots, file count, languages, bound limits and limitations. CLI has a separate inventory output. Stripe is restricted to two committed files and two labeled operations. | Reconcile scanned and skipped counters and language coverage under EGP-01-04. |
| `packageInventory` | Graph represents package/version nodes with name, version and integrity. Stripe verifies package version, integrity and the sample lockfile digest. | Add an explicit package inventory with observed, missing and inconsistent states. Package identity from proof stays distinct from an inferred semver range. |
| `findings` | Stripe records relative path, line, column, source digest, SDK declaration, declaration digest and method/path. Graph has typed nodes, edges and provenance with source ranges and optional contract pointer. | Define an exact operation/property binding before promoting a finding into a graph. Keep lower-confidence diagnostics and user assertions distinguishable. |
| `diagnostics` | Inventory and qualification provide limitations. `inspectSdkCall` classifies missing versions, dynamic calls, unresolved symbols and unsupported wrappers. | Canonical typed diagnostic collection and completeness counters are absent. Preserve diagnostics through report and UI. |
| `reportDigest` | Graph context carries input `reportDigest`. Graph validator recomputes graph identity. CI intake computes a request digest for replay. | Define canonical preimages for input report, graph and request separately. A request digest or graph digest cannot fill the analyzer input digest. |

## Contract diff and graph joins

| Existing diff field | Current connection or gap |
| --- | --- |
| `schemaVersion`, `analysisKind`, `sourceId`, `ruleVersion`, `canonicalizerVersion` | The CLI emits these on each diff. Graph binds builder/ruleset versions separately. Preserve the originating diff version when writing the join. |
| `baselineHash`, `candidateHash` | The change ID is bound to both. Hosted graph context binds the candidate contract digest. Any cross-digest reconciliation needs explicit proof and a compatibility decision. |
| `changes[].id`, `rule` | Map to graph `contract_change.attributes.changeId` and `ruleId` after versioned normalization. The worker already matches stable change key and rule ID against registered contract changes. |
| `changes[].operation`, `pointer` | `operation` is nullable and carries method/path. `pointer` is a JSON Pointer. Graph operations carry method/path/pointer. Qualification can inspect exact provider operation IDs from pinned contracts. The standalone exact join still needs a rule for omitted operation IDs and unresolved pointers. |
| `beforeHash`, `afterHash`, `classification` | CLI records before/after values by digest and its own classification vocabulary. The Impact Engine has an independent severity taxonomy. Approve a versioned mapping with directionality and retain unknown cases. |
| `limitations` | CLI declares its structural scope. The graph and assessment represent their own limitations. Preserve the originating limitation at the corresponding boundary. |

Current graph v1 uses full `sha256:` IDs, typed graph nodes, `source` and `target` endpoints, `scopeId`, and explicit provenance references. The programme describes an independent alpha with compact IDs and proposes some different edge pairs and evidence classes. In particular, v2.1 `COVERED_BY` and `VERIFIED_BY` and its property-reference traversal cannot be relabeled as EGP `EXERCISES` and `VERIFIES` without evaluating existing digests, snapshot rows and clients. The same review applies to the separate test discovery, execution, verification and runtime fields, because the current assessment has `testCoverageState` and `runtimeImpactState` rather than all proposed fields.

## Review and dependencies

- Keep the three existing pure packages. Extend Evidence Contracts for new shared evidence DTOs once ADR-EG-001 confirms ownership.
- Preserve current readers and immutable records when changing the report join, identity, endpoint vocabulary or impact axes. Record compatibility in ADR-EG-002 through ADR-EG-007.
- Compared producers, runtime schemas and active consumer code with the plan's proposed fields. The clean baseline, CLI tests and OpenAPI validation are in the [workspace inventory](WORKSPACE_INVENTORY.md). This map adds no schemas or tests.
- Exact standalone alpha reconciliation is pending its source and fixture. Next dependency for the inspected workspace is the [service and repository reuse map](ARCHITECTURE_REUSE.md).
