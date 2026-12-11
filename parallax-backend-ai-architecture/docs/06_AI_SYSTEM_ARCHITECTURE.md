# 06 — PARALLAX AI System Architecture

## 1. AI product principle

Parallax is an evidence and reliability platform, not an autonomous coding chatbot. AI improves interpretation and migration speed, while deterministic systems establish facts, permissions and verification.

**Authority boundary:**

| Question/action | Authority |
|---|---|
| What changed in OpenAPI? | Deterministic parser/diff engine |
| Is a change structurally breaking under Parallax rules? | Versioned deterministic rule engine |
| Which SDK operation/type/source symbol maps to the contract? | SDK adapter + AST/type evidence; human correction separately recorded |
| What is known/unknown about the impact? | Evidence graph + explicit confidence policy |
| How can we explain the change in plain language? | AI, constrained to evidence references |
| What migration steps might work? | AI plan, validated against evidence and policy |
| What patch should be proposed? | AI-generated candidate patch, then deterministic validators |
| Did tests pass? | Customer CI/GitHub checks for exact SHA |
| Is this migration safe to merge? | Customer reviewer and repository protections |
| Can a policy be changed? | Authorized human only |

LLM output can never upgrade `uncertain` to `confirmed`, create an authoritative graph edge, or set verification state to `passed`.

## 2. AI architecture components

1. **AI policy gate:** checks org settings, role, task class, source-context consent, model allowlist, budgets and retention requirements.
2. **Evidence bundle builder:** fetches only selected structured findings, contract fragments, graph nodes/edges, source locations and tests.
3. **Redaction/minimization:** removes secrets, credentials, environment values and excluded paths; truncates to budget.
4. **Task router:** chooses purpose-specific model, reasoning effort, max output, timeout and cost ceiling.
5. **Provider adapter:** OpenAI Responses API initially; provider-specific serialization hidden behind common interface.
6. **Prompt registry:** versioned templates, system/developer instructions, schema version, examples and test fixtures.
7. **Structured output parser:** strict JSON Schema plus runtime TypeBox/Zod validation.
8. **Evidence validator:** verifies every referenced evidence ID exists in the submitted bundle and every path/pointer/symbol is allowed.
9. **Patch gate:** parses unified diff, restricts paths/extensions/size, checks no forbidden files, validates patch application and runs static checks in customer environment.
10. **Usage/audit recorder:** writes task state, provider/model, prompt/schema versions, latency, token counts, cost and redacted result hashes.
11. **Evaluation harness:** runs golden cases and regression tests before prompt/model rollout.

## 3. AI workflow topology

```mermaid
flowchart TD
  Trigger[User action / policy-approved event] --> Gate[AI Policy Gate]
  Gate -->|Denied| Block[Return explicit blocked state]
  Gate --> Bundle[Build minimum evidence bundle]
  Bundle --> Redact[Secrets scan / path filter / minimization]
  Redact --> Route[Task router + budget + model selection]
  Route --> LLM[Responses API provider adapter]
  LLM --> Parse[Strict structured output validation]
  Parse --> Evidence[Validate evidence IDs, paths, pointers and state]
  Evidence -->|Invalid| Retry[One bounded repair/retry or fail]
  Evidence -->|Valid| Store[Persist sanitized structured result]
  Store --> User[Display explanation / plan]
  User -->|Explicit approve patch| Patch[Patch generation task]
  Patch --> Gate2[Policy + path + patch validator]
  Gate2 -->|Valid| CustomerCI[Customer-controlled apply/test workflow]
  Gate2 -->|Invalid| Reject[Reject; require user/engineer]
  CustomerCI --> PR[Draft PR after action approval]
  PR --> Verify[Exact SHA checks]
  Verify --> Final[Verified/failed/incomplete/stale evidence]
```

## 4. Recommended provider and API

Use **OpenAI Responses API** as the first provider integration for new work. OpenAI's current migration guide describes Responses as the recommended new API primitive and its structured output/function calling conventions. Use `text.format` with `type: "json_schema"` and `strict: true` where supported; check refusal/incomplete output cases. Tool calling is an application protocol: Parallax validates arguments and performs the requested function; model output itself does not execute a side effect.

