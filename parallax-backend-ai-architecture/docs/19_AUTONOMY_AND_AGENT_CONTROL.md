# 19 — PARALLAX Autonomy Model, Agent Control and Human Authority

**Status:** Required implementation policy for every AI-enabled workflow.

## 1. Product definition of autonomy

PARALLAX is autonomous in detecting, correlating, scheduling, explaining and preparing bounded remediation work. It is not an unrestricted agent with shell access or authority to alter customer production systems.

Autonomy is a policy-controlled state machine. It must be observable, revocable, idempotent and bounded by budgets, deadlines, permissions and evidence.

## 2. Autonomy levels

| Level | Capability | Default | Authority boundary |
|---|---|---|---|
| A0 | Deterministic detection, diff, graph, impact and verification evaluation | On | Rules and analyzers only |
| A1 | Explain a detected change, summarize existing evidence, identify unknowns | Enabled only by org AI policy | AI may explain; it cannot alter facts/confidence |
| A2 | Produce migration plan and test suggestions | Explicit user request or approved policy trigger | AI plan is advisory and schema/evidence validated |
| A3 | Produce candidate patch against fixed base SHA and allowlisted paths | Explicit user request and data-egress authorization | Candidate only; deterministic path/diff checks required |
| A4 | Apply candidate in customer-controlled CI and create draft PR | Explicit approval bound to patch hash, base SHA, repo and policy revision | Customer CI executes; GitHub App can create draft PR only after approval |
| A5 | Auto-merge or deploy production changes | Prohibited in MVP | No route, tool or credential exists |

A customer may lower the enabled level. An organization policy cannot raise the maximum level defined by the platform's global kill switch.

## 3. Event-triggered autonomous workflows

Allowed event triggers:
- New approved contract version discovered.
- Contract source becomes stale or fails to fetch.
- A new analysis report is ingested for a registered repo/commit/workflow.
- A migration PR receives a new head SHA.
- A required GitHub check changes state.
- A configured policy threshold is crossed.

Every trigger is normalized into a domain event, persisted via the transactional outbox and processed by an idempotent worker. An event may schedule an explanation or impact recomputation only if the organization policy allows it.

## 4. Autonomy decision contract

Before each action, policy evaluation returns:

```ts
interface AutonomyDecision {
  allowed: boolean;
  action: "auto_explain" | "plan_migration" | "propose_patch" | "apply_in_customer_ci" | "create_draft_pr";
  reasonCode: string;
  policyId: string;
  policyRevision: number;
  actorId: string;
  resourceIds: string[];
  evidenceDigest: string;
  expiresAt: string;
  requiresApproval: boolean;
}
```

Persist the decision with the action. Re-evaluate policy when the action executes; never trust a stale decision embedded in a queued payload.

## 5. Agent loop bounds

MVP orchestration is a deterministic application workflow, not an open-ended autonomous loop.

- Maximum model calls per task: 2 (initial + one schema/evidence repair); patch critique is a separate explicitly budgeted task.
- Maximum read-tool calls: 6.
- Maximum tool rounds: 3.
- Maximum wall time: per task profile, with a hard global ceiling.
- Maximum input bytes: configured per task and organization.
- Maximum output tokens: per model profile.
- Maximum patch bytes/files/changed lines: hard config and organization policy ceilings.
- No recursive task spawning by model output.
- No model-defined URLs, shell commands, executable snippets or arbitrary tool names.
- Cancel tasks when source revision, policy revision or relevant evidence has been superseded.

## 6. Tool allowlist

MVP read tools:
- `get_change_bundle(changeId)`
- `get_graph_fragment(changeId, depth, maxNodes)`
- `get_evidence_record(evidenceId)`
- `get_test_coverage(changeId)`
- `get_repository_conventions(repositoryId, commitSha)`
- `get_allowed_source_excerpt(evidenceId)` only after source-context opt-in and redaction.

No tools for shell, filesystem writes, arbitrary HTTP, arbitrary database SQL, credentials, GitHub mutations, policy changes, CI execution, merge or deployment.

All tool executions are application-owned functions. The API server performs fresh tenant/resource authorization and validates each argument. A model tool call is an untrusted request, not a grant of authority.

## 7. Human approval binding

Approval of patch/PR creation must be stored against:
- organization and repository IDs;
- pull request target/base branch;
- exact base commit SHA;
- exact candidate patch digest;
- contract base and candidate hashes;
- allowed file list and policy revision;
- approving user and role;
- approval timestamp and expiry.

Any change to the patch, base SHA, repository, target branch, contract hashes or policy revision invalidates approval and requires a new approval.

## 8. Kill switches and revocation

Required controls:
- Global AI disable.
- Per-organization AI disable.
- Per-task-class disable.
- Source-code egress disable.
- Patch generation disable.
- GitHub write disable.
- Per-provider/model disable.
- Per-organization spend/concurrency ceiling.

Kill switches are enforced by backend policy and worker execution, not frontend visibility. Revoking a GitHub installation or AI consent prevents new actions and causes queued work to re-check authorization before execution.

## 9. Failure behavior

- AI provider failure does not block deterministic detection, graph or reports.
- Uncertain dependency mapping blocks autonomous patch creation.
- Missing tests do not imply behavior is safe; report coverage gap.
- Stale base SHA cancels patch application and requires re-analysis.
- Invalid patch path/diff is rejected without attempting execution.
- Failed or missing required CI checks remain failed/incomplete/unverified.
- Failed source fetch is `fetch_failed`/`stale`, never “no change”.

## 10. Release gate

Before enabling any autonomous policy trigger in production, run a shadow mode where the platform produces proposed actions without executing them. Compare decisions to human reviewers, measure precision and false positives, then progressively enable low-risk explanations and planning. Patch application and draft PR creation remain approval-gated in MVP.
