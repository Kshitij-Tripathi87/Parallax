import { assertGraphShape, GraphError, type EdgeType, type EvidenceClass, type GraphContext, type GraphSnapshot,
  type NodeType, type SourceLocation } from '@parallax/evidence-contracts';
import { canonicalJson, edgeIdentity, nodeIdentity, normalizeRepositoryPath, provenanceIdentity, scopeIdentity,
  snapshotIdentity, stableContext } from './identity.ts';

const contractNodes: NodeType[] = ['contract_operation', 'contract_schema', 'contract_change'];
const sourceNodes: NodeType[] = ['source_file', 'source_symbol', 'call_site', 'property_reference', 'test_file', 'test_case'];
type Relation = { from: readonly NodeType[]; to: readonly NodeType[]; confirmed: readonly EvidenceClass[] };
const relations: Record<Exclude<EdgeType, 'SUPERSEDES'>, Relation> = {
  CONTAINS: { from: ['contract_version', 'sdk_package', 'sdk_version'], to: [...contractNodes, 'sdk_version', 'sdk_operation'], confirmed: ['contract_parser', 'adapter_rule'] },
  CHANGED_IN: { from: ['contract_operation', 'contract_schema'], to: ['contract_change'], confirmed: ['contract_parser'] },
  MAPS_TO: { from: ['contract_operation'], to: ['sdk_operation'], confirmed: ['adapter_rule'] },
  RETURNS_TYPE: { from: ['sdk_operation'], to: ['sdk_type'], confirmed: ['compiler_symbol'] },
  USES: { from: ['call_site'], to: ['sdk_operation'], confirmed: ['compiler_symbol'] },
  REFERENCES: { from: ['property_reference'], to: ['sdk_type'], confirmed: ['compiler_symbol'] },
  DERIVED_FROM: { from: [...contractNodes, ...sourceNodes], to: ['contract_version', 'source_file', 'analysis_run', 'call_site'], confirmed: ['contract_parser', 'source_location', 'compiler_symbol'] },
  ANALYZED_AT: { from: ['repository', ...sourceNodes], to: ['commit', 'analysis_run'], confirmed: ['source_location'] },
  COVERED_BY: { from: ['call_site', 'contract_operation'], to: ['test_case'], confirmed: ['test_reference'] },
  VERIFIED_BY: { from: ['commit'], to: ['verification_check'], confirmed: ['ci_verification'] },
};

function pathWithinScope(path: string, scope: GraphContext['scope']): void {
  if (normalizeRepositoryPath(path) !== path) throw new GraphError('GRAPH_PATH_INVALID');
  const includes = (root: string) => root === '.' || path === root || path.startsWith(`${root}/`);
  if (!scope.includeRoots.some(includes) || scope.excludeRoots.some(includes)) throw new GraphError('GRAPH_PATH_INVALID');
}

function validateLocation(location: SourceLocation, scope: GraphContext['scope']): void {
  pathWithinScope(location.path, scope);
  if (location.endLine < location.startLine ||
    (location.endLine === location.startLine && location.endColumn < location.startColumn)) {
    throw new GraphError('GRAPH_INVALID_PROVENANCE');
  }
}

const deterministicClasses = new Set<EvidenceClass>(['compiler_symbol', 'adapter_rule', 'contract_parser',
  'source_location', 'test_reference', 'ci_verification']);

