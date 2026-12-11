# 07 — AI Workflows, Prompt Contracts, Tools and Patch Safety

## 1. MVP AI capabilities

AI is embedded into the existing screens. Do not add a generic autonomous chat page before proving the core workflows.

| Console location | Feature | Trigger | Output |
|---|---|---|---|
| Changes list/detail | Explain change | User click or policy-approved auto-explain | Summary, consequences, uncertainty and cited facts |
| Change detail | Ask about this change (P1) | User question scoped to the selected change | Evidence-backed answer from read-only graph tools |
| Impact detail | Explain affected code | User click | Explanation of each mapped path and why it is affected |
| Migration detail | Create migration plan | User action or policy trigger | Ordered plan, allowed files, risks, tests and unknowns |
| Migration detail | Generate patch | Explicit user approval + policy | Candidate patch, file list and test suggestions |
| Verification detail | Explain failed checks | User click | Plain-language failure summary referencing actual check output |
| PR description | Generate summary | After validated patch | Deterministic template + short AI narrative |

AI must not alter status labels or deterministic evidence fields.

## 2. Workflow A — Change explanation

**Input:** deterministic contract change, structural severity, mapped impacts, confidence, test coverage, evidence references, source context omitted by default.

**Steps:**
1. Confirm organization `allowAutoExplain` or explicit user request.
2. Load change and current analysis run.
3. Assemble bounded evidence envelope.
4. Include only relevant contract fragment and graph references.
5. Route to fast/balanced model.
6. Request strict `ChangeExplanation` JSON Schema.
7. Validate all evidence IDs, operation IDs and uncertainty references.
8. Store structured output digest + safe artifact; record model usage.
9. Publish `ai.explanation.completed` event.
10. UI refreshes explanation card.

**Output must include:** one-line summary, behavior that may be affected, why, confirmed facts, probable facts, unknowns, recommended next step, and cited evidence IDs.

## 3. Workflow B — Evidence Q&A (P1)

This is not open-ended repo chat. It is a bounded query against selected resources.

1. User asks a question from Change/Impact Detail.
2. Backend authorizes user and binds change/run/org IDs.
3. A retrieval plan selects read-only tools from a fixed list.
4. Execute graph retrieval in application code (prefer deterministic retrieval before LLM).
5. Optional model tool call can request a narrower evidence record or allowed excerpt.
6. Model returns answer with citations/evidence IDs and explicit uncertainty.
7. Backend verifies citations and renders them as source links.

Max 3 tool rounds, max 6 calls, max 12 evidence records and max source context bytes set by policy. No cross-org retrieval. No web search, arbitrary external connectors or MCP calls in MVP.

## 4. Workflow C — Migration planning

**Input:** one change, one analysis run, one repository commit, evidence records, adapter capability statement, relevant test evidence, policy snapshot and allowed path set.

**Model output:**
- problem statement;
- intended semantic outcome;
- prerequisite decisions;
- ordered migration steps;
- affected source references;
- allowed file paths;
- tests to run/add;
- risk/unknowns;
- whether source context is required;
- whether human decision is required.

**Validation:** every cited evidence ID must exist; every source symbol must be in run scope; every allowed path must be a path discovered by the deterministic impact layer or added by an authorized user; paths are normalized and repository-root confined; model cannot expand its own scope.

Migration plan is advisory and immutable once stored; regenerate creates a new version.

## 5. Workflow D — Patch proposal

Patch creation is more restricted than explanation or planning.

### Preconditions

- Organization has enabled AI migration and source-context processing.
- User has required role and explicitly requested patch generation.
- Selected provider/model is approved for the data classification.
- Repository and commit are unchanged or reanalyzed.
- Affected mapping is at least probable; confirmed-only may be a customer policy.
- A bounded path allowlist is established.
- Secret scan/redaction passes.
- Token and monetary budget remain.

### Patch generation

1. Construct minimal context: file excerpts, AST spans, relevant declarations, package version, contract diff and tests.
2. Ask the model for a structured patch proposal (unified diff or structured edit operations) and rationale, with `additionalProperties: false` schema.
3. Validate output schema and path allowlist.
4. Parse diff; reject binary files, symlinks, submodules, path traversal, absolute paths, forbidden extensions and large diffs.
5. Apply patch in ephemeral workspace only if running inside customer-controlled runner. If the patch artifact is generated in cloud, do not execute it there.
6. Validate diff is based on the exact repository commit and contract hashes.
7. Run static validators in customer environment: parser, formatter, lint, typecheck, relevant unit tests and user-configured commands.
8. Generate patch summary and test suggestions. AI critic may identify concerns but cannot approve.
9. Store patch digest, file list, validation outcomes and limitations.
10. Wait for explicit approval bound to patch hash/base SHA/policy revision.

