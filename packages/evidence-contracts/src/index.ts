import { createRequire } from 'node:module';
import type { ValidateFunction } from 'ajv';

export const gitObjectIdPattern = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u;

export type Digest = `sha256:${string}`;
export const evidenceClassValues = [
  'compiler_symbol', 'adapter_rule', 'contract_parser', 'source_location', 'test_reference',
  'user_assertion', 'heuristic', 'fixture', 'ci_verification',
] as const;
export type EvidenceClass = typeof evidenceClassValues[number];
export type Confidence = 'confirmed' | 'probable' | 'uncertain' | 'unsupported' | 'no_evidence';
export const edgeTypeValues = [
  'CONTAINS', 'CHANGED_IN', 'MAPS_TO', 'RETURNS_TYPE', 'USES', 'REFERENCES',
  'DERIVED_FROM', 'ANALYZED_AT', 'COVERED_BY', 'VERIFIED_BY', 'SUPERSEDES',
] as const;
export type EdgeType = typeof edgeTypeValues[number];
export type GraphScope = {
  organizationId: string;
  repositoryId: string;
  analysisRunId: string;
  commitSha: string;
  contractDigest: Digest;
  analyzerName: string;
  analyzerVersion: string;
  adapterName: string;
  adapterVersion: string;
};
export type GraphContext = GraphScope & {
  schemaVersion: 1;
  mode: 'synthetic_fixture' | 'customer_authorized';
  repositoryLocator: string;
  contractSourceId?: string;
  contractVersionId?: string;
  reportDigest: Digest;
  graphBuilderVersion: string;
  impactRuleSetVersion: string;
  scope: {
    includeRoots: readonly string[];
    excludeRoots: readonly string[];
    fileCount: number;
    languages: readonly string[];
    limits: { maxFiles: number; maxFileBytes: number; maxTotalBytes: number };
    limitations: readonly string[];
  };
  createdAt: string;
};
export type SourceLocation = {
  path: string;
  startLine: number;
  startColumn: number;
  endLine: number;
  endColumn: number;
  symbol: string;
  contentDigest: Digest;
};
type SymbolLocation = { location: SourceLocation; symbol: string };
type FileLocation = { path: string; digest: Digest };
type NodeAttributes = {
  contract_version: { version: string };
  contract_operation: {
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS' | 'TRACE';
    path: string;
    pointer: string;
  };
  contract_schema: { pointer: string };
  contract_change: { changeId: Digest; ruleId: string; pointer: string; contractDigest: Digest };
  sdk_package: { packageName: string };
  sdk_version: { packageName: string; version: string; integrity: string };
  sdk_operation: { symbol: string };
  sdk_type: { symbol: string };
  repository: { locator: string };
  commit: { sha: string };
  source_file: FileLocation;
  source_symbol: SymbolLocation;
  call_site: SymbolLocation;
  property_reference: SymbolLocation;
  test_file: FileLocation;
  test_case: { location: SourceLocation; name: string };
  analysis_run: { runId: string };
  verification_check: {
    checkId: string;
    name?: string;
    workflowRef?: string;
    attempt?: number;
    commitSha: string;
    conclusion: 'success' | 'failure' | 'cancelled' | 'skipped' | 'neutral' | 'timed_out' | 'pending' | 'action_required';
  };
};
export const nodeTypeValues = [
  'contract_version', 'contract_operation', 'contract_schema', 'contract_change', 'sdk_package',
  'sdk_version', 'sdk_operation', 'sdk_type', 'repository', 'commit', 'source_file',
  'source_symbol', 'call_site', 'property_reference', 'test_file', 'test_case',
  'analysis_run', 'verification_check',
] as const satisfies readonly (keyof NodeAttributes)[];
export type NodeType = keyof NodeAttributes;
export type NodeIdentity = { [K in NodeType]: { type: K; attributes: NodeAttributes[K] } }[NodeType];
export type GraphNode = NodeIdentity & { id: Digest; scopeId: Digest; provenanceIds: Digest[] };
export type ProvenanceInput = {
  artifactDigest: Digest;
  artifactKind: 'analysis_report' | 'canonical_contract' | 'source_file' | 'sdk_declaration' | 'test_artifact'
    | 'ci_verification' | 'fixture';
  producerName: string;
  producerVersion: string;
  ruleId: string;
  ruleVersion: string;
  evidenceClass: EvidenceClass;
  confidence: Confidence;
  reasonCode: string;
  limitations: string[];
  location?: SourceLocation;
  contractPointer?: string;
};
export type Provenance = ProvenanceInput & { id: Digest; schemaVersion: 1; scopeId: Digest; generatedAt: string };
export type GraphEdge = {
  id: Digest;
  source: Digest;
  target: Digest;
  type: EdgeType;
  scopeId: Digest;
  provenanceId: Digest;
  ruleId: string;
  ruleVersion: string;
  evidenceClass: EvidenceClass;
  confidence: Confidence;
};
export type GraphSnapshot = {
  context: GraphContext;
  finalizationState: 'building' | 'finalized' | 'rejected';
  scopeId: Digest;
  digest: Digest;
  nodes: GraphNode[];
  edges: GraphEdge[];
  provenance: Provenance[];
};

export type GraphErrorCode = 'GRAPH_SCHEMA_INVALID' | 'GRAPH_LIMIT_EXCEEDED' | 'GRAPH_JSON_INVALID' | 'GRAPH_PATH_INVALID'
  | 'GRAPH_SCOPE_MISMATCH' | 'GRAPH_ID_MISMATCH' | 'GRAPH_DUPLICATE' | 'GRAPH_DANGLING_ENDPOINT'
  | 'GRAPH_INVALID_PROVENANCE' | 'GRAPH_INVALID_RELATION' | 'GRAPH_INVALID_CONFIDENCE' | 'GRAPH_CYCLE' | 'GRAPH_NOT_FINALIZED';

export class GraphError extends Error {
  readonly code: GraphErrorCode;

  constructor(code: GraphErrorCode) {
    super(code);
    this.name = 'GraphError';
    this.code = code;
  }
}

const require = createRequire(import.meta.url);
const Draft2020 = require('ajv/dist/2020');
const addFormats = require('ajv-formats');
const validate: ValidateFunction<GraphSnapshot> = addFormats(new Draft2020())
  .compile(require('../schema/graph-snapshot.v1.schema.json'));

/** Checks the DTO shape. Callers must enforce the transport byte limit and semantic invariants separately. */
export function assertGraphShape(input: unknown): asserts input is GraphSnapshot {
  if (!validate(input)) {
    const keyword = validate.errors?.[0]?.keyword;
    throw new GraphError(keyword === 'maxItems' || keyword === 'maxLength' ? 'GRAPH_LIMIT_EXCEEDED' : 'GRAPH_SCHEMA_INVALID');
  }
}
