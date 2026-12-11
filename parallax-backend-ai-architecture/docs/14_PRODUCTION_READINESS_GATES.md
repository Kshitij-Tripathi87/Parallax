# 14 — Production Readiness Gates and Release Decision

## 1. Readiness levels

| Level | Description | Permitted claims |
|---|---|---|
| Prototype | Local fixtures, partial engine, non-production auth/data | Internal technical demonstration only |
| Technical alpha | Reproducible analysis on supported SDK fixture and authorized repository | Supported cases only; no general accuracy claims |
| Design-partner pilot | Real customer repo, limited users, controlled access, explicit pilot terms | Pilot capability and measured results only |
| Production SaaS | Security/availability/privacy/operations requirements qualified | Claims limited to the verified scope and published service terms |
| Enterprise production | Additional SSO/SCIM, private networking/deployment, compliance evidence, support and contractual controls | Only controls actually audited and contracted |

A successful local deployment does not qualify production readiness. The same separation applies to any other company projects: never use a local workflow result to claim production isolation, signing custody, or independent worker security unless those gates were actually tested.

## 2. Product readiness

- Supported contract dialect/feature matrix published.
- Supported SDK adapter/version matrix published.
- Unsupported syntax is surfaced, not ignored.
- Change rules have regression fixtures and version.
- Impact confidence thresholds calibrated on labelled cases.
- Source-fetch and stale-state semantics correct.
- Customer can review all evidence underlying a finding.
- CLI report format has schema version and backward compatibility tests.

## 3. AI readiness

- Approved model/provider IDs pinned and evaluated.
- Prompt/schema versions pinned.
- Strict structured outputs validated.
- Evidence ID/path/pointer validation 100%.
- AI cannot change deterministic confidence or verification state.
- Feature policy and data egress permission enforced server-side.
- Budget/quotas/cost accounting operational.
- Provider retention/region/contract controls approved.
- Prompt injection and secret exfiltration tests pass.
- Model provider unavailable does not block deterministic workflows.
- Rollback to prior prompt/model configuration tested.

## 4. Security readiness

- Threat model reviewed and tracked.
- RLS and composite tenant FKs tested with real runtime role.
- Session/CSRF/OIDC secure settings tested.
- GitHub webhook HMAC and delivery replay tests pass.
- GitHub App permissions minimized and documented.
- OIDC report trust binds repo/workflow/ref/SHA/audience.
- SSRF and DNS rebinding protections validated.
- Patch path and file-type protections tested.
- Secret redaction and source-context deny default tested.
- Dependency/container/image scanning and SBOM implemented.
- Secrets manager/KMS rotation procedure tested.
- Penetration test scope and findings closed or risk-accepted.

## 5. Reliability readiness

- DB backup and point-in-time restore tested.
- Object storage version/lifecycle/deletion tested.
- Queue duplicate/retry/dead-letter/redrive tested.
- Graceful shutdown and deployment rollback tested.
- Health/readiness and alerting operational.
- Worker queue age and provider outage dashboards operational.
- Rate limiting/backpressure tested.
- SLO measured with representative traffic; not merely configured.
- Incident response and customer communications runbooks exist.

## 6. Privacy and legal readiness

- Privacy policy and terms disclose source/metadata processing.
- Data processing agreement available where required.
- AI provider/subprocessor list documented.
- Data retention and deletion behavior implemented and tested.
- Cross-region/transfer requirements reviewed for target customers.
- Customer source-context AI opt-in recorded with actor/time/policy version.
- Provider data-control settings verified for production API project.
- No claim that customer code is never sent to a model unless source-context feature is disabled or the selected workflow demonstrates that fact.

## 7. Support and operations readiness

- On-call owner and escalation process assigned.
- Status page and incident communication process established.
- Support access is time-bound and audited.
- Customer data export/deletion workflow available.
- Backup restore contact and KMS key recovery documented.
- Billing/quota support process exists before paid self-service at scale.
- Release changelog and migration notices maintained.

## 8. Release decision template

Every production release records:

- commit SHA;
- container image digests;
- dependency lockfile hash;
- DB migration version;
- API contract version;
- analyzer version;
- SDK adapter versions;
- change-rule version;
- AI provider/model IDs;
- prompt/schema versions;
- eval results;
- security test result;
- restore drill reference;
- SLO/latency summary;
- open risks and approver.

A release is blocked by any unresolved critical security finding, tenant isolation failure, incorrect verification-pass case, patch path escape, source egress policy bypass or unsupported model output being accepted.
