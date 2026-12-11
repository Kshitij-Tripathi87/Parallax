# Stripe qualification and Evidence Graph implementation

## Selected public corpus

The first SDK target is the npm package `stripe@14.25.0` in Vercel's MIT-licensed
[subscription payments sample](https://github.com/vercel/nextjs-subscription-payments/tree/bdd0813206e47e6b218d42f15a7976c8a0d3c3eb).
The archived sample offers an immutable checkout with server-side TypeScript calls
and an exact SDK version and integrity in the lockfile. The old SDK is a static
analysis fixture for this checkout. The sample uses an account-dependent API
version, so the package default does not establish the version in production.

```sh
git clone --depth 1 --no-tags https://github.com/vercel/nextjs-subscription-payments.git .parallax/qualification/vercel-stripe
npm install --prefix .parallax/qualification/stripe-sdk --ignore-scripts stripe@14.25.0
node cli/src/stripe-qualification.ts .parallax/qualification/vercel-stripe .parallax/qualification/stripe-sdk
```

For provider-side comparison, download the pinned [2023-10-16 baseline](https://raw.githubusercontent.com/stripe/openapi/65c242ffebe06c85775347d407782cdcd95a63da/openapi/spec3.json)
and [2024-04-10 candidate](https://raw.githubusercontent.com/stripe/openapi/5a4948f39925a22468ad4d4b617d5247f39bad30/openapi/spec3.json).
Pass the two JSON files after the SDK path. The runner verifies their full
SHA-256 digests and checks the two operation IDs and top-level form field sets.
It observed `payment_method_data` and `saved_payment_method_options` added to
Checkout. Billing Portal had no additions or removals in that field set.

The analyzer reads blobs from the pinned commit, compares SDK integrity across
the two lockfiles, resolves method declarations with TypeScript, and checks the
HTTP mappings in the SDK's generated implementation as text. No sample scripts
or SDK JavaScript run. The analyzed input is two source files and an unrelated
synthetic lookalike. Both adjudicated positive labels resolved and the lookalike
was excluded.

| Source at pinned commit | Resolved Stripe operation |
| --- | --- |
| `utils/stripe/server.ts:89` | `POST /v1/checkout/sessions` |
| `utils/stripe/server.ts:153` | `POST /v1/billing_portal/sessions` |

The run emits source and SDK declaration digests. This is public static
qualification evidence for two call sites. General SDK coverage, property-flow
mappings, customer qualification and runtime API behavior remain open.

## Local graph and impact

- EGC-001 and EGC-002 add strict v1 DTO schemas and canonical SHA-256 identity.
- EGC-003 and EGC-004 build and validate immutable, explicitly synthetic graphs.
  The builder takes typed normalized fixtures. Hosted report normalization and
  authenticated graph construction require their own integration.
- IEE-001 through IEE-004 have an initial versioned catalog, bounded typed
  traversal, separate impact axes, and a small fixture suite. Exact property
  flow, trusted CI evidence and the full v2.1 validation matrix remain pending.
- DB-001 adds tenant-scoped graph tables in migration 0004. Composite foreign
  keys bind snapshots to the exact run, repository, commit and contract digest.
  Snapshot finalization requires matching member counts and node provenance.
  The embedded PostgreSQL 18.7 run passed the restricted-role graph and baseline
  tests. Native CI, concurrency, retention and application write integration
  remain pending.
- API-001 defines the five scoped graph and impact read operations in the
  canonical OpenAPI document. Their handlers, authentication integration and
  API conformance tests remain pending. The static validator checks the linked
  graph and impact JSON schemas.

```sh
npm test
npm run build
```

The graph validator needs an independently established, authenticated context
from its caller. Snapshots contain source metadata only. The graph and impact
packages are local and the console still uses demo data.
