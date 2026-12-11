# 01 — Product Charter

## 1. Problem

A software company consumes third-party APIs through SDKs, generated clients or custom HTTP code. The provider changes its contract or deprecates behavior. Consumer engineers must discover the change, identify application references, estimate impact, develop a migration and determine whether relevant behavior still works.

Existing products cover parts of API specification lifecycle, SDK generation, package updates and API testing. PARALLAX's hypothesis is that consumer-side evidence-backed mapping and verified adaptation can deliver additional value. This is a hypothesis to prove, not a competitor-gap fact.

## 2. Ideal customer profile

Initial ICP hypothesis:
- B2B SaaS or AI software company.
- Maintains external API integrations as part of its product.
- TypeScript/Node.js application.
- GitHub repositories and automated CI.
- Recent API/SDK migration or repeated integration maintenance.
- Technical champion able to install a GitHub App or run a local CLI.

Buyer: CTO / VP Engineering. Champion: Staff Engineer, Platform Engineer or Integrations Engineer. Do not target an enterprise procurement-heavy deployment first unless a design partner supplies a funded use case.

## 3. Jobs to be done

### Developer
- Compare old and new supported API contracts.
- Understand which SDK operations and application symbols are affected.
- See why each mapping exists.
- Know which relevant tests exist and what is not covered.
- Obtain a bounded migration proposal.
- See exactly what CI tested.

### Platform lead
- Inventory monitored external contracts and repositories.
- Apply consistent risk and approval rules.
- Find unresolved changes and stale sources.
- Track migration lifecycle across repositories.

### CTO
- Reduce avoidable integration maintenance.
- Understand dependency exposure and unresolved risk.
- Measure actual time saved.
- Avoid untrusted autonomous repository modification.

## 4. Product principles

1. Evidence before inference.
2. Deterministic rules for contract changes.
3. Explicit confidence and uncertainty.
4. No AI confidence inflation.
5. Local analysis is local by default.
6. No customer code execution in PARALLAX shared infrastructure.
7. Human approval before merge and deployment.
8. Verification binds to the exact tested commit SHA.
9. Unsupported is a valid result.
10. Failed, incomplete, not-run and passed are distinct states.

## 5. North Star

**Verified upstream changes resolved through customer-accepted migration pull requests.** This metric is only meaningful after customers use the full workflow. It must not be inflated by counting generated but unaccepted PRs.

## 6. MVP success hypotheses

- A real design partner can connect one repository and one API contract source.
- The CLI identifies supported structural change classes reproducibly.
- The chosen SDK adapter maps API operations to actual source symbols with measurable precision.
- Every graph edge explains its provenance.
- The product distinguishes confirmed, probable, uncertain and unsupported relationships.
- A bounded migration can produce a draft PR.
- Customer CI status is attached to the exact commit tested.
- At least one pilot customer pays and returns to use the product.

## 7. Non-goals

- Universal API provider coverage.
- Full arbitrary TypeScript/JavaScript semantic understanding.
- Universal SDK migration.
- Custom foundation model or fine-tuning service.
- Multi-agent orchestration.
- General-purpose integration platform.
- Shared-host arbitrary code execution.
- Auto-merge, auto-deploy or direct protected-branch writes.
- Graph DB, vector DB, Kafka, Redis or Kubernetes without a demonstrated need.
