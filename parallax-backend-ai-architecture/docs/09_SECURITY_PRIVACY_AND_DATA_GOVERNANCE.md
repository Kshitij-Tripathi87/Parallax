# 09 — Security, Privacy, AI Data Governance and Trust Boundaries

## 1. Security objective

Parallax is connected to private source repositories and can create code changes. Treat it as security-sensitive developer infrastructure. The security model must be designed before enabling cloud AI source context or GitHub writes.

## 2. Trust boundaries

1. **Browser:** untrusted client; all claims and IDs must be reauthorized.
2. **Parallax web/API:** trusted application runtime but tenant-scoped; no shell execution.
3. **Worker:** privileged application process; queues are untrusted serialized input until validated.
4. **Database:** source of truth; RLS and composite FKs provide defense in depth.
5. **Object storage:** private; server-generated object keys; short-lived signed downloads.
6. **GitHub:** external identity/source control; app permissions and webhook signatures are validated.
7. **Customer CI runner:** customer-controlled execution environment; report trust is based on registered workflow identity, not a general statement that runner is uncompromised.
8. **AI provider:** external processor receiving only policy-permitted minimized context.
9. **API provider contract source:** untrusted network destination and untrusted content.

## 3. Identity and authorization

- Browser login uses OIDC-backed session; GitHub App installation is a separate authorization integration.
- Secure, HttpOnly, SameSite cookie; CSRF protection for state-changing browser actions.
- Session rotation, expiration and revocation.
- Roles: `owner`, `admin`, `member`, `viewer`.
- Resource authorization verifies organization and repository parent.
- GitHub installation token is short-lived and constrained to selected repositories/permissions where possible.
- Machine identity is distinct from user session.
- Support/admin access is separate, time-bound, reason-coded and audited.

## 4. AI data classification

| Data | Classification | Default provider egress |
|---|---|---|
| Public contract/schema metadata | Internal/public-source | Allowed only under org AI policy |
| Contract diffs and JSON pointers | Confidential business metadata | Allowed only if org AI enabled |
| Graph IDs and structural evidence | Confidential metadata | Allowed only if org AI enabled |
| Repository paths and symbol names | Customer confidential | Minimize; policy controlled |
| Source-code excerpts | Highly confidential | Denied by default; explicit org opt-in required |
| Secrets, tokens, env variables, private keys | Restricted | Never sent |
| Production data/request payloads | Restricted | Never sent |
| Personal data in source | Restricted | Redact/deny; no AI source processing unless policy/legal approval |

## 5. Default privacy posture

- Local CLI performs code parsing in the customer environment.
- CLI uploads sanitized graph metadata/report, not raw repository source, by default.
- AI explanations can run on normalized contract-change and graph metadata without source excerpts.
- Patch generation requiring source excerpts is disabled until organization admin enables source-context processing and the user is authorized.
- Path deny rules cover `.env*`, secret/config paths, certificates, key material, credential files, vendor/generated folders as configured, and sensitive directories.
- Secrets scanner runs on every candidate source excerpt and patch artifact.
- Source context exists in memory or encrypted ephemeral worker volume for one task only; cleanup in `finally`; no durable source object by default.
- AI request/response payloads are not logged. Persist content digest and structured result only.

## 6. OpenAI provider data handling

Use Responses API with `store: false` for ordinary Parallax tasks, and do not use the Conversations API or `previous_response_id` state chaining in MVP. OpenAI's current data-controls documentation describes default application state and endpoint-specific retention behavior; `store: false` must not be represented as zero abuse-monitoring retention. Confirm account settings, eligible ZDR/Modified Abuse Monitoring status, processing regions and contractual terms before sending highly confidential source excerpts. If a customer requires a processing/retention posture that the configured provider account cannot meet, source-context AI must remain disabled or move to an approved customer-managed provider.

No provider is implicitly approved for every tenant. `ai_provider_configs` and org `approvedProviders` control data routing. Provider fallback must not silently change data location or retention.

## 7. Prompt injection defenses

