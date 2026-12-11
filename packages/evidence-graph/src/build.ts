import { GraphError, type Digest, type EdgeType, type GraphContext, type GraphEdge, type GraphNode, type GraphSnapshot,
  type NodeIdentity, type Provenance, type ProvenanceInput } from '@parallax/evidence-contracts';
import { canonicalJson, compareText, digest, edgeIdentity, nodeIdentity, normalizeRepositoryPath, provenanceIdentity,
  scopeIdentity, snapshotIdentity, sortedUnique } from './identity.ts';
import { assertFinalizedGraph } from './validate.ts';

type FixtureEvidence = Omit<ProvenanceInput, 'artifactDigest' | 'artifactKind' | 'evidenceClass' | 'confidence'> & {
  confidence: 'probable' | 'uncertain' | 'unsupported' | 'no_evidence';
};
export type SyntheticGraphInput = {
  nodes: Array<{ key: string; node: NodeIdentity; evidence: FixtureEvidence }>;
  edges: Array<{ source: string; target: string; type: EdgeType; evidence: FixtureEvidence }>;
};

function normalizeNode(node: NodeIdentity): NodeIdentity {
  switch (node.type) {
    case 'source_file':
    case 'test_file':
      return { ...node, attributes: { ...node.attributes, path: normalizeRepositoryPath(node.attributes.path) } };
    case 'source_symbol':
    case 'call_site':
    case 'property_reference':
    case 'test_case':
      return { ...node, attributes: { ...node.attributes,
        location: { ...node.attributes.location, path: normalizeRepositoryPath(node.attributes.location.path) } } } as NodeIdentity;
    default:
      return node;
  }
}

function normalizeEvidence(evidence: FixtureEvidence): FixtureEvidence {
  const value = { ...evidence, limitations: sortedUnique(evidence.limitations) };
  if (value.location) value.location = { ...value.location, path: normalizeRepositoryPath(value.location.path) };
  return value;
}

type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
function deepFreeze<T>(value: T): DeepReadonly<T> {
  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value as DeepReadonly<T>;
}

/** Local fixture entry point. Repository reports require a separate authenticated normalization pipeline. */
export function buildSyntheticGraph(
  suppliedContext: Omit<GraphContext, 'reportDigest'> & { mode: 'synthetic_fixture' },
  suppliedInput: SyntheticGraphInput,
): DeepReadonly<GraphSnapshot> {
  if (suppliedContext.mode !== 'synthetic_fixture') throw new GraphError('GRAPH_SCOPE_MISMATCH');
  if (suppliedInput.nodes.length > 9_996 || suppliedInput.edges.length > 25_000) throw new GraphError('GRAPH_LIMIT_EXCEEDED');
  const rawInput = JSON.parse(canonicalJson(suppliedInput)) as SyntheticGraphInput;
  const input = {
    nodes: rawInput.nodes.map(({ key, node, evidence }) => ({ key, node: normalizeNode(node), evidence: normalizeEvidence(evidence) }))
      .sort((a, b) => compareText(a.key, b.key)),
    edges: [...new Map(rawInput.edges.map(edge => {
      const normalized = { ...edge, evidence: normalizeEvidence(edge.evidence) };
      return [canonicalJson(normalized), normalized] as const;
    }))].sort(([a], [b]) => compareText(a, b)).map(([, edge]) => edge),
  };
  const rawContext = JSON.parse(canonicalJson(suppliedContext)) as typeof suppliedContext;
  const scope = { ...rawContext.scope,
    includeRoots: sortedUnique(rawContext.scope.includeRoots.map(root => normalizeRepositoryPath(root, true))),
    excludeRoots: sortedUnique(rawContext.scope.excludeRoots.map(root => normalizeRepositoryPath(root, true))),
    languages: sortedUnique(rawContext.scope.languages), limitations: sortedUnique(rawContext.scope.limitations) };
  const context: GraphContext = { ...rawContext, scope, reportDigest: digest(input) };
  const scopeId = scopeIdentity(context);
  const provenance = new Map<Digest, Provenance>();
  const nodeByKey = new Map<string, GraphNode>();
  const contextEvidence = {
    producerName: context.analyzerName, producerVersion: context.analyzerVersion,
    ruleId: 'fixture.context', ruleVersion: '1', reasonCode: 'synthetic_fixture', confidence: 'uncertain', limitations: [],
  } satisfies FixtureEvidence;
  const contextNodes = [
    { key: '$repository', node: { type: 'repository', attributes: { locator: context.repositoryLocator } } },
    { key: '$commit', node: { type: 'commit', attributes: { sha: context.commitSha } } },
    { key: '$run', node: { type: 'analysis_run', attributes: { runId: context.analysisRunId } } },
    { key: '$contract', node: { type: 'contract_version', attributes: { version: context.contractVersionId ?? context.contractDigest } } },
  ] satisfies Array<{ key: string; node: NodeIdentity }>;

  function addEvidence(evidence: FixtureEvidence): Provenance {
    const payload: ProvenanceInput = { ...evidence,
      artifactDigest: context.reportDigest, artifactKind: 'fixture', evidenceClass: 'fixture' };
    const id = provenanceIdentity(scopeId, payload);
    const record: Provenance = { ...payload, id, schemaVersion: 1, scopeId, generatedAt: context.createdAt };
    provenance.set(id, record);
    return record;
  }

  for (const { key, node, evidence } of [...contextNodes.map(entry => ({ ...entry, evidence: contextEvidence })), ...input.nodes]) {
    if (!key || key.length > 160 || nodeByKey.has(key)) throw new GraphError('GRAPH_DUPLICATE');
    const record = addEvidence(evidence);
    nodeByKey.set(key, { ...node, id: nodeIdentity(scopeId, node), scopeId, provenanceIds: [record.id] });
  }
  const edges: GraphEdge[] = input.edges.map(({ source, target, type, evidence }) => {
    const from = nodeByKey.get(source);
    const to = nodeByKey.get(target);
    if (!from || !to) throw new GraphError('GRAPH_DANGLING_ENDPOINT');
    const { id: provenanceId, ruleId, ruleVersion, evidenceClass, confidence } = addEvidence(evidence);
    const edge = { source: from.id, target: to.id, type, scopeId, provenanceId, ruleId, ruleVersion, evidenceClass, confidence };
    return { ...edge, id: edgeIdentity(edge) };
  });
  const byId = (a: { id: string }, b: { id: string }) => compareText(a.id, b.id);
  const content = { context, finalizationState: 'finalized' as const, scopeId, nodes: [...nodeByKey.values()].sort(byId),
    edges: edges.sort(byId), provenance: [...provenance.values()].sort(byId) };
  const snapshot: GraphSnapshot = { ...content, digest: snapshotIdentity(content) };
  assertFinalizedGraph(snapshot, context);
  return deepFreeze(snapshot);
}
