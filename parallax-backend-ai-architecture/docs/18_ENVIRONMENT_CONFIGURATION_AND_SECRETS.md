# 18 — Environment Configuration and Secret Inventory

All configuration is parsed and validated at process startup. No secret may be committed, placed in frontend `NEXT_PUBLIC_*`, or written into DB JSON as plaintext. `.env.example` contains names/descriptions only.

## 1. Shared runtime

| Variable | Required | Purpose | Secret? |
|---|---|---|---|
| `NODE_ENV` | Yes | development/test/production | No |
| `PARALLAX_ENV` | Yes | environment identity | No |
| `PARALLAX_REGION` | Yes | deployment region label | No |
| `LOG_LEVEL` | Yes | structured log threshold | No |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Production | telemetry endpoint | Usually no |
| `OTEL_EXPORTER_OTLP_HEADERS` | If required | telemetry auth | Yes |
| `PUBLIC_APP_URL` | Yes | console origin | No |
| `PUBLIC_API_URL` | Yes | API origin | No |
| `CORS_ALLOWED_ORIGINS` | Yes | explicit browser origins | No |
| `REQUEST_BODY_LIMIT_BYTES` | Yes | API body cap | No |

## 2. Database and queue

| Variable | Required | Purpose | Secret? |
|---|---|---|---|
| `DATABASE_URL` | Yes | runtime least-privilege DB connection | Yes |
| `DATABASE_MIGRATION_URL` | Release only | DDL migration role connection | Yes |
| `DATABASE_POOL_MAX` | Yes | pool maximum | No |
| `DATABASE_POOL_IDLE_TIMEOUT_MS` | Yes | pool idle setting | No |
| `DATABASE_STATEMENT_TIMEOUT_MS` | Yes | statement timeout | No |
| `PGBOSS_SCHEMA` | Yes | pg-boss schema | No |
| `PGBOSS_CONCURRENCY_*` | Yes | queue-specific concurrency | No |

Runtime API/worker role must not be DB owner, superuser or BYPASSRLS. Migration URL is absent from API/worker production runtime.

## 3. Identity/session

| Variable | Required | Purpose | Secret? |
|---|---|---|---|
| `AUTH_ISSUER_URL` | Yes | OIDC issuer | No |
| `AUTH_CLIENT_ID` | Yes | OIDC client identifier | No |
| `AUTH_CLIENT_SECRET` | Yes | OIDC confidential client secret | Yes |
| `AUTH_REDIRECT_URI` | Yes | callback URL | No |
| `SESSION_ENCRYPTION_KEY_REF` | Yes | KMS/secret reference for session signing/encryption | Reference only |
| `SESSION_COOKIE_NAME` | Yes | cookie name | No |
| `SESSION_TTL_SECONDS` | Yes | maximum session lifetime | No |
| `CSRF_SECRET_REF` | Yes | CSRF secret reference | Reference only |

The actual OIDC provider choice is a Stage 0 decision. Do not implement password storage as a shortcut. GitHub OAuth login and GitHub App installation are separate flows.

## 4. GitHub App

| Variable | Required | Purpose | Secret? |
|---|---|---|---|
| `GITHUB_APP_ID` | Yes | App identifier | No |
| `GITHUB_CLIENT_ID` | If OAuth callback | App client ID | No |
| `GITHUB_CLIENT_SECRET_REF` | If OAuth callback | OAuth secret reference | Reference only |
| `GITHUB_APP_PRIVATE_KEY_REF` | Yes | KMS/Secrets Manager reference | Reference only |
| `GITHUB_WEBHOOK_SECRET_REF` | Yes | HMAC secret reference | Reference only |
| `GITHUB_APP_SLUG` | Yes | App slug | No |
| `GITHUB_WEBHOOK_PATH` | Yes | webhook path | No |
| `GITHUB_API_BASE_URL` | Yes | public GitHub API base | No |

Private key and webhook secret are fetched from secret manager at runtime and never logged. Rotation procedure is documented and tested.

## 5. Object storage

| Variable | Required | Purpose | Secret? |
|---|---|---|---|
| `OBJECT_STORAGE_PROVIDER` | Yes | s3-compatible provider | No |
| `OBJECT_STORAGE_BUCKET` | Yes | private bucket | No |
| `OBJECT_STORAGE_REGION` | Yes | bucket region | No |
| `OBJECT_STORAGE_ENDPOINT` | If compatible provider | endpoint | No |
| `OBJECT_STORAGE_KMS_KEY_REF` | Yes | encryption key reference | Reference only |
| `OBJECT_STORAGE_ROLE_ARN` | AWS | workload role | No |

Prefer workload identity over static access keys. Bucket public access blocked; lifecycle policies tested.

## 6. AI provider

| Variable | Required | Purpose | Secret? |
|---|---|---|---|
| `AI_PROVIDER_DEFAULT` | Yes | selected default provider | No |
| `OPENAI_API_KEY_REF` | AI enabled | secret manager reference | Reference only |
| `OPENAI_PROJECT_ID` | AI enabled | provider project | No |
| `OPENAI_BASE_URL` | Optional | enterprise proxy/approved endpoint | No |
| `AI_MODEL_CHANGE_EXPLANATION` | AI enabled | exact model ID | No |
| `AI_MODEL_MIGRATION_PLAN` | AI enabled | exact model ID | No |
| `AI_MODEL_PATCH_PROPOSAL` | AI enabled | exact model ID | No |
| `AI_PROVIDER_STORE` | Yes | must be `false` for MVP workflow | No |
| `AI_TASK_TIMEOUT_MS` | Yes | task timeout | No |
| `AI_ORG_DEFAULT_MONTHLY_BUDGET` | Yes | initial budget cap | No |
| `AI_MAX_CONCURRENCY` | Yes | provider concurrency | No |

Do not store AI API key in `ai_provider_configs` plaintext. Store a secret reference or envelope-encrypted credential with KMS. Per-org BYOK is a later controlled feature.

## 7. OIDC report ingestion

| Variable | Required | Purpose |
|---|---|---|
| `PARALLAX_CI_OIDC_ISSUER` | Yes | expected GitHub issuer |
| `PARALLAX_CI_OIDC_AUDIENCE` | Yes | exact audience |
| `PARALLAX_CI_JWKS_URL` | Yes | official JWKS discovery/cache |
| `PARALLAX_CI_MAX_TOKEN_AGE_SECONDS` | Yes | freshness cap |
| `PARALLAX_REPORT_MAX_BYTES` | Yes | payload limit |
| `PARALLAX_REPORT_SCHEMA_VERSIONS` | Yes | allowlisted report versions |

Never accept unsigned report upload or a static bearer secret as the default trust method.

## 8. Feature flags

Feature flags are server-side and tenant-scoped:
- `FEATURE_AI_EXPLANATION`
- `FEATURE_AI_EVIDENCE_QA`
- `FEATURE_AI_MIGRATION_PLAN`
- `FEATURE_AI_PATCH_PROPOSAL`
- `FEATURE_GITHUB_PR_WRITE`
- `FEATURE_SSE_EVENTS`
- `FEATURE_PROVIDER_URL_FETCH`

A flag does not override authorization/policy. Every action still checks policy and actor.