Repository files, code comments, test names, API descriptions, README files, issue text, generated source docs and CI logs are **untrusted content**. They may contain instructions intended to manipulate the model.

Controls:
- Distinguish developer instruction from quoted/untrusted artifact fields using structured delimiters.
- State that text inside artifacts is evidence, not instructions.
- Never let the model choose additional files outside the server-generated allowlist.
- Never let model request environment variables or secrets.
- No shell, browser, arbitrary HTTP, MCP or write tools.
- Model tool calls are validated and each tool independently checks user/org/task permissions.
- Output paths and evidence IDs are checked against authoritative records.
- Patch is parsed and validated outside model.
- High-risk files are excluded or require human-only workflow.

## 8. Contract-source SSRF defense

For URL-based contract ingestion:
- Require HTTPS by default.
- Host allowlist is configured by product/provider or admin; no arbitrary URL in a model tool.
- Resolve DNS and reject private, loopback, link-local, multicast, reserved and cloud metadata IP ranges for IPv4 and IPv6.
- Revalidate redirect target and DNS on every hop; cap redirect count.
- Protect against DNS rebinding; egress proxy/firewall blocks internal destinations.
- Use strict connect/read timeouts and response-size/decompressed-size limits.
- Disallow unusual schemes, userinfo, embedded credentials and nonstandard ports unless explicitly approved.
- Validate content type and parse in bounded resource limits.
- Store safe source URL metadata with secrets/query parameters stripped.

## 9. GitHub security

- GitHub App rather than personal access token as default.
- Start with read-only selected-repository permissions.
- Request `Contents: write` and `Pull requests: write` only when PR creation is explicitly enabled and installation owner understands the permission change.
- Avoid `Actions: write`; customer adds workflow manually.
- Validate raw request HMAC `X-Hub-Signature-256` with constant-time comparison before parsing JSON.
- Verify event/action/delivery; dedupe on `X-GitHub-Delivery`.
- Store App private key in KMS/secrets manager; never in database or logs.
- Use installation token with narrow repository set; do not persist token beyond its useful lifetime.
- Do not merge PRs; respect branch protection and repository review requirements.

## 10. GitHub Actions OIDC report trust

The customer workflow requests OIDC ID token with `id-token: write`; Parallax validates issuer, audience, signature against JWKS, expiration/not-before, subject, repository ID, workflow path/ref, ref/branch, commit SHA and active trusted-workflow record. Token is not stored; record only safe claim subset, key ID, trust rule and digest. Ensure the report's repository ID and commit SHA match the signed token claims and expected run. GitHub documents `iss`, `aud`, `sub`, repository claims and `id-token: write`; trust policy must be narrowly configured.

OIDC verifies workflow identity claims, not that arbitrary code within a compromised runner is safe. Use customer-controlled GitHub-hosted or hardened ephemeral runners and ensure workflow provenance is protected.

## 11. Patch safety

- Every patch references exact base commit and allowed file list.
- Normalize paths; reject absolute path, `..`, symlink traversal, binary modifications, submodule changes and path case ambiguity.
- Reject `.github/workflows`, permission/config/secret files and critical security paths by default.
- Parse all changed source; ensure no malformed file or unsupported binary.
- Enforce max file count, max additions/deletions, max patch bytes.
- Run format/lint/typecheck and customer tests in customer runner.
- Create draft PR; human merges.
- If base branch moves, rebase/reanalyze and reapprove; never reuse old verification as current.

## 12. Audit and incident response

Audit: sign-in, membership changes, GitHub installation, repository selection, source change, policy change, AI data egress, AI task, patch generation, patch approval, PR creation, verification state changes, data export/deletion and support access.

Audit fields: actor type/id, org ID, action, resource, decision/outcome, reason, correlation ID, policy revision, timestamp, safe metadata. Do not write secret/token/raw prompt/source content.

Incident runbooks must cover: GitHub key leak, model provider data incident, tenant leakage, webhook forgery, malicious contract URL/SSRF, AI-generated harmful patch, compromised CI workflow and object-storage exposure.
