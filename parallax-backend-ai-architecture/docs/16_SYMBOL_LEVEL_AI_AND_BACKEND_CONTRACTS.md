# 16 — Symbol-Level Backend and AI Contracts

This document defines the core interfaces that should be implemented before route/worker integration. Names are proposed; keep signatures stable unless an ADR changes them.

## 1. Core contexts

```ts
export interface ActorContext {
  actorType: "user" | "machine" | "system";
  actorId: string;
  organizationId: string;
  roles: Array<"owner" | "admin" | "member" | "viewer">;
  correlationId: string;
  authMethod: "oidc_session" | "github_actions_oidc" | "system_job";
}

export interface RequestContext {
  requestId: string;
  correlationId: string;
  actor?: ActorContext;
  startedAt: Date;
}

export interface TenantTransactionContext {
  organizationId: string;
  actorId: string;
  correlationId: string;
}
```

## 2. Application service contracts

```ts
export interface ContractService {
  addSource(ctx: ActorContext, input: AddContractSourceInput): Promise<ContractSourceView>;
  requestSync(ctx: ActorContext, sourceId: string, idempotencyKey: string): Promise<OperationReceipt>;
  listVersions(ctx: ActorContext, sourceId: string, page: CursorPage): Promise<CursorResult<ContractVersionView>>;
}

export interface AnalysisService {
  createRun(ctx: ActorContext, input: CreateAnalysisRunInput, idempotencyKey: string): Promise<AnalysisRunReceipt>;
  ingestReport(ctx: MachineActorContext, report: AnalysisReportV1, identity: TrustedWorkflowIdentity): Promise<ReportReceipt>;
  getRun(ctx: ActorContext, runId: string): Promise<AnalysisRunView>;
}

export interface EvidenceGraphService {
  getChangeSubgraph(ctx: ActorContext, changeId: string, options: GraphQueryOptions): Promise<EvidenceSubgraph>;
  getLineage(ctx: ActorContext, nodeId: string, options: GraphQueryOptions): Promise<EvidenceSubgraph>;
  validateReferences(runId: string, evidenceIds: string[]): Promise<ValidatedEvidenceReference[]>;
}

export interface MigrationService {
  requestProposal(ctx: ActorContext, changeId: string, input: MigrationRequest): Promise<MigrationProposalReceipt>;
  approveDraftPr(ctx: ActorContext, proposalId: string, approval: ProposalApproval): Promise<OperationReceipt>;
  reject(ctx: ActorContext, proposalId: string, reason: string): Promise<void>;
}

export interface VerificationService {
  ingestGitHubCheck(event: NormalizedGitHubCheckEvent): Promise<void>;
  evaluate(proposalId: string, testedSha: string): Promise<VerificationEvaluation>;
  markStaleForNewHead(repositoryId: string, prNumber: number, newHeadSha: string): Promise<void>;
}
```

## 3. AI provider contract

```ts
export interface AiProvider {
  readonly providerId: string;
  generateStructured<T>(request: StructuredGenerationRequest<T>): Promise<StructuredGenerationResult<T>>;
  estimate(request: AiEstimateRequest): Promise<AiEstimate>;
  healthCheck?(): Promise<ProviderHealth>;
}

export interface StructuredGenerationRequest<T> {
  taskId: string;
  modelId: string;
  prompt: PromptDefinition;
  input: JsonValue;
  outputSchema: JsonSchema;
  maxOutputTokens: number;
  timeoutMs: number;
  store: false;
  metadata: { organizationId: string; correlationId: string; taskType: string };
}

export type StructuredGenerationResult<T> =
  | { state: "completed"; value: T; usage: TokenUsage; providerResponseId?: string }
  | { state: "refused"; refusalCode?: string; usage?: TokenUsage }
  | { state: "incomplete"; reason: "max_output" | "timeout" | "provider_incomplete"; usage?: TokenUsage };
```

Provider adapter must never throw away a refusal/incomplete state by returning empty text. Raw provider response is parsed internally and not logged.

## 4. AI orchestrator contract

```ts
export interface AiOrchestrator {
  explainChange(ctx: ActorContext, changeId: string, requestKey: string): Promise<AiTaskReceipt>;
  answerEvidenceQuestion(ctx: ActorContext, changeId: string, question: string, requestKey: string): Promise<AiTaskReceipt>;
  planMigration(ctx: ActorContext, changeId: string, input: MigrationRequest, requestKey: string): Promise<AiTaskReceipt>;
  proposePatch(ctx: ActorContext, proposalId: string, requestKey: string): Promise<AiTaskReceipt>;
  explainVerification(ctx: ActorContext, verificationId: string, requestKey: string): Promise<AiTaskReceipt>;
}
```

The orchestrator: `authorize → policy → reserve budget → assemble evidence → redact → route → call provider → validate schema → validate refs → persist → usage/audit → emit event`. Every stage has explicit failure codes and no implicit fallback.

## 5. Patch validator contract

```ts
export interface PatchValidator {
  validate(input: {
    baseSha: string;
    patch: string;
    allowedPaths: string[];
    deniedGlobs: string[];
    maxFiles: number;
    maxChangedLines: number;
    maxBytes: number;
  }): Promise<PatchValidationResult>;
}

export interface PatchValidationResult {
  accepted: boolean;
  patchHash: string;
  files: Array<{ path: string; additions: number; deletions: number; operation: "add" | "modify" | "delete" }>;
  violations: Array<{ code: string; path?: string; message: string }>;
}
```

No validator may run shell commands. Applying/testing happens only in customer-controlled workflow.

## 6. Verification evaluator contract

```ts
export interface VerificationEvaluation {
  state: "passed" | "failed" | "incomplete" | "stale" | "untrusted";
  testedSha: string;
  currentHeadSha: string;
  requiredChecks: Array<{ name: string; state: "passed" | "failed" | "missing" | "skipped" | "cancelled" | "timed_out" | "neutral" }>;
  evaluatorVersion: string;
  policyRevision: number;
  reasons: string[];
}
```

`passed` is impossible unless tested SHA equals current target SHA and every required check matches policy. Model output is not an input to the evaluator.

## 7. Repository access contract

Every repository operation accepts a scoped installation context with organization, installation, repository numeric ID, permission mode and expiry. Do not accept owner/name from user or model as authority. Re-derive repository identity from authorized DB relation before GitHub API call.

## 8. Tenant repository contract

Repositories expose only methods requiring `TenantTransaction` or a validated `SystemJobContext`. No route/worker may query a tenant repository without the organization scope. System jobs re-load the parent tenant record using trusted job envelope and validate it exists/enabled before side effects.
