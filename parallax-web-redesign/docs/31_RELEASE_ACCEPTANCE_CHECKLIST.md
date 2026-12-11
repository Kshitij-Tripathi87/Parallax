# 31 — Release Acceptance Checklist

## Local alpha
- [ ] Clean clone install works on Node 26 LTS.
- [ ] `parallax init` and `doctor` pass.
- [ ] Contract parser dialect matrix is explicit.
- [ ] Canonical hashes deterministic.
- [ ] Every diff rule has positive/negative fixtures.
- [ ] One selected real SDK adapter works on authorized fixture/repo.
- [ ] Compiler API version is recorded.
- [ ] Graph edge provenance validates.
- [ ] Confirmed/probable/uncertain/unsupported policy tests pass.
- [ ] Report JSON validates.
- [ ] CLI exit codes pass.
- [ ] Local mode makes no source upload.

## Hosted MVP
- [ ] Auth and org membership pass.
- [ ] All tenant queries scoped; RLS test matrix passes.
- [ ] GitHub App read-only install passes.
- [ ] Write permission is separate explicit opt-in.
- [ ] Webhook HMAC, replay and idempotency pass.
- [ ] Contract sync safely rejects SSRF attempts.
- [ ] Report ingestion validates org/repo/commit and size.
- [ ] Console routes live backend data and all state variants.
- [ ] Migration proposals are bounded and schema-validated.
- [ ] Patch path/preimage checks pass.
- [ ] Draft PR creation is idempotent and customer-approved.
- [ ] CI results map to exact PR head SHA.
- [ ] Missing required check yields incomplete.
- [ ] Tenant deletion and object retention tests pass.

## Production SaaS
- [ ] Threat model reviewed by independent security reviewer.
- [ ] No critical/high vulnerabilities open.
- [ ] Backup restore drill complete.
- [ ] Key rotation and incident runbooks exercised.
- [ ] Alerts cover dependencies, queue, webhook and source sync.
- [ ] Load/abuse tests completed.
- [ ] SBOM and release provenance generated.
- [ ] Privacy notice, DPA, subprocessor list and terms approved.
- [ ] Support owner/escalation defined.
- [ ] SLO/availability claim based on measured history.
- [ ] Domain/package/trademark clearance completed before public brand launch.
