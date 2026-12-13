import {
  GraphError, type Digest, type EdgeType, type GraphContext, type GraphEdge, type GraphNode,
  type GraphSnapshot, type NodeIdentity, type Provenance, type ProvenanceInput,
} from '@parallax/evidence-contracts';
import {
  canonicalJson, compareText, edgeIdentity, nodeIdentity, normalizeRepositoryPath, provenanceIdentity,
  scopeIdentity, snapshotIdentity, sortedUnique,
} from './identity.ts';
import { assertFinalizedGraph } from './validate.ts';

export type CustomerContractChange = {
  id: Digest;
  ruleId: string;
  pointer: string;
  operation: string | null;
};

const methods = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS', 'TRACE']);

type GraphNodeInput = { key: string; node: NodeIdentity; evidence: ProvenanceInput };

function normalizedContext(supplied: GraphContext): GraphContext {
  const raw = JSON.parse(canonicalJson(supplied)) as GraphContext;
  return {
    ...raw,
    scope: {
      ...raw.scope,
      includeRoots: sortedUnique(raw.scope.includeRoots.map(root => normalizeRepositoryPath(root, true))),
      excludeRoots: sortedUnique(raw.scope.excludeRoots.map(root => normalizeRepositoryPath(root, true))),
      languages: sortedUnique(raw.scope.languages),
      limitations: sortedUnique(raw.scope.limitations),
    },
  };
}

/**
 * Builds a real customer-authorized graph from deterministic OpenAPI diff output.
 * It deliberately emits no SDK/source/test relationships: those require compiler
 * and adapter evidence and must be supplied by a separate qualified analyzer.
 */
