# 21 — Symbol-Level Contracts: What Every Core File Must Implement

This document translates file responsibilities into public TypeScript contracts. Implementation may add private helpers, but should not change a public contract without an ADR or versioned schema change.

## 1. Shared primitive types (`packages/domain/src/*`)

```ts
export type Confidence = 'confirmed' | 'probable' | 'uncertain' | 'unsupported';
export type StructuralSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';
export type ApplicationImpact = 'confirmed' | 'probable' | 'uncertain' | 'none_observed' | 'unsupported';
export type CoverageStatus = 'covered' | 'partially_covered' | 'not_found' | 'not_analyzed';
export type VerificationStatus = 'not_run' | 'queued' | 'running' | 'passed' | 'failed' | 'incomplete' | 'cancelled' | 'timed_out' | 'stale_commit';

export interface SourceLocation {
  repositoryRelativePath: string;
  line: number;
  column: number;
  endLine?: number;
  endColumn?: number;
  commitSha?: string;
}

export interface ContractIdentity {
  contractId: string;
  dialect: string;
  rawSha256: string;
  canonicalSha256: string;
  canonicalizerVersion: string;
}

export interface EvidenceProvenance {
  evidenceId: string;
  kind: 'contract_pointer' | 'typescript_ast' | 'typescript_type' | 'sdk_adapter' | 'test_reference' | 'user_confirmed';
  ruleId: string;
  ruleVersion: string;
  adapterId?: string;
  adapterVersion?: string;
  sourceLocation?: SourceLocation;
  contractPointer?: string;
  explanationCode: string;
}
```

**Rules:** fields that may not exist are optional/null by schema; do not invent placeholders. Paths in cloud reports are repository-relative and must not contain local absolute paths.

## 2. OpenAPI package

```ts
export interface ParseContractInput { bytes: Uint8Array; fileName: string; maxBytes: number; maxDepth: number; }
export interface ParsedContract { document: unknown; dialect: string; rawSha256: string; diagnostics: ContractDiagnostic[]; }
export interface ContractDiagnostic { code: string; severity: 'error'|'warning'|'info'; pointer?: string; message: string; }
export interface ContractParser { parse(input: ParseContractInput): Promise<ParsedContract>; }
export interface ContractValidator { validate(parsed: ParsedContract, support: DialectSupport): ValidationResult; }
export interface ContractCanonicalizer { canonicalize(document: unknown, dialect: string): CanonicalContract; }
export interface CanonicalContract { canonicalDocument: unknown; canonicalSha256: string; canonicalizerVersion: string; }
```

Functions:
- `parseContract(input)`: detect JSON/YAML, enforce byte/depth limits, parse only; no network.
- `validateContract(parsed, supportMatrix)`: validate supported dialect/features and return diagnostics.
- `resolveLocalReferences(document)`: resolve only in-document JSON Pointers, detect cycles and max depth.
- `canonicalizeContract(document)`: deterministic normalization that preserves semantically significant array order and does not normalize unknown fields incorrectly.

## 3. Change engine

```ts
export interface ContractChange {
  changeId: string;
  ruleId: string;
  ruleVersion: string;
  kind: string;
  severity: StructuralSeverity;
  operationIdentity: string;
  contractPointer: string;
  oldValue?: unknown;
  newValue?: unknown;
}
export interface ContractDiffRule {
  id: string;
  version: string;
  supports(dialect: string): boolean;
  evaluate(base: CanonicalContract, candidate: CanonicalContract): ContractChange[];
}
```

`compareContracts(base, candidate, rules)` executes registered deterministic rules, sorts output deterministically, deduplicates by stable identity and reports unsupported constructs. It does not load SDK or source code.

## 4. SDK adapter core

```ts
export interface SdkAdapterManifest {
  id: string;
  version: string;
  providerKey: string;
  packageName: string;
  packageVersionRange: string;
  contractDialects: string[];
  limitations: string[];
}
export interface SdkAdapter {
  manifest: SdkAdapterManifest;
  detectPackage(context: PackageContext): PackageDetection;
  mapOperation(input: OperationMappingInput): OperationMappingResult;
  mapResponseType?(input: ResponseTypeMappingInput): ResponseTypeMappingResult;
  mapProperty?(input: PropertyMappingInput): PropertyMappingResult;
}
```

Adapter result must include `matched`, `confidence`, `evidence[]`, `reasonCode` and `limitations[]`. A `matched: false` result is first-class. A provider-specific adapter must not use fuzzy function-name matching to emit `confirmed`.

## 5. TypeScript analyzer

```ts
export interface CompilerHostAdapter {
  createProject(input: ProjectLoadInput): Promise<AnalyzerProject>;
  getTypeAt(node: AnalyzerNode): TypeEvidence | null;
  getSymbolAt(node: AnalyzerNode): SymbolEvidence | null;
  getSourceLocation(node: AnalyzerNode): SourceLocation | null;
  dispose(project: AnalyzerProject): Promise<void>;
}
export interface RepositoryScanner {
  scan(input: ScanInput, adapter: SdkAdapter): Promise<ScanResult>;
}
```

`CompilerHostAdapter` is the only module allowed to import compiler-specific APIs. `RepositoryScanner` consumes normalized facade nodes/evidence, not raw compiler internals. TypeScript compiler API upgrade requires golden corpus equivalence tests.