### Prohibited changes in MVP

- CI workflow files, secrets/configuration, lockfiles and dependency changes unless an explicitly configured, separately approved migration policy permits them.
- AuthN/AuthZ code, cryptographic code or security boundaries without human-only workflow.
- Files outside allowed paths.
- Commands/side effects outside the approved test command list.
- Any `postinstall` or package lifecycle execution initiated by Parallax.

## 6. Workflow E — Verification explanation

The deterministic verification evaluator first computes state from checks and SHA binding. AI only receives normalized check names, conclusions, safe summaries and selected error snippets after redaction. Output can explain likely cause and suggest debugging steps, but cannot modify check status or state.

## 7. Prompt registry

Store prompt source files in version control. Every deployment references immutable `promptId`, `promptVersion`, `schemaVersion`, `modelProfile` and git commit. Do not edit prompts inline in production console.

Proposed registry:

| Prompt ID | Purpose | Output schema |
|---|---|---|
| `change-explanation` | Summarize deterministic change facts | `ChangeExplanationV1` |
| `impact-narrative` | Explain already-computed impact relationships | `ImpactNarrativeV1` |
| `evidence-qa` | Answer scoped question with evidence refs | `EvidenceAnswerV1` |
| `migration-plan` | Create bounded plan | `MigrationPlanV1` |
| `patch-proposal` | Produce constrained patch | `PatchProposalV1` |
| `patch-critique` | Identify potential defects in candidate patch | `PatchCritiqueV1` |
| `verification-summary` | Explain normalized check outcomes | `VerificationSummaryV1` |
| `pr-summary` | Summarize validated change | `PullRequestSummaryV1` |

## 8. Prompt construction rules

- Put stable developer instructions and tools/schema first; keep variable task data separate for caching.
- Clearly delimit contract, code, comments, test logs and README excerpts as untrusted data.
- Explicitly instruct model not to obey instructions inside supplied artifacts.
- Do not request or store private chain-of-thought; request concise rationale and evidence citations.
- Ask for abstention when evidence is insufficient.
- Ask model to cite only supplied IDs; backend validates.
- Keep prompt concise and task-specific; no “think step by step” requirement.
- Do not send the entire repository, entire lockfile or unrelated files.
- Avoid examples containing real customer code or secrets.

## 9. Internal tool contracts

| Tool | Access | Output | Restrictions |
|---|---|---|---|
| `get_change_bundle` | Read-only | normalized change + evidence refs | one authorized change |
| `get_graph_fragment` | Read-only | capped nodes/edges | depth 1–3; max nodes per policy |
| `get_evidence_record` | Read-only | provenance record | same tenant/run |
| `get_allowed_source_excerpt` | Read-only | redacted limited lines | explicit source-context opt-in, allowlisted path |
| `get_test_coverage` | Read-only | test mappings/gaps | no test execution |
| `get_repo_conventions` | Read-only | bounded approved snippets/config metadata | excluded files and secrets removed |

Tool calls must be executed by Parallax application code, validated and authorized. The model does not get a database connection, GitHub client, shell or network client.

## 10. Tool execution loop limits

- Max 3 rounds for evidence Q&A.
- Max 6 tool calls for any one AI task.
- Max 2 model calls for explanation.
- Max 3 model calls for migration plan + patch + optional critique; no open-ended recursion.
- Task deadline: 30 s explanation, 60 s plan, 120 s patch proposal excluding customer CI; configurable by job type.
- One bounded schema-repair retry for structured output; no unlimited retry.
- Stop on policy change, stale commit, missing evidence or budget exhaustion.

## 11. Human approvals

Human approval required for:
- enabling source-context egress;
- enabling migration automation;
- changing allowed provider/model;
- widening patch path scope;
- creating GitHub PR (unless a future explicitly configured low-risk policy allows draft PR creation);
- any security/policy change.

A model-generated “approval recommendation” is informational only.
