# 20 — Research and Technology Baseline (10 December 2026)

This section records official technology status used to select the initial stack. Versions must be rechecked when the actual repository is bootstrapped; commit a lockfile and do not use floating `latest` in production.

| Topic | Baseline | Source |
|---|---|---|
| Node.js | 26.x Active LTS as of Oct 28, 2026 | https://github.com/nodejs/Release |
| Next.js | 16.x Active LTS | https://nextjs.org/support-policy |
| React | 19.3 line; resolve compatible patch with Next.js | https://react.dev/blog |
| TypeScript | 7.0.2 stable native compiler; 7.1 RC as of Dec 4 | https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/ and https://devblogs.microsoft.com/typescript/announcing-typescript-7-1-rc/ |
| TypeScript API | TS 7.0 native release does not expose the old programmatic API; use TypeScript 6 compatibility API for analyzer until new API is stable and qualified | https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/ |
| OpenAPI | OAS 3.2.1 published Sep 10, 2026; MVP support matrix must be tested by dialect | https://spec.openapis.org/oas/latest.html |
| pg-boss | PostgreSQL-backed Node.js job queue; provides retries/concurrency/rate policies | https://pgboss.io/introduction |
| GitHub App tokens | Installation tokens expire after one hour; restrict repository/permissions where supported | https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-as-a-github-app-installation |
| GitHub webhook validation | Verify HMAC SHA-256 signature before processing; use timing-safe comparison | https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries |
| GitHub SARIF | Upload requires valid SARIF and repository authentication; file size/feature constraints apply | https://docs.github.com/en/code-security/reference/code-scanning/sarif-files/troubleshoot-sarif-uploads |

## Key technical implication: TypeScript 7

The analyzer must not assume `import * as ts from 'typescript'` exposes the old TypeScript Program/TypeChecker APIs when the dependency resolves to TypeScript 7.0. Use the official TypeScript 6 compatibility package/API as an isolated implementation dependency while using the native TypeScript 7 compiler for CLI project builds only if needed. TypeScript 7.1 introduces a new API surface but remains a release candidate on the plan date. Add ADR-004 and an upgrade spike after stable publication.

## Competitor research requirement

Before finalizing the first use case, perform a hands-on workflow comparison on the same test scenarios across Bump, Speakeasy, Postman, Nango, Renovate and Dependabot. Published capabilities overlap. The proposed gap—consumer application code mapping, provenance, confidence and exact-commit verification—must be validated with actual workflows, not asserted from marketing pages.