## 6. Evidence graph

```ts
export interface EvidenceNode { id: string; type: string; stableKey: string; attributes: Record<string, unknown>; }
export interface EvidenceEdge { id: string; from: string; to: string; type: string; confidence: Confidence; provenance: EvidenceProvenance; }
export interface EvidenceGraph { nodes: EvidenceNode[]; edges: EvidenceEdge[]; }
export interface EvidenceGraphBuilder { addNode(input: EvidenceNodeInput): EvidenceNode; addEdge(input: EvidenceEdgeInput): EvidenceEdge; build(): EvidenceGraph; }
```

`addEdge` rejects missing endpoint IDs, missing provenance and invalid confidence. `build` sorts stable output and validates graph referential integrity.

## 7. Impact engine

```ts
export interface ImpactAssessment {
  impactId: string;
  changeId: string;
  applicationImpact: ApplicationImpact;
  confidence: Confidence;
  evidenceIds: string[];
  testEvidenceIds: string[];
  limitations: string[];
}
export function assessChangeImpact(change: ContractChange, graph: EvidenceGraph, policy: ImpactPolicy): ImpactAssessment[];
```

Impact assessment uses rule and adapter evidence, not LLM score. It must produce an unresolved record for missing mapping evidence where analysis was attempted.

## 8. Migration engine

```ts
export interface MigrationProposalInput { changeId: string; baseCommitSha: string; evidenceIds: string[]; allowedPaths: string[]; sourceContext: BoundedSourceContext[]; }
export interface MigrationProposal { proposalId: string; baseCommitSha: string; summary: string; rationaleEvidenceIds: string[]; assumptions: string[]; unresolvedQuestions: string[]; operations: PatchOperation[]; riskNotes: string[]; modelMetadata?: ModelMetadata; }
export interface PatchValidator { validate(proposal: MigrationProposal, repoSnapshot: RepoSnapshot): PatchValidationResult; }
```

`buildMigrationContext` selects only relevant source fragments. `generateMigrationProposal` calls one configured provider with strict output schema. `validateMigrationProposal` rejects invalid evidence references. `validatePatch` enforces path, file, preimage, size and syntax policy. No function merges/deploys.

## 9. GitHub adapter

```ts
export interface GitHubInstallationTokenProvider {
  getToken(input: { installationId: number; repositoryIds: number[]; permissions: Record<string, 'read'|'write'> }): Promise<ShortLivedToken>;
}
export interface GitHubRepositoryClient {
  listRepositories(installationId: number): Promise<RepositoryMetadata[]>;
  createDraftPullRequest(input: CreateDraftPrInput): Promise<PullRequestRecord>;
  getPullRequestHead(input: PullRequestKey): Promise<PullRequestHead>;
  listCheckRuns(input: CommitKey): Promise<CheckRunRecord[]>;
}
```

Tokens are never returned to route/UI layers. Client methods accept a scoped token provider internally and redact API error bodies before logging.

## 10. Verification evaluator

```ts
export interface RequiredCheckPolicy { requiredNames: string[]; allowNeutral: boolean; allowSkipped: boolean; }
export interface VerificationEvaluation { status: VerificationStatus; testedCommitSha: string; checks: NormalizedCheck[]; missingRequiredChecks: string[]; evaluatedAt: string; }
export function evaluateVerification(input: VerificationInput, policy: RequiredCheckPolicy): VerificationEvaluation;
```

`passed` requires every required check to be complete and successful (or explicitly policy-accepted neutral). Missing, skipped-not-allowed, cancelled, timed out or mismatched SHA means `incomplete`, `failed` or `stale_commit` as appropriate.

## 11. Application service signatures

```ts
createContractSource(ctx: TenantContext, input: CreateContractSourceInput): Promise<ContractSource>;
requestContractSync(ctx: TenantContext, sourceId: ContractSourceId, idempotencyKey: string): Promise<JobReceipt>;
listChanges(ctx: TenantContext, query: ChangeQuery): Promise<CursorPage<ChangeSummary>>;
getChangeDetail(ctx: TenantContext, changeId: ChangeId): Promise<ChangeDetail>;
ingestAnalysisReport(ctx: MachineTenantContext, report: AnalysisReport): Promise<ReportReceipt>;
requestMigrationProposal(ctx: TenantContext, changeId: ChangeId, input: MigrationRequest): Promise<MigrationReceipt>;
approveDraftPullRequest(ctx: TenantContext, proposalId: ProposalId): Promise<PullRequestRecord>;
```

Every service must validate ownership using tenant-scoped repositories. No service accepts caller-supplied organization scope without deriving/checking it against authenticated context.

## 12. UI component contracts

- `ChangeTable({ rows, filters, sort, page, onFilterChange, onRowSelect })`
- `ContractDiffViewer({ before, after, changes, selectedPointer, onSelectPointer })`
- `EvidenceGraph({ graph, selectedNodeId, onNodeSelect, onEdgeSelect })`
- `EvidenceProvenancePanel({ edge, evidence })`
- `ImpactSummary({ structuralSeverity, applicationImpact, confidence, coverage, limitations })`
- `MigrationDiffViewer({ files, validation, baseCommitSha })`
- `VerificationTimeline({ runs, currentHeadSha, requiredPolicy })`

No component decides business severity/confidence. UI only renders server-computed state and actions.
