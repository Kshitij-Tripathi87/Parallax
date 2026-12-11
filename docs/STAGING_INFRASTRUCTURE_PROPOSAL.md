# PARALLAX staging infrastructure proposal

**Prepared 11 December 2026. Approval pending.** The current provisioning budget is **$0**. This proposal requires explicit approval for a hosting project, spending, a DNS name, a human identity provider and an OpenAI API project before deployment. `WS-01-T01` stays queued until both live checks pass.

## Hosting and sizing

Propose one Google Compute Engine `e2-standard-2` Linux VM in **Mumbai (`asia-south1`)**. Mumbai is a first choice for the initial India-based operating window, subject to region and data-egress approval. Use 2 vCPUs, 8 GiB RAM, 40 GiB of balanced persistent disk, and one external IPv4 address. This sizing is an estimate for a small, time-boxed QA environment.

Run the Next.js console, Fastify API, worker, and PostgreSQL 18 with Docker Compose. Keep PostgreSQL and the API and console container ports private. Terminate HTTPS at a reverse proxy such as Caddy. Route `/v1/*` to the API and everything else to the console on the same origin. Keep console-to-API traffic within the trusted network. The host-specific boundary is VM, networking and secret retrieval. The Compose services, SQL migrations, grants, and application settings stay portable. The deployment is single-zone and intended for disposable staging data. [Caddy automatic HTTPS](https://caddyserver.com/docs/automatic-https)

## Estimated monthly cost

USD at 730 hours of continuous use, checked 11 December 2026. Reprice in the approved account before provisioning. This estimate assumes a standard on-demand VM, one IPv4 address, no load balancer or managed database, and low QA traffic.

| Item | Estimate | Basis |
| --- | ---: | --- |
| Compute | $58.75 | Mumbai published estimate of $59.95 including 10 GiB of boot disk at $1.20. Disk is broken out below. [Mumbai VM price comparison](https://vmprices.com/gcp/asia-south1/) |
| Persistent storage | $4.80 | 40 GiB balanced persistent disk at an estimated $0.12/GiB-month. Verify the Mumbai storage SKU before approval. [Disk pricing](https://cloud.google.com/compute/disks-image-pricing) |
| External IPv4 | $3.65 | One in-use IPv4 address at $0.005/hour. [Network pricing](https://cloud.google.com/vpc/network-pricing) |
| Managed secrets | $0–$0.36 | Up to six active, single-location versions at $0.06/version if the billing account's free allocation is already used. Assumes low access volume and no overlap from rotation. [Secret Manager pricing](https://cloud.google.com/secret-manager/pricing) |
| Snapshot, logs and egress allowance | $5.00 | Planning allowance for small QA use. Requote or omit storage and logging beyond the approved retention window. |
| OpenAI API test allowance | $0.53 | Example with 100 requests, 4,000 input tokens and 512 billed output tokens per request on GPT-5.4 mini, using $0.75/$4.50 per million tokens. No model is enabled by this proposal. [Model pricing](https://developers.openai.com/api/docs/models/gpt-5.4-mini) |
| **Estimated total** | **$72.73–$73.09** | Round to **about $75/month** for planning. |

The estimate excludes taxes, domain registration, human identity provider fees, and data-residency surcharges. Price the identity provider after selection. Propose a 72-hour validation window and teardown unless the owner approves an extension. Set a project budget and alerts, restrict resource creation permissions, and assign a named person to check billing and remove resources at expiry. Resources can continue incurring charges after a budget alert. [Google Cloud budget behavior](https://docs.cloud.google.com/billing/docs/how-to/budgets)

## DNS, TLS and human sign-in

- Use `<approved-staging-host>` as a placeholder. The DNS owner must approve the zone and an `A` record to the reserved address. Add IPv6 DNS only with a corresponding reachable IPv6 service. Configure the firewall for HTTPS and the chosen certificate challenge, with administrative access limited to approved operators. PostgreSQL stays off the public interface.
- The human console provider remains undecided. Select a separate OIDC issuer and confidential client with exact callback `https://<approved-staging-host>/v1/auth/callback`. Obtain issuer metadata and public JWKS via trusted HTTPS discovery. Use a staging-only application, explicit test-user access, PKCE, state, nonce, and the existing opaque secure cookie. Bind an invited user's exact issuer and subject to the staging tenant and repository grant.
- Preserve one HTTPS origin for the console and API. Keep credentials, authorization codes, cookies, and raw evidence out of request logs and acceptance artifacts. [Current sign-in configuration](45_HOSTED_EVIDENCE_VALIDATION.md)

## CI workload identity

The proposed issuer is `https://token.actions.githubusercontent.com` with audience `urn:parallax:staging:report-ingestion`. Use short-lived GitHub-issued workload tokens. Give `id-token: write` only to the approved evidence-submission job. Human console sessions use their separate issuer and client. [GitHub OIDC reference](https://docs.github.com/en/actions/reference/security/oidc) · [Issuer discovery](https://token.actions.githubusercontent.com/.well-known/openid-configuration)

| Repository attribute | Observed value |
| --- | --- |
| Repository | `Kshitij-Tripathi87/Parallax` |
| Immutable owner ID | `219894944` |
| Immutable repository ID | `1492182550` |
| Created | 11 December 2026 |
| Default branch and subject template | `main`, default template enabled, custom claim keys unset |
| Git object format | SHA-256 |

The repository was created after the July 15 rollout date. For a branch job without an environment, the expected default subject is `repo:Kshitij-Tripathi87@219894944/Parallax@1492182550:ref:refs/heads/main`. A job assigned to the `staging` environment uses the environment context in its subject. Confirm the actual claim format in the authorized job before pinning the subject. Pin exact issuer, audience, subject, workflow path/ref and workflow SHA. Match owner and repository IDs, immutable commit, run and attempt. Validate expiry and signature and keep the existing replay protections. Record only the approved claim metadata and outcome, with no bearer token exposure. [Immutable subject and event rules](https://docs.github.com/en/actions/reference/security/oidc#immutable-subject-claims)

This repo's observed Git commit IDs are 64 characters. The local compatibility change supports both full formats in the [OIDC verifier](../apps/api/src/oidc.ts), [database migration](../parallax-web-redesign/packages/db/migrations/0011_git_object_ids.sql) and exact-commit verification. Inspect the actual SHA claims of the authorized job and apply the migration before attempting live report ingestion.

## Gateway and secrets

- Propose OpenAI Responses behind the existing explanation-provider interface. The [local adapter](../apps/worker/src/provider.ts) translates the Responses envelope into `{ "evidenceIds": [...] }` for server validation. It has been exercised with mocked HTTP responses. Activation and live gateway verification still depend on an approved project, model and key. [Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create)
- Feed the adapter only the existing minimized evidence packet. Require structured evidence-ID output, validate IDs against the packet on the server, and reject invalid, incomplete or refused responses. Set `store: false`, allow a single approved model, and use no tools or source excerpts. Keep explanations unavailable when disabled or over budget, with deterministic evidence still available. [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=responses)
- Leave `PARALLAX_AI_ENABLED` off on both services, keep the tenant's `aiEnabled` policy off, and omit gateway credentials from the worker during local development. Both the service switch and tenant consent are required for an approved activation. Before enabling the QA tenant, approve retention and egress, set request and usage limits, and measure live latency against the existing explanation timeout. Restrict the dedicated staging project and key to the approved model. Configure spend enforcement where available, and bound requests and tokens locally because provider enforcement can lag. [OpenAI project limits](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform)
- Use Secret Manager if the hosting proposal is approved. Give a dedicated VM service account access to the named staging secrets only. Retrieve through short-lived workload credentials on the host and mount the required secrets into each service at runtime. Keep containers away from the VM metadata credentials. Separate migration credentials, API and worker database credentials, OIDC client secret and state key, and the staged OpenAI key. GitHub issues CI tokens at runtime. Issuer signing keys stay with the issuer. Keep local-only credentials in ignored files or the operator's secret store. [Secret Manager authentication](https://docs.cloud.google.com/secret-manager/docs/authentication)

## Execution and evidence after approval

1. Approve the project, region, DNS control, provider choice, spending and teardown window. In the approved project, isolate staging networking and credentials. Deploy the exact reviewed commit, migrate a fresh PostgreSQL database, grant separate non-owner API and worker roles, and initialize the queue. Verify the restricted runtime roles and HTTPS health endpoints before adding access.
2. Authorize one staging test repository and change. Register the CI trust only after checking its actual claims and full-commit compatibility. Build and finalize the graph through the approved ingestion and review path. Attach one test user through the human issuer and a repository grant. Enable explanations only for that QA tenant after the provider and safety checks above pass.
3. **Live sign-in.** In a fresh browser context, start sign-in from the staging console. Verify redirection to the approved issuer, a completed callback, a secure session, and an authenticated read of the seeded change. Record the issuer, tested origin, commit, timestamp and result without secret values.
4. **Live explanation.** On the same test change, request an explanation once through the authenticated staging API and follow the job to `completed`. Check that the generated result binds to the expected assessment digest and cites only allowed evidence. Confirm one real gateway request using its redacted request reference, model and usage. Retain the job ID, outcome and qualification evidence.
5. Start `WS-01-T01` only after both results are saved as passing. [Passing baseline CI](https://github.com/Kshitij-Tripathi87/Parallax/actions/runs/48715499588)

## Teardown

1. Disable new explanation and ingestion jobs, allow the one approved test to finish or cancel it, and revoke the staging OpenAI key and OIDC client authorization. Remove the staging CI workflow trust and credentials, and invalidate staging sessions.
2. Keep the redacted qualification record. Export staging data only if its approved retention policy calls for it. Remove the staging DNS records and shut down the Compose stack.
3. In the approved project, inventory and remove staging VMs, disks, snapshots, reserved IPs, firewall rules, temporary artifacts, secret versions, and staging-specific IAM grants. Verify the resource inventory and billing after usage records settle. Follow DNS TTL expiry and keep unrelated accounts and shared resources in place.

## Local development

Keep [the existing Compose file](../infra/compose.yaml) as the provider-neutral local PostgreSQL baseline. It requires a local password and binds PostgreSQL to loopback. The API, worker and console can run as workspace processes using the existing [local configuration](45_HOSTED_EVIDENCE_VALIDATION.md). No live issuer or gateway is required to continue local development. The Compose YAML was checked statically. Docker was unavailable in this session, so this proposal carries no new container-run result.