export function buildCustomerContractGraph(
  suppliedContext: GraphContext,
  changes: readonly CustomerContractChange[],
): GraphSnapshot {
  if (suppliedContext.mode !== 'customer_authorized') throw new GraphError('GRAPH_SCOPE_MISMATCH');
  if (changes.length > 9_900) throw new GraphError('GRAPH_LIMIT_EXCEEDED');
  const context = normalizedContext(suppliedContext);
  const scopeId = scopeIdentity(context);
  const provenance = new Map<Digest, Provenance>();
  const nodes = new Map<string, GraphNode>();
  const edges: GraphEdge[] = [];

  function evidence(input: ProvenanceInput): Provenance {
    const normalized = { ...input, limitations: sortedUnique(input.limitations),
      ...(input.location ? { location: { ...input.location,
        path: normalizeRepositoryPath(input.location.path) } } : {}) };
    const id = provenanceIdentity(scopeId, normalized);
    const existing = provenance.get(id);
    if (existing) return existing;
    const record: Provenance = {
      ...normalized, id, schemaVersion: 1, scopeId, generatedAt: context.createdAt,
    };
    provenance.set(id, record);
    return record;
  }

  const contextEvidence: ProvenanceInput = {
    artifactDigest: context.reportDigest,
    artifactKind: 'analysis_report',
    producerName: context.analyzerName,
    producerVersion: context.analyzerVersion,
    ruleId: 'report.context',
    ruleVersion: '1',
    evidenceClass: 'user_assertion',
    confidence: 'uncertain',
    reasonCode: 'REPORT_CONTEXT_BOUND_TO_COMMIT',
    limitations: ['Context fields are bound to the signed CI identity at hosted intake.'],
  };
  const contractEvidence = (pointer: string, ruleId: string): ProvenanceInput => ({
    artifactDigest: context.contractDigest,
    artifactKind: 'canonical_contract',
    producerName: context.analyzerName,
    producerVersion: context.analyzerVersion,
    ruleId,
    ruleVersion: '2',
    evidenceClass: 'contract_parser',
    confidence: 'confirmed',
    reasonCode: 'OPENAPI_STRUCTURAL_DIFF',
    limitations: [],
    contractPointer: pointer || '/',
  });

  function addNode(key: string, node: NodeIdentity, proof: ProvenanceInput): GraphNode {
    const existing = nodes.get(key);
    if (existing) return existing;
    const normalized: NodeIdentity = node.type === 'source_file' || node.type === 'test_file'
      ? { ...node, attributes: { ...node.attributes, path: normalizeRepositoryPath(node.attributes.path) } }
      : node;
    const record = evidence(proof);
    const value: GraphNode = {
      ...normalized,
      id: nodeIdentity(scopeId, normalized),
      scopeId,
      provenanceIds: [record.id],
    };
    nodes.set(key, value);
    return value;
  }

  function addEdge(source: GraphNode, target: GraphNode, type: EdgeType, proof: ProvenanceInput): void {
    const record = evidence(proof);
    const edge = {
      source: source.id,
      target: target.id,
      type,
      scopeId,
      provenanceId: record.id,
      ruleId: record.ruleId,
      ruleVersion: record.ruleVersion,
      evidenceClass: record.evidenceClass,
      confidence: record.confidence,
    };
    edges.push({ ...edge, id: edgeIdentity(edge) });
  }

  const repository = addNode('$repository', {
    type: 'repository', attributes: { locator: context.repositoryLocator },
  }, contextEvidence);
  const commit = addNode('$commit', {
    type: 'commit', attributes: { sha: context.commitSha },
  }, contextEvidence);
  const run = addNode('$run', {
    type: 'analysis_run', attributes: { runId: context.analysisRunId },
  }, contextEvidence);
  const version = addNode('$contract-version', {
    type: 'contract_version', attributes: { version: context.contractVersionId ?? context.contractDigest },
  }, contractEvidence('/', 'contract.version'));

  addEdge(repository, commit, 'ANALYZED_AT', contextEvidence);
  addEdge(repository, run, 'ANALYZED_AT', contextEvidence);

  const seen = new Set<string>();
  for (const change of [...changes].sort((a, b) => compareText(a.id, b.id))) {
    if (!/^sha256:[a-f0-9]{64}$/u.test(change.id) || !change.ruleId ||
      change.ruleId.length > 160 || !change.pointer.startsWith('/') ||
      change.pointer.length > 2048 || seen.has(change.id)) {
      throw new GraphError('GRAPH_SCHEMA_INVALID');
    }
    seen.add(change.id);
    const changeNode = addNode(`change:${change.id}`, {
      type: 'contract_change',
      attributes: { changeId: change.id, ruleId: change.ruleId, pointer: change.pointer,
        contractDigest: context.contractDigest },
    }, contractEvidence(change.pointer, change.ruleId));

    const schemaNode = addNode(`schema:${change.pointer}`, {
      type: 'contract_schema', attributes: { pointer: change.pointer },
    }, contractEvidence(change.pointer, change.ruleId));
    addEdge(version, schemaNode, 'CONTAINS', contractEvidence(change.pointer, change.ruleId));
    addEdge(schemaNode, changeNode, 'CHANGED_IN', contractEvidence(change.pointer, change.ruleId));
    addEdge(changeNode, version, 'DERIVED_FROM', contractEvidence(change.pointer, change.ruleId));

    if (change.operation) {
      const firstSpace = change.operation.indexOf(' ');
      const method = change.operation.slice(0, firstSpace);
      const path = change.operation.slice(firstSpace + 1);
      if (firstSpace > 0 && methods.has(method) && path.startsWith('/')) {
        const operationPointer = change.pointer.split('/').slice(0, 4).join('/');
        const operationNode = addNode(`operation:${method}:${path}`, {
          type: 'contract_operation',
          attributes: { method: method as 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS' | 'TRACE',
            path, pointer: operationPointer || change.pointer },
        }, contractEvidence(operationPointer || change.pointer, 'contract.operation'));
        addEdge(version, operationNode, 'CONTAINS', contractEvidence(operationPointer || change.pointer, 'contract.operation'));
      }
    }
  }

  const byId = (a: { id: string }, b: { id: string }) => compareText(a.id, b.id);
  const content = {
    context,
    finalizationState: 'finalized' as const,
    scopeId,
    nodes: [...nodes.values()].sort(byId),
    edges: [...edges].sort(byId),
    provenance: [...provenance.values()].sort(byId),
  };
  const snapshot: GraphSnapshot = { ...content, digest: snapshotIdentity(content) };
  assertFinalizedGraph(snapshot, context);
  return snapshot;
}
