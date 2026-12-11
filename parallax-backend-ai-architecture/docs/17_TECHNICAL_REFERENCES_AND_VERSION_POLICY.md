# 17 — Technical References and Version Policy

**Research snapshot:** 10 December 2026. Revalidate all versions, model IDs, pricing and provider terms when implementation begins and before production release.

## 1. Backend framework

### Fastify

Use Fastify v5 line, with exact current patch pinned in lockfile. Fastify's plugin encapsulation provides boundaries for auth, decorators, hooks and routes. Use JSON Schema validation/serialization for route DTOs. Treat schemas as application code; never register arbitrary user-supplied schemas with the route validator because Fastify's validation/serialization tooling compiles schema functions.

References:
- https://fastify.dev/docs/latest/Reference/Encapsulation/
- https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/
- https://fastify.dev/docs/latest/Guides/Getting-Started/

### PostgreSQL and pg-boss

Use PostgreSQL 18 as the initial managed database compatibility target. PostgreSQL 19 is newly released in the research window; do not upgrade to the newest major solely because it exists. Use a supported major with the selected driver, Drizzle and pg-boss matrix validated. pg-boss supports PostgreSQL-backed workers, transaction integration, retry/backoff, scheduling, concurrency and job workflows; verify the chosen version's documented guarantees and keep handlers idempotent.

References:
- https://www.postgresql.org/support/versioning/
- https://www.postgresql.org/docs/18/ddl-rowsecurity.html
- https://github.com/timgit/pg-boss
- https://github.com/timgit/pg-boss/blob/master/docs/index.md

## 2. Next.js and frontend data fetching

Use the existing Next.js app and dual-theme components. For Server Components, fetch from the backend through an internal typed client rather than calling the same app's own Route Handler. Client components use a typed query layer for interactive/frequently refreshed data. Be intentional about tenant-specific caching; do not use a shared cache for organization responses.

References:
- https://nextjs.org/docs/app/guides/backend-for-frontend
- https://nextjs.org/docs/app/guides/production-checklist
- https://nextjs.org/docs/app/guides/deploying-to-platforms

## 3. OpenAI integration

Use Responses API for new provider integration work. Use strict Structured Outputs for JSON contracts and function calling only for narrow app-owned tools. Responses API uses typed output items; parse refusals/incomplete states rather than assuming a text result exists. Keep Parallax orchestration and state in Parallax; do not depend on provider-side stateful conversation for MVP.

References:
- https://developers.openai.com/api/docs/guides/migrate-to-responses
- https://developers.openai.com/api/docs/guides/structured-outputs
- https://developers.openai.com/api/docs/guides/function-calling
- https://developers.openai.com/api/docs/guides/reasoning-best-practices

## 4. Model selection

Current model-selection documentation recommends GPT-6.2 Sol for everyday work and GPT-6.2 Astra for demanding professional/reasoning/coding tasks. Use them as starting candidates only. Pin model IDs in config, record exact model ID in every task, and evaluate on the Parallax gold dataset before enabling a route. Verify account access, model capabilities, regional processing, token limits and pricing.

References:
- https://developers.openai.com/api/docs/guides/deployment-checklist
- https://developers.openai.com/api/docs/guides/latest-model
- https://developers.openai.com/api/docs/guides/model-selection
- https://developers.openai.com/api/docs/models/gpt-6.2-astra
- https://developers.openai.com/api/docs/models

## 5. Data controls and prompt caching

Set `store: false` for Responses API requests unless a separate reviewed requirement exists. This does not automatically mean zero abuse-monitoring retention. The provider data-control page describes endpoint-specific application state and eligibility; confirm ZDR/Modified Abuse Monitoring and contractual terms for the actual provider project before source excerpts are sent. Prompt caching is a performance/cost optimization; it is not a tenant boundary, data deletion control or guaranteed cache hit.

References:
- https://developers.openai.com/api/docs/guides/your-data
- https://developers.openai.com/api/docs/guides/prompt-caching

## 6. AI evaluation

Use task-specific evaluations and human-reviewed examples. Current OpenAI evaluation guidance recommends representative cases, logging, automated scoring and human calibration. As of the current documentation, the OpenAI Evals API/dashboard shut down on 30 November 2026; do not base the Parallax evaluation pipeline on that retired service. Use repository-owned datasets and a tool such as Promptfoo plus custom deterministic graders.

References:
- https://developers.openai.com/api/docs/guides/evaluation-best-practices
- https://developers.openai.com/api/docs/guides/evals
- https://www.promptfoo.dev/docs/

## 7. GitHub integration

Use GitHub App installation tokens, scoped permissions, signed webhook delivery and GitHub Actions OIDC for report upload. Validate the actual required permissions against every GitHub REST/GraphQL operation used. OIDC token trust should bind issuer, audience, subject, repository ID, workflow identity and allowed ref/commit claims.

References:
- https://docs.github.com/en/apps/creating-github-apps/writing-code-for-a-github-app/building-a-github-app-that-responds-to-webhook-events
- https://docs.github.com/en/actions/reference/security/oidc
- https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments

## 8. Version pinning policy

- Exact lockfile for all applications and packages.
- Runtime major version fixed per release; use `.nvmrc`/`.node-version` and `engines`.
- Critical libraries (Fastify, Drizzle, pg-boss, OpenAI SDK, TypeScript, Next.js) updated via dedicated PR.
- CI runs contract/integration/eval regression on dependency updates.
- Model IDs and prompts versioned separately from package versions.
- Database migration and analyzer/adapter versions are persisted in analysis records.
- No floating `latest` in production container base image or dependency references.
- SBOM and dependency vulnerability scan attached to release.
