# Parallax CLI — local contract analysis and hosted contract reports

Run the CLI from the repository workspace with dependencies installed.

```sh
node cli/src/index.ts doctor
node cli/src/index.ts init
node cli/src/index.ts config validate
node cli/src/index.ts contract validate baseline.openapi.yaml
node cli/src/index.ts contract diff baseline.openapi.yaml candidate.openapi.yaml
node cli/src/index.ts scan --repo .
node cli/src/index.ts analyze
```

## Hosted report commands

The first hosted report path is deliberately limited to one configured OpenAPI
pair. It creates a `customer_authorized` graph containing repository, exact
commit, analysis run, candidate contract version, contract operations and
structural changes. Its limitation codes include `OPENAPI_CONTRACT_ONLY`,
`SOURCE_CODE_MAPPING_NOT_ANALYZED`, `SDK_RESOLUTION_NOT_ANALYZED`,
`TEST_DISCOVERY_NOT_ANALYZED` and `RUNTIME_IMPACT_NOT_ASSESSED`. These state
explicitly that no SDK/source/test impact is being claimed.

```sh
node cli/src/index.ts report build parallax.config.json --output .parallax/report.json
node cli/src/index.ts report upload --file .parallax/report.json
```

`report build` runs only inside GitHub Actions, requires a clean checkout
whose HEAD equals `GITHUB_SHA`, and never uploads repository source. The output
is limited to 512 KiB and is created without overwriting an existing file.
The contract pair's `adapterId` must equal `PARALLAX_ADAPTER_NAME`.

### Required GitHub Actions variables

Provision these as repository or environment variables. Do not put secrets in
the config file.

| Variable | Purpose |
|---|---|
| `PARALLAX_ORGANIZATION_ID` | Internal Parallax organization UUID |
| `PARALLAX_INTERNAL_REPOSITORY_ID` | Internal Parallax repository UUID |
| `PARALLAX_ANALYSIS_RUN_ID` | Pre-provisioned analysis run UUID for this exact commit |
| `PARALLAX_CONTRACT_VERSION_ID` | Pre-provisioned candidate contract version UUID |
| `PARALLAX_ANALYZER_NAME` | Must match the trusted workflow's analyzer name |
| `PARALLAX_ANALYZER_VERSION` | Must match the installed Parallax CLI version and trusted workflow policy |
| `PARALLAX_ADAPTER_NAME` | Must match the config adapter ID and trusted workflow |
| `PARALLAX_ADAPTER_VERSION` | Must match the trusted workflow's adapter version |
| `PARALLAX_API_BASE_URL` | HTTPS origin of the Parallax API |
| `PARALLAX_CI_AUDIENCE` | Exact audience configured on the trusted workflow |

GitHub supplies `GITHUB_REPOSITORY`, `GITHUB_REPOSITORY_ID`, `GITHUB_REF`,
`GITHUB_SHA`, `GITHUB_WORKFLOW_REF`, `GITHUB_RUN_ID`,
`GITHUB_RUN_ATTEMPT`, `ACTIONS_ID_TOKEN_REQUEST_URL` and
`ACTIONS_ID_TOKEN_REQUEST_TOKEN`. The example workflow places all shared identity variables at job scope so both build and upload receive the same values. It must grant
`id-token: write`; the CLI obtains a short-lived OIDC token from the Actions
runtime and sends it directly to the configured Parallax API. It stores no
long-lived API token.

### Required pre-provisioning

This increment does not create tenant, installation, contract-source,
contract-version or analysis-run records. Before uploading, an operator must
provision:

- An active organization, GitHub installation and repository.
- The contract source and its integration mapping for the selected repository.
- The candidate contract version, with the canonical digest matching the
  configured candidate OpenAPI file.
- An `analysis_runs` row whose repository, candidate version and commit SHA
  match this report and whose status is `succeeded`.
- A `contract_changes` row for each report change, with the same
  `stable_change_key`, rule ID and JSON pointer produced by the CLI.
- An active trusted workflow row whose audience, repository identity,
  workflow reference and workflow SHA match the GitHub Actions OIDC token.

The worker deliberately rejects an upload that cannot be bound to those
pre-existing records. A successful HTTP 202 is an intake receipt, not proof
that the graph has been independently reviewed or promoted. The graph must
still pass the server-side scope policy and independent review path.

Configure `analysis.includeRoots` and `analysis.excludeRoots` as normalized
repository-relative directory paths, not glob patterns. The hosted contract
report declares the analysis language as `openapi`; the trusted workflow's
allowed languages must include it. Its configured scope roots, size limits,
analyzer/adapter identities and required limitations must match the trusted
workflow policy. The report currently contains no source-code nodes
(`fileCount: 0`).

## Contract analysis behavior

`init` creates the config only when the destination is absent. Contract input
supports OpenAPI 3.0.x and 3.1.x in UTF-8 JSON or YAML, up to 2 MiB per file.
Validation checks the OpenAPI document schema and document-local pointer
integrity. Support for all embedded JSON Schema semantics is pending.
External references, YAML aliases and nested schema IDs are rejected.

Comparison emits local JSON with raw and canonical SHA-256 hashes,
rule-versioned change IDs and operation-level pointers. Rules cover operation
additions and removals and changes to operation IDs, parameters, bodies,
responses, security, deprecation and callbacks under `paths`. Request and
response media schemas also have field-level rules for direct properties,
array items, requiredness, enums, type and format. Response status additions
and removals have their own rules. The enclosing facet change remains visible
for constructs outside the field-level rules.

The local `analyze` result is separate from the hosted graph format. The
`scan` command inventories candidate JavaScript and TypeScript paths in a
local Git working tree without reading source contents. SDK mapping, symbol
analysis, test discovery, full policy evaluation and automated contract-source
provisioning remain future work. The CLI performs no customer code execution.

Exit 0 means the command completed. Exit 2 indicates invalid arguments or
configuration, 3 indicates rejected contract input or comparison limits, 4
indicates unavailable service or command, and 70 indicates an unexpected
internal error.
