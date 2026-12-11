# 08 — Model Routing, Latency, Throughput and Cost Controls

## 1. Routing design

Create a provider-agnostic `ModelRouter` with task-based profiles. Do not let business services construct model IDs directly.

```ts
export type AiTaskKind =
  | "change_explanation"
  | "impact_narrative"
  | "evidence_qa"
  | "migration_plan"
  | "patch_proposal"
  | "patch_critique"
  | "verification_summary"
  | "pr_summary";

export interface ModelProfile {
  provider: "openai" | "customer_configured";
  modelId: string;
  reasoningEffort?: "low" | "medium" | "high" | "xhigh";
  maxOutputTokens: number;
  timeoutMs: number;
  maxRetries: number;
  requiredCapabilities: Array<"responses" | "structured_output" | "function_calling">;
}
```

The configuration is versioned and validated at startup. Production must pin model ID/snapshot if the provider supplies snapshots. A marketing alias may move; every output persists the exact returned model ID.

## 2. Recommended starting route matrix

OpenAI’s current deployment checklist recommends GPT-6.2 Sol at medium reasoning as the starting point for most API workflows, GPT-6.2 Astra for demanding engineering/analysis, and GPT-6 Luna for small, repeatable tasks. Treat these as candidates, not permanent truth: verify account access and capabilities, then evaluate every route against the Parallax gold dataset before enabling it.

| Task | Starting profile | Reasoning | Why |
|---|---|---|---|
| Short classification / PR label | GPT-6 Luna (optional, after eval) | low / no tool use | Small, repeatable, low-risk tasks only; do not use for migration decisions |
| Change explanation | GPT-6.2 Sol | medium | Evidence-grounded structured synthesis |
| Impact narrative | GPT-6.2 Sol | medium | Grounded interpretation of graph facts |
| Evidence Q&A | GPT-6.2 Sol | medium | Read-only retrieval/synthesis |
| Migration plan | GPT-6.2 Astra | medium/high | Multi-constraint design |
| Patch proposal | GPT-6.2 Astra | high | Code modification candidate; strict gate after output |
| Patch critique | Astra only when risk justifies | medium/high | Extra review on complex patch; not a gate authority |
| Verification summary | GPT-6.2 Sol | low | Explain existing test results |
| PR summary | Deterministic template by default; GPT-6 Luna or Sol only if evaluated | low | Low-risk summarization |

If account model availability differs, choose a capability-compatible configured model and rerun evaluations before enabling the profile. Never silently switch model/provider after a failure. GPT-6 Luna is optional: keep it disabled unless the exact model supports the chosen structured-output mode in the deployed Responses API and meets the classification eval threshold. Use it only for non-authoritative short labels or repetitive summaries; it must not assign structural severity, determine impact confidence, recommend approval, or receive tools/source-code context in MVP.

## 3. Latency design

### Keep deterministic work off the model path

- Contract parse/diff runs before AI.
- AST indexing runs in CLI/customer CI.
- Impact graph computation runs before AI.
- Test discovery/coverage mapping runs before AI.
- AI receives prepared evidence, not raw entire repositories.

### Parallelize safely

After contract diff:
- fetch supported SDK adapter metadata;
- retrieve relevant graph fragments;
- retrieve test evidence;
- retrieve policy and model config;
- scan redaction metadata;

These operations may run concurrently if they are read-only and share the same input run. Only send model request after all required evidence is present.

### Suggested latency objectives (initial targets, not measured SLOs)

| Operation | Target |
|---|---|
| Overview API p95 | < 600 ms |
| Standard list/detail API p95 | < 350 ms |
| Queue acceptance response | < 300 ms |
| SSE event propagation | < 5 seconds after persisted event |
| Change explanation | p95 < 12 seconds |
| Migration plan | p95 < 35 seconds |
| Patch proposal | p95 < 75 seconds excluding customer CI |
| Customer CI | determined by customer workflow; report progress |

Report actual percentiles by task, model, token count, region, cache hit, queue wait and provider latency. Do not advertise targets as achieved until at least 30 days of representative telemetry exist.

## 4. Cost controls

Every AI request has:
- org monthly budget;
- per-user/task budget if appropriate;
- per-run maximum calls;
- max input bytes/tokens;
- max output tokens;
- model profile allowlist;
- max retry count;
- deadline;
- source context policy;
- expected token/cost estimate.

Before a call:
1. Verify feature enabled and policy version.
2. Check remaining organization budget and provider quota.
3. Calculate conservative token estimate.
4. Reject or ask approval if estimate exceeds per-task budget.
5. Record reservation to prevent concurrent overspend.
6. Release/refund unused reservation after returned usage.

Do not rely solely on frontend quotas. Backend enforces all limits.

## 5. Caching

- Stable system/developer prompt and tool definitions must be prefix-stable.
- Use provider prompt caching where supported; monitor cache reads/writes and first-token latency.
- Prompt caching is not a guaranteed cache hit and not a privacy boundary.
- Application result cache key includes org ID, policy revision, resource hashes, commit SHA, model ID, prompt version, schema version and redaction profile.
- Never share code-aware AI result cache across tenants.
- Cache explanation for identical immutable evidence for a short TTL; migration patches are never reused if base commit/policy/evidence changed.

## 6. Retry, circuit breaker and fallback

- 429: obey provider retry-after, bounded retry, then queue/defer.
- 5xx/network: one bounded retry with jitter, then fail task gracefully.
- Timeout: cancel/ignore late result if task is cancelled or input superseded.
- Invalid output: one repair attempt using explicit validation errors (never reveal secrets); then fail.
- Provider unavailable: deterministic product still functions; display AI unavailable and allow later retry.
- Circuit breaker opens after repeated provider failures and prevents wasteful calls.
- Do not automatically switch to another provider because that can change data residency/retention. Provider fallback requires per-org pre-approval and same data classification.

## 7. Usage accounting

Persist provider-reported input, cached input, output and reasoning token fields if returned; price calculation uses dated provider price table stored in config. Mark estimated cost as estimate. Reconcile monthly against provider invoices. Keep usage metadata separate from content.

## 8. Operational dashboards

Track:
- request count/success/refusal/incomplete/invalid schema;
- provider/model latency p50/p95/p99;
- queue wait and queue age;
- input/output/cache tokens;
- estimated cost per task/customer;
- cache hit rate;
- retry/fallback/circuit breaker count;
- schema validation failure rate;
- evidence reference validation failure rate;
- customer feedback and accepted patch ratio.

## 9. Current model references

- OpenAI model selection guide: https://developers.openai.com/api/docs/guides/model-selection
- GPT-6.2 Astra model page: https://developers.openai.com/api/docs/models/gpt-6.2-astra
- OpenAI deployment checklist and routing guidance: https://developers.openai.com/api/docs/guides/deployment-checklist
- GPT-6.2 current behavior guidance: https://developers.openai.com/api/docs/guides/latest-model
- Prompt caching: https://developers.openai.com/api/docs/guides/prompt-caching

All are mutable provider documentation. Revalidate model IDs, pricing, feature support and contractual data controls at implementation time and before each production model change.
