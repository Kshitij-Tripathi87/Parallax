# 10 — GitHub App, Repository Access and Customer CI

## 1. Integration model

Use a GitHub App, not personal access tokens as the default integration. The App manages selected repositories, receives signed webhooks and obtains short-lived installation tokens. Customer CI executes source analysis and tests in the customer's environment.

## 2. Permission staging

### Read-only install phase
Request only what is required to list selected repositories and read source/PR/check metadata. Final permission set must be confirmed against every REST/GraphQL endpoint used and GitHub's permission matrix.

### PR creation phase
Only when customer enables migration PR creation, request/enable the minimum write permissions needed for branch/commit content and pull request creation. Explain this separately in installation UX. Use installation tokens restricted to selected repository IDs and narrower permissions when supported.

Do not request Actions workflow file write permission unless the product genuinely needs to modify `.github/workflows` files. Preferred initial approach is customer adds a documented workflow manually.

## 3. Webhook handling

1. Capture raw request body.
2. Validate `X-Hub-Signature-256` with HMAC SHA-256 and timing-safe comparison.
3. Validate event and delivery headers.
4. Insert delivery ID into dedup table.
5. Acknowledge only after durable receipt.
6. Enqueue normalized event through outbox/job system.
7. Re-fetch authoritative GitHub state when delivery ordering is uncertain.

Webhook processing must be idempotent. Signature validation must occur before JSON parsing/processing.

## 4. Token lifecycle

- App JWT short-lived and signed with managed private key.
- Installation access tokens short-lived; GitHub documents one-hour expiry.
- Cache encrypted token only until expiry minus safety margin, scoped to installation/repository/permission set.
- Never put tokens into logs, job payloads, AI prompts or report artifacts.
- On installation deletion/revocation, disable all actions and cancel affected jobs.

## 5. Customer Actions workflow

A customer-owned GitHub Actions workflow runs on a controlled event or manual dispatch:
- Checkout repository at explicit commit.
- Install a pinned Parallax CLI release.
- Run `parallax analyze` using committed config and source contracts.
- Run only customer-defined test commands (PARALLAX does not invoke them in cloud).
- Upload a minimized signed report to PARALLAX only when the user configured cloud reporting.
- Optionally request a migration proposal/PR through a customer-approved workflow.

Workflow must pin external actions to full commit SHAs and apply least-privilege `permissions`. Pull-request workflows must not expose secrets to untrusted fork code.

## 6. Pull request rules

- Draft PR by default.
- Dedicated branch prefix `parallax/migration/<stable-id>`.
- Base SHA captured at proposal time.
- Re-check base branch and repository state before writing.
- Allowed file list and patch hash stored.
- Duplicate PR prevented through stable migration idempotency key.
- No automatic merge or deploy.

## 7. Test plan

GitHub sandbox app; installation on test repository; permission matrix; OIDC issuer/audience/sub/repository/workflow/ref/SHA/expiry validation; replay protection; webhook signature positive/negative; duplicate delivery; out-of-order delivery; token expiry; app uninstall; repository selection changes; branch race; PR create failure; check suite/check run update; exact commit SHA association.
