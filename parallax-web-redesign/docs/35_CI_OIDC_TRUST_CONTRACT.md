# 35 — GitHub Actions OIDC Trust and Analysis Report Ingestion Contract

**Status:** Proposed. Implement only after a minimal proof against a dedicated GitHub test repository.

## 1. Goal

Allow a customer-controlled GitHub Actions workflow to submit a minimized PARALLAX analysis report without storing a long-lived PARALLAX bearer token in repository secrets.

The workflow requests a GitHub Actions OIDC ID token for a PARALLAX-specific audience and sends it to `POST /v1/organizations/{orgId}/analysis-reports` as a bearer token. The API validates the token and the pre-registered workflow trust before accepting the report.

## 2. Required pre-registration

A trusted workflow record binds:

- PARALLAX organization ID;
- GitHub numeric repository ID (not only a mutable repository name);
- GitHub owner/repository for display;
- permitted workflow path;
- permitted ref/ref pattern, if enabled;
- expected OIDC audience;
- optional reusable workflow identity (`job_workflow_ref`) when customer uses a reusable workflow;
- active/revoked state and creation audit event.

The trust record must be created by an authorized organization admin. Changing trusted workflow identity is a security-sensitive audited operation.

## 3. Token validation

Validate signature using the GitHub Actions OIDC issuer's current signing keys and verify at minimum:

- `iss` is the expected GitHub Actions issuer;
- `aud` exactly matches the organization/repository trust audience;
- `exp`, `nbf` and `iat` are valid with limited clock skew;
- `repository_id` matches the registered repository;
- `repository` matches display metadata but is not the stable identity;
- `workflow_ref` matches the allowed workflow path/ref;
- `ref` is allowed by the trust rule;
- `sha` matches the report's analyzed commit SHA;
- `sub` matches the configured subject policy;
- optional `job_workflow_ref` matches the approved reusable workflow when applicable.

Reject missing, ambiguous or unexpected claims. Do not accept an arbitrary user-supplied repository ID as proof; it must match the signed token and registered trust record.

## 4. Report binding

The report must include:

- `schemaVersion`;
- unique `reportId`;
- `repositoryId` (GitHub numeric ID) and repository URL/display name;
- exact `commitSha`;
- base and candidate contract hashes/versions;
- analyzer version;
- compiler API version;
- SDK adapter ID/version;
- rule registry version;
- evidence graph nodes/edges or a bounded report artifact;
- per-impact confidence, evidence IDs and limitations;
- report digest.

API associates the report only with the registered PARALLAX repository and approved workflow. The report SHA must be calculated server-side after canonical request validation. An artifact URL supplied in the report is never fetched blindly.

## 5. Replay and idempotency

- Token validity/expiry is checked on every request.
- `reportId` plus repository ID plus commit SHA plus content digest forms a stable replay/idempotency key.
- Same key/same digest returns the prior receipt.
- Same key/different digest returns `IDEMPOTENCY_CONFLICT`.
- OIDC token is not persisted; record safe claim subset, token key ID and validation result only.
- Do not log the bearer token or raw JWT claims wholesale.

## 6. Workflow permissions

The customer workflow sets only:

```yaml
permissions:
  contents: read
  id-token: write
```

Do not grant `contents: write` to an analysis-only workflow. PR creation is a separate, explicitly authorized integration stage and must use a short-lived GitHub App installation token through the server-side broker or a separately approved workflow. Fork-originated untrusted code must not receive secrets.

## 7. Failure cases

- Invalid issuer/signature/audience: `AUTH_REQUIRED` or dedicated `CI_IDENTITY_INVALID`.
- Workflow/repository not registered: `ACCESS_DENIED`.
- Expired token: `AUTH_REQUIRED`.
- Commit mismatch: `REPORT_PROVENANCE_MISMATCH`.
- Report schema unsupported: `VALIDATION_FAILED` / `ANALYSIS_INCOMPLETE`.
- Replay with same digest: return existing receipt.
- Replay key with different digest: `IDEMPOTENCY_CONFLICT`.

## 8. Required tests

Positive token; invalid signature; unknown key ID/key rotation; wrong issuer; wrong audience; expired token; future `nbf`; repository ID mismatch; renamed repository; workflow path mismatch; disallowed ref; subject mismatch; wrong commit SHA; missing claim; reusable workflow mismatch; inactive trust; duplicate report; conflicting duplicate; oversized report; malformed JSON; no static token stored in repository secrets.
