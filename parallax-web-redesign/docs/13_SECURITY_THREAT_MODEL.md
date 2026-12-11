# 13 — Security Threat Model and Privacy Requirements

## 1. Assets

- GitHub App private key and webhook secret.
- User sessions and machine credentials.
- Customer repository identifiers and source references.
- API contract documents and source URLs.
- Migration proposal contents.
- CI/check metadata.
- Tenant data and audit events.
- Model provider credentials.

## 2. Threat actors

- External attacker targeting webhook/API endpoints.
- Malicious repository contributor.
- Malicious contract source or redirected URL.
- Compromised customer GitHub account/installation.
- Cross-tenant authorization bug.
- Insider or compromised cloud credential.
- Prompt injection embedded in repository/spec content.

## 3. Core controls

### Authentication/authorization
- OIDC-compatible web identity provider.
- Secure, HTTP-only, same-site session cookies.
- Organization membership and role enforcement at application service and repository layers.
- Tenant context bound to request/job identity.
- Machine tokens hashed at rest, scoped and revocable.

### GitHub
- GitHub App, minimum permissions.
- Short-lived installation tokens.
- Encrypted private key in managed secrets/KMS.
- HMAC webhook validation using timing-safe comparison.
- Delivery ID deduplication.

### Network / SSRF
- HTTPS-only contract URL source.
- Host allowlist per customer/source configuration.
- Resolve DNS and reject loopback, private, link-local, multicast and cloud metadata ranges.
- Revalidate DNS on connection and redirects.
- Disallow redirects by default; if enabled, revalidate every hop and restrict same approved host.
- Enforce connect/read timeouts, response-size limits, content-type checks and decompression limits.
- Egress firewall in production.

### Repository/source privacy
- Local scans do not upload source by default.
- Cloud receives sanitized report fields only.
- Source snippets sent to AI require explicit feature/organization setting and a documented provider data policy.
- No secrets/environment files in model context.
- Redact paths where not needed in shared dashboard.

### Patch controls
- Schema-validated structured model output.
- Allowlisted paths and patch operations.
- Base commit and preimage checks.
- No shell execution of model-generated content.
- Draft PR only; protected branch and human review maintained.

### Tenant isolation
- `organization_id` on all tenant-owned records.
- Service-layer authorization plus PostgreSQL RLS defense-in-depth.
- Cross-tenant integration tests.
- Tenant context set transaction-locally and cleared on transaction end.

## 4. Security release gates

- Webhook HMAC positive and negative tests.
- Replay/deduplication tests.
- Tenant isolation attack tests for every entity family.
- SSRF tests for private IP, DNS rebinding, redirects and metadata endpoints.
- Secret scan and dependency vulnerability review.
- Prompt injection fixture tests.
- Path traversal and patch-scope tests.
- Token revocation/expiry tests.
- Backup encryption and restore validation.
- Independent security review before general availability.

## 5. Not claimed

No SOC 2, ISO 27001, penetration-test certification, production-grade sandbox isolation, private-cloud capability or public SLA may be claimed until achieved and evidenced. Customer-controlled CI is an architecture boundary, not proof that the customer's runner is secure.