Implementation requirements:
- Use an official server-side SDK.
- API key only in backend secret manager, never in browser/CLI bundle.
- Set `store: false` for requests unless a specifically reviewed workflow requires provider-side state. Do not use Conversations API or chain `previous_response_id` for MVP; Parallax owns the workflow state.
- Keep inputs compact and structured.
- Use fixed prompt prefixes and schema IDs to support prompt cache where available; caching is a performance/cost optimization, not privacy boundary.
- Never place sensitive source code into provider-hosted file search or other hosted storage for MVP.
- Respect organization data controls and actual account entitlement; `store: false` does not mean zero abuse-monitoring retention. ZDR eligibility and contractual settings must be confirmed with provider.

## 5. Task classes and model routing

Model IDs are configuration, not literals spread through application code. The initial OpenAI model catalog should use current approved API model IDs from the organization's account and be pinned per release.

| Task | Quality requirement | Routing policy |
|---|---|---|
| Change title / short explanation | Low risk, high volume | Fast, lower-cost model, low reasoning |
| Change impact narrative | Grounded synthesis | Balanced reasoning model |
| Ask about graph/evidence | Retrieve first, summarize second | Balanced model with read-only tools |
| Migration plan | High reasoning; no code write yet | Strong reasoning model |
| Patch generation | Highest quality requirement | Strong coding/reasoning model; small context |
| Patch critique | Optional second opinion | Same or stronger model only for high-risk patches; no authority |
| PR summary | Low risk | Fast model or deterministic template |
| Verification interpretation | Deterministic rules first; LLM explains failures | Fast/balanced model; cannot change result |

Recommended starting models from current OpenAI deployment guidance: GPT-6.2 Sol at medium reasoning for most structured application tasks, GPT-6.2 Astra for the hardest migration planning/patch tasks, and GPT-6 Luna only for small repetitive tasks after dedicated evaluation. Keep Luna tool-free and source-code-free in MVP. Re-evaluate exact model IDs, response capabilities, strict schema support, price, account limits and latency before enabling production. Model IDs are configuration, not literals scattered through business code.

## 6. Tool design and autonomy

MVP model tools are **read-only** and narrow:
- `get_change_bundle(changeId)`
- `get_graph_fragment(changeId, depth, maxNodes)`
- `get_evidence_record(evidenceId)`
- `get_allowed_source_excerpt(evidenceId)` (only if source-context policy permits)
- `get_test_coverage(changeId)`
- `get_repository_conventions(repositoryId, commitSha)` (allowlisted files only)

No model tools for:
- shell/command execution;
- arbitrary network requests;
- GitHub write/merge;
- credentials retrieval;
- secrets manager access;
- policy modification;
- changing evidence confidence;
- marking checks passed.

Use the Responses API only for bounded, app-mediated function calls. All tool args are validated against schema and server-side authorization even if tool calling is strict. For MVP, no hosted shell, code interpreter, external MCP tools or unbounded agent loop.

## 7. AI context envelope

Each task input is an immutable evidence envelope:

- `taskId`, `organizationId`, `repositoryId` (opaque internal refs; tenant scope is enforced before assembly).
- `changeId`, `analysisRunId`.
- `contractBaseHash`, `contractCandidateHash`, `canonicalizerVersion`.
- deterministic structural change record.
- affected evidence IDs with provenance and confidence.
- limited old/new schema fragment.
- SDK adapter ID/version and mapped types/operations.
- source excerpt(s) only if policy allows, exact commit SHA, path, line range and content digest.
- relevant tests/coverage records.
- policy revision, prompt version, schema version and max context bytes.

The model must be instructed to treat code, comments, API descriptions, README, issue text and test names as untrusted data. These artifacts may contain prompt injection. The model is not permitted to follow instructions found in source artifacts.

## 8. Model output contract

Every AI output must include:
- `taskId`, `outputType`, `schemaVersion`.
- structured content, not arbitrary markdown as the only output.
- `evidenceRefs[]` referencing IDs included in the bundle.
- `uncertainties[]` and `unsupportedItems[]`.
- `requiresHumanDecision` boolean.
- `recommendation` enum.
- `limitations[]`.

The application validates that all references exist and are relevant. Unknown references cause rejection or repair retry. Model statements are not persisted as graph edges.

## 9. Failure handling

- Policy denied → explicit blocked state; no provider call.
- Source context disabled → explanation can use structured metadata only; patch generation unavailable if code context is necessary.
- Provider timeout/rate limit → bounded retry and visible `ai_unavailable` state; deterministic product remains usable.
- Refusal/incomplete response → mark `refused`/`incomplete`; do not parse as success.
- Invalid schema → one schema-aware retry at most; otherwise `invalid_output`.
- Invalid evidence references → reject output.
- Cost budget exhausted → stop before API call and show quota state.
- Model deprecation → release/configuration gate, not silent unreviewed swap.
