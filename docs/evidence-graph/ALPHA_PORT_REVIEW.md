# EGP-00-04 — Alpha source reconciliation

**Status:** Pending source-specific verification. The supplied plan lists the Evidence Graph Alpha files. The source archive, SDK alpha source and listed synthetic fixture were not present with the supplied plan, manifest, handoff and checksum list. The checksum list names a separate EGP package ZIP that was also unavailable.

These are candidate dispositions based on the plan's description of the Evidence Graph Alpha and the current workspace. Confirm them against the original sources and tests before accepting this task. The current workspace already has TypeScript implementations for the main domain responsibilities.

| File named by the programme | Candidate disposition | Existing owner and compatibility proof to check |
| --- | --- | --- |
| `src/core.cjs` | Retain canonical implementation. Compare alpha invariants and port useful test vectors. | [Evidence Graph](../../packages/evidence-graph/src/index.ts). Compare canonicalization, scope/ID inputs, endpoint checks and freeze semantics. Graph tests pass under Node 26.13.0 and TypeScript 6.0.3. |
| `src/impact.cjs` | Retain canonical evaluator. Reproduce uncovered rule cases as fixtures. | [Impact Engine](../../packages/impact-engine/src/index.ts). Compare rule semantics and independent states. Impact unit tests and v2.1 matrix passed in the clean baseline. |
| `schemas/evidence-graph.schema.json` | Retain as a comparison source for contract review. | [Canonical graph v1 schema](../../packages/evidence-contracts/schema/graph-snapshot.v1.schema.json). Check keys, identity format, bounds and endpoint vocabulary before any compatibility adapter. |
| `schemas/impact-assessment.schema.json` | Retain as a comparison source for taxonomy review. | [Canonical assessment v1 schema](../../packages/evidence-contracts/schema/impact-assessment.v1.schema.json). Compare severity, coverage, verification and runtime states before adapting historical output. |
| `sql/001_evidence_graph_proposal.sql` | Keep as a design reference. Reconcile any missing requirements in the active migration history. | [Existing migrations](../../parallax-web-redesign/packages/db/migrations). Fresh install, restricted-role tests and promotion passed on native PostgreSQL 18.7. |
| `fixtures/sample-report.json` | Candidate for a synthetic compatibility fixture. | Evidence Contracts and Evidence Graph. Record alpha input and expected digest, then test the fixture without assigning customer eligibility. |
| `docs/GRAPH_AND_IMPACT_RULES.md` | Candidate rule-history reference. | Graph and Impact Engine. Compare endpoint and rule semantics before deciding whether any alpha behavior belongs in a golden test. |
| `docs/API_AND_CONSOLE_HANDOFF.md` | Candidate design reference. | API and console. Compare with current authorized routes, OpenAPI and the evidence page. Preserve client compatibility. |
| `test/evidence-graph.test.cjs` | Candidate domain regression vectors. | [Graph tests](../../packages/evidence-graph/test/graph.test.ts). Map each alpha assertion to existing coverage, a useful unmet invariant or an intentionally retired shape. |
| `test/impact.test.cjs` | Candidate impact regression vectors. | [Impact tests](../../packages/impact-engine/test/impact.test.ts). Map each case to a current golden expectation or an explicitly versioned semantic difference. |

The present SDK evidence consists of the existing CLI, compiler classification tests and a bounded public Stripe sample. The standalone SDK alpha file list and direct runtime results are pending its source. The plan's 30/30 result was reported for an independent archive and is separate from this workspace's reproduced tests.

**Next dependency:** Complete the source comparison with the SDK Intelligence Alpha and Evidence Graph Alpha archives or their repository paths. EGP-00-05 requires reviewer acceptance of persisted and wire compatibility decisions. EGP-01 remains downstream of that review.
