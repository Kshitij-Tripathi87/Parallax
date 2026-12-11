# 15 — Decisions, Assumptions and Open Questions

## 1. Decisions recommended for implementation

| ID | Decision | Status | Reason |
|---|---|---|---|
| D-BE-01 | Fastify modular monolith + separate worker | Recommended | Simple deploy topology, clear module boundaries |
| D-BE-02 | PostgreSQL 18 as system of record | Recommended | Relational integrity, JSON, RLS, mature managed services |
| D-BE-03 | pg-boss for jobs, transactional outbox for publish | Recommended | Keeps job plane in Postgres initially |
| D-BE-04 | Drizzle plus explicit SQL for RLS/critical constraints | Recommended | Typed schema while preserving DB-level guarantees |
| D-BE-05 | REST + SSE, not WebSocket | Recommended | UI only needs invalidation/progress events |
| D-BE-06 | OIDC session identity; GitHub App separate | Required | Avoid conflating login and repository authorization |
| D-AI-01 | OpenAI Responses API first provider | Recommended | Current provider API supports structured output and function tools |
| D-AI-02 | Model/provider abstraction and versioned config | Required | Avoid hard-coded provider/model and enable controlled migration |
| D-AI-03 | AI explanations/plans/patch proposals are separate tasks | Required | Different risk and budget classes |
| D-AI-04 | Strict structured outputs + evidence ID validation | Required | Prevent unsupported claims from entering system state |
| D-AI-05 | No model shell or GitHub write tools in MVP | Required | Keep model authority bounded |
| D-AI-06 | Explicit source-context egress opt-in | Required | Customer source confidentiality |
| D-AI-07 | `store:false`; no provider conversation state in MVP | Recommended | Parallax owns task/workflow state |
| D-AI-08 | Promptfoo + own golden corpus | Recommended | Continuous task-specific evaluation |
| D-OPS-01 | AWS ECS/RDS/S3 reference deployment, no Kubernetes | Proposed | Managed containers and small operational surface |
| D-OPS-02 | One region first | Proposed | Reduce complexity; region chosen after customer needs |

## 2. Decisions required in Stage 0

1. **Authentication provider:** choose managed OIDC/login provider; specify supported login (GitHub OAuth/email/enterprise OIDC), cost and data region. Keep Parallax membership/role authorization in Parallax DB.
2. **Cloud/region:** confirm customer geography and data residency before deploying production account.
3. **Object storage:** S3 or equivalent; choose retention/lifecycle and customer encryption-key needs.
4. **AI project and terms:** verify model access, project-level retention settings, regional processing options, DPA and ZDR/Modified Abuse Monitoring eligibility.
5. **First SDK adapter:** select using real design-partner repositories, not assumed Stripe/HubSpot priority.
6. **GitHub App permission staging:** decide when to request write permissions; default read-only.
7. **Data egress:** whether initial pilot allows selected source-code excerpts to be sent to approved AI provider; default remains off.
8. **Repository workflow:** customer-owned workflow path/ref and OIDC trust registration.
9. **Tenant support access:** whether internal support personnel can access metadata only or time-bound source diagnostics with explicit customer approval.
10. **Retention terms:** default and enterprise overrides.

## 3. Product assumptions to validate

- Target companies experience repeated upstream changes often enough to justify a recurring subscription.
- They publish or can provide reliable specifications for selected dependencies.
- They are willing to install a least-privilege GitHub App.
- They can run Parallax CLI in their existing CI.
- They have relevant tests for some affected behaviors.
- They will accept draft PR automation but retain human merge authority.
- Their code mapping can be made sufficiently precise through SDK-specific adapters.

## 4. Explicit non-decisions

- No final price or plan quotas.
- No public production SLA until measured.
- No automatic merge.
- No support promise for every OpenAPI dialect/provider/SDK.
- No default cross-tenant model result reuse.
- No custom model training/fine-tuning.
- No universal MCP/agent-tool analysis before API workflow is validated.
- No Parallax-hosted arbitrary code runner or Firecracker/KVM requirement for MVP.

## 5. Change-control rule

Any change to a listed decision must create/update an ADR and update: system architecture, file manifest, API/data contract, threat model, tests and implementation backlog. Do not silently drift the architecture through code-only changes.
