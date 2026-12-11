# PARALLAX Backend/AI Architecture Pack v1.0 — contents and qualification

## Contents
- 23 numbered backend/AI specification documents plus a historical API addendum.
- One consolidated 3,188-line master specification.
- Canonical OpenAPI 3.1 API contract: 67 operations across 58 paths.
- Five strict AI task schemas and one domain-event schema.
- Four architecture diagrams.
- Versioned prompt examples, Responses API pseudocode and model routing example.
- PostgreSQL RLS pattern and GitHub Actions OIDC example.
- Promptfoo smoke configuration and six synthetic seed evaluation cases.
- Six operational incident runbooks plus runbook index.
- Environment variable/secret inventory and safe example environment file.
- File-by-file backend/AI manifest and first sprint implementation handoff.
- Static validation script.

## Validated in this packaging pass
- OpenAPI YAML parse.
- 67 unique operation IDs across 58 paths.
- All OpenAPI internal references resolve.
- All path template parameters are declared.
- Six JSON schemas pass JSON Schema Draft 2020-12 meta-validation.
- Promptfoo/model-routing YAML parses.
- Static contract validator passes in both standalone and integrated workspaces.
- ZIP integrity test passes after packaging.

## Not validated
- No Fastify API/worker source implementation is present.
- No PostgreSQL migration was applied to a live PostgreSQL instance.
- No live OpenAI request or model eval was run.
- No GitHub App installation, OIDC end-to-end workflow or PR creation was run.
- No full Next.js production build was performed in this pass.
- No penetration test, load test, restore drill or production deployment was performed.
- 26 response operations are explicitly marked with `x-parallax-response-schema-status: draft-generic-envelope`; those generic read/write response envelopes must be replaced with route-specific DTO schemas before production release.

This pack is a detailed implementation specification, not an implementation or production-readiness attestation.
