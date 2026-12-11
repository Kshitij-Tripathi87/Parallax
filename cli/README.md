# Parallax local contract comparison

Run the CLI from a workspace with dependencies installed. Pass a local file
explicitly, or run `init` and edit the contract paths in the generated config.
The root of configured inputs is relative to the config file.

```sh
node cli/src/index.ts doctor
node cli/src/index.ts init
node cli/src/index.ts config validate
node cli/src/index.ts contract validate baseline.openapi.yaml
node cli/src/index.ts contract diff baseline.openapi.yaml candidate.openapi.yaml
node cli/src/index.ts scan --repo .
node cli/src/index.ts analyze
```

`init` creates the config only when the destination is absent. Contract input
supports OpenAPI 3.0.x and 3.1.x in UTF-8 JSON or YAML, up to 2 MiB per file.
Validation checks the OpenAPI document schema and document-local pointer
integrity. Support for all embedded JSON Schema semantics is pending.
External references, YAML aliases and nested schema IDs are rejected.

Comparison emits local JSON to stdout with raw and canonical SHA-256 hashes,
rule-versioned change IDs and operation-level pointers. The canonicalizer
sorts object keys and preserves array order. Rules cover operation additions
and removals and changes to operation IDs, parameters, bodies, responses,
security, deprecation and callbacks under `paths`. Request and response media
schemas also have field-level rules for direct properties, array items,
requiredness, enums, type and format. Response status additions and removals
have their own rules. The enclosing facet change remains visible for constructs
outside the field-level rules. Pointers through a reference identify the
logical location under the operation.

The local result format has `analysisKind: local_contract_diff` (or
`local_contract_comparison` for a set of configured pairs). It is separate
from the hosted ingestion format. The scan command inventories candidate
JavaScript and TypeScript paths in a local Git working tree without reading
source contents. It applies Git ignore rules to untracked files, excludes
links and common output folders, and accepts optional config scan limits.
The observed HEAD is metadata because inventory files can differ from that
commit. SDK mapping, symbol analysis, policy
evaluation, configured report destinations/formats, upload and verification
are pending. The CLI performs no network requests or customer code execution.

Exit 0 means the command completed. Exit 2 indicates invalid arguments or
configuration, 3 indicates rejected contract input or comparison limits, 4
indicates an unavailable command, and 70 indicates an unexpected internal error.
