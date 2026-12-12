import { performance } from 'node:perf_hooks';
import { GraphError, type Confidence, type Digest, type EdgeType, type GraphContext, type GraphEdge } from '@parallax/evidence-contracts';
import { assertFinalizedGraph, digest } from '@parallax/evidence-graph';
import { classifyStructuralChange, impactRuleSetVersion } from './rules.ts';
import { evaluateVerification } from './evidence-policy.ts';
export { classifyStructuralChange, impactRuleSetVersion } from './rules.ts';
export { canReadGraph, evaluateVerification } from './evidence-policy.ts';

const traversal = [
  { type: 'CHANGED_IN', reversed: true },
  { type: 'MAPS_TO', reversed: false },
  { type: 'USES', reversed: true },
] as const;
const confidenceOrder: Record<Confidence, number> = { no_evidence: 0, unsupported: 1, uncertain: 2, probable: 3, confirmed: 4 };
const cap = (value: number, ceiling: number, defaultValue: number): number =>
  Number.isSafeInteger(value) && value > 0 ? Math.min(value, ceiling) : defaultValue;

type Path = { callSite: Digest; edgeIds: Digest[]; provenanceIds: Digest[]; confidence: Confidence; propertyReference?: Digest };
type Limits = { maxNodes: number; maxEdges: number; maxPaths: number; maxMilliseconds: number };
export type VerificationPolicy = { requiredChecks: readonly string[]; workflowRef: string };

