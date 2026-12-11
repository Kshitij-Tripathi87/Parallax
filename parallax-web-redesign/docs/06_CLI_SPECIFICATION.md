# 06 — Parallax CLI Specification

## 1. Identity and runtime

Working command: `parallax`. Package publication name/scope must be verified before publishing. Local invocation must work without a hosted account. Initial supported runtime: Node.js 26 LTS. Cross-platform support target: Windows, macOS and Linux.

## 2. Command tree

```text
parallax init [--force]
parallax doctor [--json]
parallax contract validate <file> [--format text|json]
parallax contract diff --base <file> --head <file> [--format text|json|markdown]
parallax scan --repo <path> [--config <file>] [--adapter <id>]
parallax analyze --base <file> --head <file> --repo <path> [--config <file>]
parallax check --base <file> --head <file> --repo <path> [--fail-on <level>]
parallax report --input <file> --format json|markdown|sarif
parallax version
```

Future commands only after SaaS and auth design: `parallax auth login`, `parallax cloud sync`, `parallax migrate propose`, `parallax pr create`.

## 3. Command contracts

### `init`
- Detect repository root and existing config.
- Create `parallax.config.json` from schema version 1.
- Add `.parallax/` output folder to `.gitignore` exactly once.
- Never overwrite config without `--force`.
- No network requests.

### `doctor`
- Check runtime version, current directory, config parse, contract file access, TypeScript project discovery, configured adapter package/version and report-directory write access.
- Report diagnostics with code, severity, remediation text.
- Never print token values or environment contents.

### `contract validate`
- Parse JSON/YAML with file-size/depth limits.
- Accept only dialects listed in support matrix.
- Resolve local JSON Pointer refs within same document.
- Reject external refs in local mode.
- Return raw file SHA-256 and canonical semantic hash.
- Report unsupported OAS feature usage explicitly.

### `contract diff`
- Run deterministic, versioned change rules.
- Stable IDs independent of JSON property order where semantically irrelevant.
- Include base/head hashes, operation identity, pointer, rule ID/version, old/new values.
- Do not infer application impact.

### `scan`
- Read-only file walk rooted at `--repo`.
- Load explicit `tsconfig` or discover nearest root config.
- Respect `include`, `exclude`, path mappings and package resolution where supported.
- Exclude `node_modules`, VCS metadata, build outputs, generated files and symlinks escaping repo root.
- Never evaluate repository files, run scripts or install packages.
- Use one selected adapter; do not claim generic mapping.

### `analyze`
- Combine validated contract diff and repository scan.
- Emit graph nodes/edges, impacts, test evidence, unresolved cases, coverage and limitations.
- Source remains local. Cloud upload requires a separate explicit future command/flag and consent screen.

### `check`
- Exit 0: no policy-blocking finding and analysis completed.
- Exit 1: policy-blocking finding exists.
- Exit 2: invalid arguments/config/contract.
- Exit 3: analysis incomplete/unreliable (e.g., required adapter missing).
- Exit 4: internal unexpected error.
- JSON summary goes to stdout; diagnostics/logs to stderr.
- A zero exit does not mean every runtime behavior was verified.

### `report`
- JSON is canonical versioned output.
- Markdown is human-readable, includes limitations and hashes.
- SARIF 2.1.0 is emitted only for supported source-location findings and validated against GitHub upload constraints.

## 4. Configuration

The canonical config is `parallax.config.json`, validated by `contracts/parallax.config.schema.json`. JSON is the first supported format; YAML config is deferred. No executable config or arbitrary regex can mark an impact confirmed.

## 5. Privacy and local safety

- `scan` and `analyze` are local-only by default.
- No telemetry by default during alpha.
- No source upload without explicit cloud action.
- No shell execution, package install, build or test invocation by default.
- External refs blocked by default.
- File paths normalized and constrained to repository root.
- Secrets redacted from diagnostics and reports.
- Report artifacts default to `.parallax/reports/` and are gitignored.

## 6. Package outputs

- npm CLI package with binary `parallax` after namespace check.
- Node ESM package.
- Node 26 LTS baseline.
- Reproducible package lock and provenance on public release.
- Standalone binary distribution is deferred.

## 7. Acceptance

All command contracts have CLI integration tests on Windows/macOS/Linux. Exit codes are golden-tested. Report JSON validates against schema. Same inputs and versions produce same IDs and content except explicitly time-stamped envelope fields.