/** Validates content and invariants. The authenticated context must come from the caller. */
export function assertFinalizedGraph(input: unknown, expectedContext: GraphContext): asserts input is GraphSnapshot {
  canonicalJson(input);
  assertGraphShape(input);
  if (input.finalizationState !== 'finalized') throw new GraphError('GRAPH_NOT_FINALIZED');
  const { context, scopeId } = input;
  if (scopeId !== scopeIdentity(context) ||
    canonicalJson(stableContext(context)) !== canonicalJson(stableContext(expectedContext))) {
    throw new GraphError('GRAPH_SCOPE_MISMATCH');
  }
  for (const root of [...context.scope.includeRoots, ...context.scope.excludeRoots]) {
    if (normalizeRepositoryPath(root, true) !== root) throw new GraphError('GRAPH_PATH_INVALID');
  }
  if (context.scope.fileCount > context.scope.limits.maxFiles) throw new GraphError('GRAPH_LIMIT_EXCEEDED');

  const evidence = new Map(input.provenance.map(record => [record.id, record]));
  const nodes = new Map(input.nodes.map(node => [node.id, node]));
  const edgeIds = new Set(input.edges.map(edge => edge.id));
  if (evidence.size !== input.provenance.length || nodes.size !== input.nodes.length ||
    edgeIds.size !== input.edges.length) throw new GraphError('GRAPH_DUPLICATE');
  for (const required of ['repository', 'commit', 'analysis_run', 'contract_version'] as const) {
    if (input.nodes.filter(node => node.type === required).length !== 1) throw new GraphError('GRAPH_INVALID_RELATION');
  }

  for (const record of input.provenance) {
    const { id, scopeId: recordScope, schemaVersion: _version, generatedAt: _timestamp, ...payload } = record;
    if (recordScope !== scopeId) throw new GraphError('GRAPH_SCOPE_MISMATCH');
    if (record.location) validateLocation(record.location, context.scope);
    const artifactMatches = {
      analysis_report: record.artifactDigest === context.reportDigest,
      canonical_contract: record.artifactDigest === context.contractDigest && record.contractPointer !== undefined,
      source_file: record.location?.contentDigest === record.artifactDigest,
      sdk_declaration: record.location?.contentDigest === record.artifactDigest,
      test_artifact: record.location?.contentDigest === record.artifactDigest,
      ci_verification: true,
      fixture: context.mode === 'synthetic_fixture',
    }[record.artifactKind];
    const producerMatches = (record.producerName === context.analyzerName && record.producerVersion === context.analyzerVersion) ||
      (record.producerName === context.adapterName && record.producerVersion === context.adapterVersion) ||
      (record.artifactKind === 'ci_verification' && context.mode === 'customer_authorized' &&
        record.producerName === 'github-actions');
    if (!artifactMatches || !producerMatches) throw new GraphError('GRAPH_INVALID_PROVENANCE');
    if (record.evidenceClass === 'contract_parser' && record.artifactKind !== 'canonical_contract' ||
      record.evidenceClass === 'adapter_rule' && (record.producerName !== context.adapterName ||
        record.producerVersion !== context.adapterVersion || !record.contractPointer) ||
      record.evidenceClass === 'test_reference' && record.artifactKind !== 'test_artifact' ||
      record.evidenceClass === 'compiler_symbol' && !['sdk_declaration', 'source_file'].includes(record.artifactKind) ||
      record.evidenceClass === 'fixture' && record.artifactKind !== 'fixture' ||
      record.evidenceClass === 'ci_verification' && record.artifactKind !== 'ci_verification') {
      throw new GraphError('GRAPH_INVALID_PROVENANCE');
    }
    if (id !== provenanceIdentity(scopeId, payload)) throw new GraphError('GRAPH_ID_MISMATCH');
    if (record.confidence === 'confirmed' && (context.mode === 'synthetic_fixture' || !deterministicClasses.has(record.evidenceClass))) {
      throw new GraphError('GRAPH_INVALID_CONFIDENCE');
    }
  }
  for (const node of input.nodes) {
    if (node.scopeId !== scopeId) throw new GraphError('GRAPH_SCOPE_MISMATCH');
    if (node.id !== nodeIdentity(scopeId, node)) throw new GraphError('GRAPH_ID_MISMATCH');
    if (new Set(node.provenanceIds).size !== node.provenanceIds.length ||
      node.provenanceIds.some(id => !evidence.has(id))) throw new GraphError('GRAPH_INVALID_PROVENANCE');
    if (node.type === 'contract_change' && node.attributes.contractDigest !== context.contractDigest ||
      node.type === 'commit' && node.attributes.sha !== context.commitSha ||
      node.type === 'repository' && node.attributes.locator !== context.repositoryLocator ||
      node.type === 'analysis_run' && node.attributes.runId !== context.analysisRunId) throw new GraphError('GRAPH_SCOPE_MISMATCH');
    if ('path' in node.attributes && (node.type === 'source_file' || node.type === 'test_file')) {
      pathWithinScope(node.attributes.path, context.scope);
    }
    if ('location' in node.attributes) validateLocation(node.attributes.location, context.scope);
  }

  const semanticEdges = new Set<string>();
  const supersedes = new Map<string, string[]>();
  const incoming = new Map<string, number>();
  for (const edge of input.edges) {
    if (edge.scopeId !== scopeId) throw new GraphError('GRAPH_SCOPE_MISMATCH');
    const source = nodes.get(edge.source);
    const target = nodes.get(edge.target);
    if (!source || !target) throw new GraphError('GRAPH_DANGLING_ENDPOINT');
    const record = evidence.get(edge.provenanceId);
    if (!record || record.ruleId !== edge.ruleId || record.ruleVersion !== edge.ruleVersion ||
      record.evidenceClass !== edge.evidenceClass || record.confidence !== edge.confidence) {
      throw new GraphError('GRAPH_INVALID_PROVENANCE');
    }
    if (edge.type === 'SUPERSEDES') {
      if (source.type !== target.type) throw new GraphError('GRAPH_INVALID_RELATION');
      if (!supersedes.has(source.id)) supersedes.set(source.id, []);
      supersedes.get(source.id)?.push(target.id);
      incoming.set(target.id, (incoming.get(target.id) ?? 0) + 1);
    } else {
      const relation = relations[edge.type];
      if (!relation.from.includes(source.type) || !relation.to.includes(target.type)) throw new GraphError('GRAPH_INVALID_RELATION');
      if (edge.type === 'CONTAINS' && !(
        source.type === 'contract_version' && contractNodes.includes(target.type) && edge.evidenceClass === 'contract_parser' ||
        source.type === 'sdk_package' && target.type === 'sdk_version' && edge.evidenceClass === 'adapter_rule' ||
        source.type === 'sdk_version' && target.type === 'sdk_operation' && edge.evidenceClass === 'adapter_rule'
      )) throw new GraphError('GRAPH_INVALID_RELATION');
      if (edge.type === 'DERIVED_FROM' && (target.type === 'call_site' || edge.evidenceClass === 'compiler_symbol') &&
        (source.type !== 'property_reference' || target.type !== 'call_site' ||
          !['compiler_symbol', 'fixture'].includes(edge.evidenceClass))) throw new GraphError('GRAPH_INVALID_RELATION');
      if (edge.confidence === 'confirmed' && !relation.confirmed.includes(edge.evidenceClass)) throw new GraphError('GRAPH_INVALID_CONFIDENCE');
      if (edge.type === 'VERIFIED_BY' && !(record.artifactKind === 'ci_verification' ||
        (record.artifactKind === 'fixture' && context.mode === 'synthetic_fixture')) ||
        edge.type === 'MAPS_TO' && !['adapter_rule', 'fixture'].includes(edge.evidenceClass) ||
        edge.type === 'USES' && !(edge.evidenceClass === 'compiler_symbol' && ['sdk_declaration', 'source_file'].includes(record.artifactKind) ||
          edge.evidenceClass === 'fixture' && context.mode === 'synthetic_fixture')) {
        throw new GraphError('GRAPH_INVALID_PROVENANCE');
      }
    }
    if (edge.id !== edgeIdentity(edge)) throw new GraphError('GRAPH_ID_MISMATCH');
    const semanticKey = `${edge.type}/${edge.source}/${edge.target}`;
    if (semanticEdges.has(semanticKey)) throw new GraphError('GRAPH_DUPLICATE');
    semanticEdges.add(semanticKey);
  }
  const queue = [...supersedes.keys()].filter(id => !incoming.has(id));
  for (let index = 0; index < queue.length; index++) {
    for (const target of supersedes.get(queue[index]) ?? []) {
      const remaining = (incoming.get(target) ?? 1) - 1;
      if (remaining) incoming.set(target, remaining);
      else {
        incoming.delete(target);
        queue.push(target);
      }
    }
  }
  if (incoming.size) throw new GraphError('GRAPH_CYCLE');
  if (input.digest !== snapshotIdentity(input)) throw new GraphError('GRAPH_ID_MISMATCH');
}
