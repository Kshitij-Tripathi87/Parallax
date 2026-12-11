# Runbook — AI provider outage, rate limiting or cost anomaly

## Signals
- Provider request 5xx/timeout/429 increases.
- AI task queue age grows.
- Invalid/refusal/incomplete rates spike.
- Spend reservation or actual token cost exceeds expected range.

## Immediate containment
1. Confirm whether the issue is provider-wide, project-specific, model-specific or PARALLAX client-side.
2. Pause affected AI task classes using backend kill switches; do not pause deterministic contract processing, graph building or report reads.
3. Stop retries if provider Retry-After or circuit breaker policy indicates sustained failure.
4. Keep existing tasks in explicit `provider_unavailable` or `budget_blocked` state; do not label them completed.
5. Verify no unapproved provider fallback is active.

## Recovery
1. Check provider status and project limits.
2. Verify model ID, API project, region/entitlement and structured-output capability.
3. Re-enable one task class for a test organization.
4. Run the gold eval smoke suite and inspect evidence-reference validation.
5. Gradually restore queues and cap concurrency.

## Data/finance checks
- Compare reserved usage with provider-reported usage.
- Inspect for retry storms or duplicate tasks.
- Verify prompt/source logging did not capture content or secrets.
- Notify affected customers if AI assistance was unavailable; deterministic results remain accessible.

## Exit criteria
Provider errors stable, queue age drains, budget accounting reconciles, no incorrect AI result was persisted and feature flags are restored deliberately.