export function evaluateImpact(
  input: unknown,
  context: GraphContext,
  changeId: Digest,
  limits: Partial<Limits> = {},
  verificationPolicy?: VerificationPolicy,
) {
  assertFinalizedGraph(input, context);
  if (input.context.impactRuleSetVersion !== impactRuleSetVersion) throw new GraphError('GRAPH_SCOPE_MISMATCH');
  const matching = input.nodes.filter(node => node.type === 'contract_change' && node.attributes.changeId === changeId);
  if (matching.length !== 1 || matching[0].type !== 'contract_change') throw new GraphError('GRAPH_INVALID_RELATION');
  const change = matching[0];
  const rule = classifyStructuralChange(change.attributes.ruleId);
  const maximumNodes = cap(limits.maxNodes ?? 0, 10_000, 10_000);
  const maximumEdges = cap(limits.maxEdges ?? 0, 25_000, 25_000);
  const maximumPaths = cap(limits.maxPaths ?? 0, 512, 512);
  const deadline = performance.now() + cap(limits.maxMilliseconds ?? 0, 1000, 500);
  const outgoing = new Map<string, GraphEdge[]>();
  const key = (node: Digest, type: EdgeType, reversed: boolean) => `${node}/${type}/${reversed}`;
  function index(edge: GraphEdge, reversed: boolean): void {
    const id = key(reversed ? edge.target : edge.source, edge.type, reversed);
    const existing = outgoing.get(id);
    if (existing) existing.push(edge);
    else outgoing.set(id, [edge]);
  }
  let incomplete = false;
  const derived = new Map<string, GraphEdge>();
  for (const edge of [...input.edges].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)) {
    if (performance.now() > deadline) { incomplete = true; break; }
    for (const hop of traversal) if (hop.type === edge.type) index(edge, hop.reversed);
    if (edge.type === 'COVERED_BY' || edge.type === 'RETURNS_TYPE') index(edge, false);
    if (edge.type === 'REFERENCES') index(edge, true);
    if (edge.type === 'DERIVED_FROM') derived.set(`${edge.source}/${edge.target}`, edge);
  }
  const paths: Path[] = [];
  const affectedOperations = new Set<Digest>();
  const affectedSdkOperations = new Set<Digest>();
  const discoveredTests = new Set<Digest>();
  const queue: Array<{ node: Digest; edges: GraphEdge[] }> = [{ node: change.id, edges: [] }];
  let edgesVisited = 0;
  const evidence = new Map(input.provenance.map(record => [record.id, record]));
  function withinBudget() {
    if (++edgesVisited > maximumEdges || performance.now() > deadline) {
      incomplete = true;
      return false;
    }
    return true;
  }
  function propertyProof(sdk: Digest, call: Digest) {
    let relevantType = false;
    for (const returns of outgoing.get(key(sdk, 'RETURNS_TYPE', false)) ?? []) {
      if (!withinBudget()) break;
      if (evidence.get(returns.provenanceId)?.contractPointer === change.attributes.pointer &&
        returns.evidenceClass === 'compiler_symbol' && confidenceOrder[returns.confidence] >= 3) relevantType = true;
      for (const reference of outgoing.get(key(returns.target, 'REFERENCES', true)) ?? []) {
        if (!withinBudget()) return { relevantType };
        if (evidence.get(reference.provenanceId)?.contractPointer !== change.attributes.pointer) continue;
        const origin = derived.get(`${reference.source}/${call}`);
        if (!origin) continue;
        if (!withinBudget()) return { relevantType };
        return { relevantType, proof: [returns, reference, origin], propertyReference: reference.source };
      }
    }
    return { relevantType };
  }
  for (let cursor = 0; !incomplete && cursor < queue.length; cursor++) {
    if (performance.now() > deadline) { incomplete = true; break; }
    const current = queue[cursor];
    const hop = traversal[current.edges.length];
    if (!hop) {
      if (paths.length >= maximumPaths) { incomplete = true; break; }
      const property = rule.scope === 'property' ? propertyProof(current.edges[1].target, current.node) : null;
      if (incomplete) break;
      const supportingEdges = property?.proof ? [...current.edges, ...property.proof] : current.edges;
      const ceiling = input.context.mode === 'synthetic_fixture' || rule.scope === 'other' ? 2
        : rule.scope === 'operation' || property?.proof ? 4 : property?.relevantType ? 3 : 2;
      const rank = Math.min(...supportingEdges.map(edge => confidenceOrder[edge.confidence]), ceiling);
      const confidence = (['no_evidence', 'unsupported', 'uncertain', 'probable', 'confirmed'] as const)[rank];
      paths.push({ callSite: current.node, edgeIds: supportingEdges.map(edge => edge.id),
        provenanceIds: supportingEdges.map(edge => edge.provenanceId), confidence,
        ...(property?.propertyReference ? { propertyReference: property.propertyReference } : {}) });
    }
    if (current.edges.length === 1 || current.edges.length === 3) {
      for (const edge of outgoing.get(key(current.node, 'COVERED_BY', false)) ?? []) {
        if (++edgesVisited > maximumEdges || performance.now() > deadline) { incomplete = true; break; }
        if (edge.evidenceClass === 'test_reference') discoveredTests.add(edge.target);
      }
      if (incomplete) break;
    }
    if (!hop) continue;
    if (current.edges.length === 1) affectedOperations.add(current.node);
    if (current.edges.length === 2) affectedSdkOperations.add(current.node);
    for (const edge of outgoing.get(key(current.node, hop.type, hop.reversed)) ?? []) {
      if (++edgesVisited > maximumEdges || queue.length >= maximumNodes || performance.now() > deadline) {
        incomplete = true;
        break;
      }
      queue.push({ node: hop.reversed ? edge.source : edge.target, edges: [...current.edges, edge] });
    }
    if (incomplete) break;
  }
  const verificationNodes = input.nodes.filter(node => node.type === 'verification_check');
  let testCoverageState: string = incomplete ? 'incomplete' : discoveredTests.size || verificationNodes.length ? 'discovered' : 'not_observed';
  if (verificationPolicy && !incomplete) {
    testCoverageState = evaluateVerification({
      mode: input.context.mode,
      repositoryId: input.context.repositoryId,
      workflowRef: verificationPolicy.workflowRef,
      commitSha: input.context.commitSha,
      requiredChecks: verificationPolicy.requiredChecks,
      discovered: verificationNodes.length > 0,
      evidence: verificationNodes.length ? {
        authenticated: true,
        checks: verificationNodes.map(node => ({
          name: node.attributes.name ?? '',
          repositoryId: input.context.repositoryId,
          workflowRef: node.attributes.workflowRef ?? '',
          commitSha: node.attributes.commitSha,
          attempt: node.attributes.attempt ?? 0,
          conclusion: node.attributes.conclusion,
        })),
      } : null,
    });
  }
  const verification = verificationPolicy ? {
    state: testCoverageState,
    workflowRef: verificationPolicy.workflowRef,
    requiredChecks: [...verificationPolicy.requiredChecks],
    checks: verificationNodes.map(node => ({
      checkId: node.attributes.checkId,
      name: node.attributes.name ?? node.attributes.checkId,
      attempt: node.attributes.attempt ?? 0,
      commitSha: node.attributes.commitSha,
      conclusion: node.attributes.conclusion,
      evidenceIds: [...node.provenanceIds],
    })).sort((a, b) => a.name.localeCompare(b.name) || a.attempt - b.attempt || a.checkId.localeCompare(b.checkId)),
  } : undefined;
  const strongest = paths.reduce<Confidence>((best, path) =>
    confidenceOrder[path.confidence] > confidenceOrder[best] ? path.confidence : best, 'no_evidence');
  const sourceImpactState = incomplete ? 'unsupported' : strongest;
  const result = {
    schemaVersion: 1,
    scopeId: input.scopeId,
    organizationId: input.context.organizationId,
    repositoryId: input.context.repositoryId,
    analysisRunId: input.context.analysisRunId,
    commitSha: input.context.commitSha,
    contractDigest: input.context.contractDigest,
    graphDigest: input.digest,
    mode: input.context.mode,
    changeIds: [changeId],
    ruleSetVersion: impactRuleSetVersion,
    structuralSeverity: rule.severity,
    sourceImpactState,
    runtimeImpactState: 'not_assessed',
    testCoverageState,
    ...(verification ? { verification } : {}),
    affectedOperations: [...affectedOperations].sort(),
    affectedSdkOperations: [...affectedSdkOperations].sort(),
    discoveredTests: [...discoveredTests].sort(),
    paths: incomplete ? [] : paths,
    reasonCodes: [rule.reason, ...(incomplete ? ['TRAVERSAL_LIMIT_REACHED'] : []),
      ...(rule.scope === 'property' && !paths.some(path => path.propertyReference) ? ['PROPERTY_FLOW_NOT_PROVEN'] : [])],
    limitations: [...input.context.scope.limitations].sort(),
  } as const;
  const assessmentDigest = digest(result);
  return { ...result, assessmentId: digest(['impact', 1, assessmentDigest]), digest: assessmentDigest,
    createdAt: input.context.createdAt };
}
