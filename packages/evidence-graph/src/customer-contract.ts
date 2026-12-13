import type {
  Confidence, Digest, EdgeType, GraphContext, GraphEdge, GraphNode, GraphSnapshot,
  NodeIdentity, Provenance, ProvenanceInput, SourceLocation,
} from '@parallax/evidence-contracts';
import { GraphError } from '@parallax/evidence-contracts';
import { assertFinalizedGraph } from './validate.ts';
import {
  digest, edgeIdentity, nodeIdentity, provenanceIdentity, scopeIdentity, snapshotIdentity,
} from './identity.ts';

export type ContractChange = {
  id: string;
  rule: string;
  operation: string | null;
  pointer: string;
};
export type CustomerSdkOperationMapping = {
  operation: string;
  packageName: string;
  packageVersion: string;
  packageIntegrity: string;
  symbol: string;
};

export type CustomerSdkCallSite = {
  operation: string;
  location: SourceLocation;
  symbol: string;
};

export type CustomerContractGraphInput = {
  context: GraphContext;
  contractVersion: string;
  changes: readonly ContractChange[];
  reportDigestInput: unknown;
  limitations: readonly string[];
  sdkMappings?: readonly CustomerSdkOperationMapping[];
  sdkCalls?: readonly CustomerSdkCallSite[];
};

/**
 * Builds a customer-authorized graph for deterministic OpenAPI contract analysis.
 * It intentionally does not create source/SDK/test nodes or claim application impact.
 * The caller must provide identity values from its configured workspace and GitHub job.
 */
export function buildCustomerContractGraph(input: CustomerContractGraphInput): GraphSnapshot {
  const { context: supplied, contractVersion, changes, limitations, sdkMappings = [], sdkCalls = [] } = input;
  if (supplied.mode !== 'customer_authorized' || !supplied.contractVersionId ||
    !supplied.organizationId || !supplied.repositoryId || !supplied.analysisRunId ||
    !supplied.commitSha || !supplied.contractDigest.startsWith('sha256:') ||
    !/^[0-9a-f]{64}$/u.test(supplied.contractDigest.slice(7))) {
    throw new GraphError('GRAPH_SCOPE_MISMATCH');
  }
  if (!contractVersion || contractVersion.length > 256 || changes.length > 16 || sdkMappings.length > 32 || sdkCalls.length > 512 ||
    limitations.length === 0 || limitations.some(value => !/^[A-Za-z0-9][A-Za-z0-9._:@/-]*$/u.test(value)) || new Set(changes.map(change => change.id)).size !== changes.length) {
    throw new GraphError('GRAPH_LIMIT_EXCEEDED');
  }
  for (const change of changes) {
    if (!/^sha256:[0-9a-f]{64}$/u.test(change.id) || !change.rule || !change.pointer ||
      change.pointer.length > 2048) throw new GraphError('GRAPH_SCHEMA_INVALID');
  }
  const context: GraphContext = {
    ...supplied,
    reportDigest: digest(input.reportDigestInput),
    scope: {
      ...supplied.scope,
      includeRoots: [...supplied.scope.includeRoots].sort(),
      excludeRoots: [...supplied.scope.excludeRoots].sort(),
      languages: [...supplied.scope.languages].sort(),
      limitations: [...new Set([...supplied.scope.limitations, ...limitations])].sort(),
    },
  };
  const scopeId = scopeIdentity(context);
  const provenance = new Map<Digest, Provenance>();
  const nodes = new Map<Digest, GraphNode>();
  const edges: GraphEdge[] = [];

  function evidence(payload: ProvenanceInput): Provenance {
    const id = provenanceIdentity(scopeId, payload);
    const existing = provenance.get(id);
    if (existing) return existing;
    const record: Provenance = {
      ...payload, id, scopeId, schemaVersion: 1, generatedAt: context.createdAt,
    };
    provenance.set(id, record);
    return record;
  }

  const reportEvidence = evidence({
    artifactDigest: context.reportDigest,
    artifactKind: 'analysis_report',
    producerName: context.analyzerName,
    producerVersion: context.analyzerVersion,
    ruleId: 'openapi.contract_pair_diff',
    ruleVersion: '1',
    evidenceClass: 'heuristic',
    confidence: 'uncertain',
    reasonCode: 'PAIRWISE_CONTRACT_DIFF',
    limitations: [...limitations],
  });
  const candidateEvidence = evidence({
    artifactDigest: context.contractDigest,
    artifactKind: 'canonical_contract',
    producerName: context.analyzerName,
    producerVersion: context.analyzerVersion,
    ruleId: 'openapi.contract.version',
    ruleVersion: '1',
    evidenceClass: 'contract_parser',
    confidence: 'confirmed',
    reasonCode: 'VALIDATED_OPENAPI_CONTRACT',
    limitations: [...limitations],
    contractPointer: '/info/version',
  });

  function addNode(identity: NodeIdentity, record: Provenance): GraphNode {
    const id = nodeIdentity(scopeId, identity);
    const existing = nodes.get(id);
    if (existing) {
      if (!existing.provenanceIds.includes(record.id)) existing.provenanceIds.push(record.id);
      return existing;
    }
    const node = { ...identity, id, scopeId, provenanceIds: [record.id] } as GraphNode;
    nodes.set(id, node);
    return node;
  }

  function addEdge(source: GraphNode, target: GraphNode, type: EdgeType,
    record: Provenance, confidence: Confidence): void {
    const payload = {
      source: source.id, target: target.id, type, scopeId,
      provenanceId: record.id, ruleId: record.ruleId, ruleVersion: record.ruleVersion,
      evidenceClass: record.evidenceClass, confidence,
    };
    edges.push({ ...payload, id: edgeIdentity(payload) });
  }

  const repository = addNode({ type: 'repository', attributes: { locator: context.repositoryLocator } }, reportEvidence);
  const commit = addNode({ type: 'commit', attributes: { sha: context.commitSha } }, reportEvidence);
  const run = addNode({ type: 'analysis_run', attributes: { runId: context.analysisRunId } }, reportEvidence);
  const contract = addNode({ type: 'contract_version', attributes: { version: contractVersion } }, candidateEvidence);
  addEdge(repository, commit, 'ANALYZED_AT', reportEvidence, 'uncertain');
  addEdge(repository, run, 'ANALYZED_AT', reportEvidence, 'uncertain');

  const operations = new Map<string, GraphNode>();
  const connectedChanges = new Set<string>();
  for (const change of changes) {
    if (!change.operation) continue;
    const match = /^([A-Z]+) (\S.*)$/u.exec(change.operation);
    if (!match || !['GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS','TRACE'].includes(match[1])) continue;
    const method = match[1] as 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS' | 'TRACE';
    const path = match[2];
    const key = `${method} ${path}`;
    let operation = operations.get(key);
    if (!operation) {
      const pointer = `/paths/${path.replaceAll('~','~0').replaceAll('/','~1')}/${method.toLowerCase()}`;
      operation = addNode({
        type: 'contract_operation', attributes: { method, path, pointer },
      }, reportEvidence);
      operations.set(key, operation);
      addEdge(contract, operation, 'CONTAINS', reportEvidence, 'uncertain');
    }
    const node = addNode({
      type: 'contract_change',
      attributes: {
        changeId: change.id as Digest,
        ruleId: change.rule,
        pointer: change.pointer,
        contractDigest: context.contractDigest,
      },
    }, reportEvidence);
    addEdge(operation, node, 'CHANGED_IN', reportEvidence, 'uncertain');
    connectedChanges.add(change.id);
  }
  const sdkOperations = new Map<string, GraphNode>();
  const packageVersions = new Map<string, { packageNode: GraphNode; versionNode: GraphNode }>();
  for (const mapping of sdkMappings) {
    if (!/^POST \/v1\/[A-Za-z0-9_/-]+$/u.test(mapping.operation) ||
      !mapping.packageName || mapping.packageName.length > 120 ||
      !mapping.packageVersion || mapping.packageVersion.length > 120 ||
      !/^sha512-[A-Za-z0-9+/]+={0,2}$/u.test(mapping.packageIntegrity) ||
      mapping.packageIntegrity.length > 256 ||
      !mapping.symbol || mapping.symbol.length > 160) {
      throw new GraphError('GRAPH_SCHEMA_INVALID');
    }
    const operation = operations.get(mapping.operation);
    if (!operation || operation.type !== 'contract_operation') continue;
    const packageKey = `${mapping.packageName}@${mapping.packageVersion}/${mapping.packageIntegrity}`;
    let pkg = packageVersions.get(packageKey);
    if (!pkg) {
      const pinEvidence = evidence({
        artifactDigest: context.reportDigest,
        artifactKind: 'analysis_report',
        producerName: context.adapterName,
        producerVersion: context.adapterVersion,
        ruleId: 'sdk.package.pin',
        ruleVersion: '1',
        evidenceClass: 'adapter_rule',
        confidence: 'confirmed',
        reasonCode: 'SDK_PACKAGE_LOCK_PINNED',
        limitations: [...limitations],
        contractPointer: '/info/version',
      });
      const packageNode = addNode({ type: 'sdk_package', attributes: { packageName: mapping.packageName } }, pinEvidence);
      const versionNode = addNode({
        type: 'sdk_version',
        attributes: { packageName: mapping.packageName, version: mapping.packageVersion, integrity: mapping.packageIntegrity },
      }, pinEvidence);
      addEdge(packageNode, versionNode, 'CONTAINS', pinEvidence, 'confirmed');
      pkg = { packageNode, versionNode };
      packageVersions.set(packageKey, pkg);
    }
    const routeEvidence = evidence({
      artifactDigest: context.reportDigest,
      artifactKind: 'analysis_report',
      producerName: context.adapterName,
      producerVersion: context.adapterVersion,
      ruleId: 'sdk.openapi.route.map',
      ruleVersion: '1',
      evidenceClass: 'adapter_rule',
      confidence: 'confirmed',
      reasonCode: 'PINNED_SDK_HTTP_ENDPOINT',
      limitations: [...limitations],
      contractPointer: operation.attributes.pointer,
    });
    const sdkOperation = addNode({ type: 'sdk_operation', attributes: { symbol: mapping.symbol } }, routeEvidence);
    addEdge(pkg.versionNode, sdkOperation, 'CONTAINS', routeEvidence, 'confirmed');
    addEdge(operation, sdkOperation, 'MAPS_TO', routeEvidence, 'confirmed');
    sdkOperations.set(mapping.operation, sdkOperation);
  }

  const sourceNodes = new Map<string, GraphNode>();
  for (const call of sdkCalls) {
    const sdkOperation = sdkOperations.get(call.operation);
    if (!sdkOperation) continue;
    const location = call.location;
    if (!location || !call.symbol || call.symbol.length > 160 ||
      location.symbol !== call.symbol || !/^sha256:[0-9a-f]{64}$/u.test(location.contentDigest) ||
      location.path.length > 512 || location.startLine < 1 || location.startColumn < 1 ||
      location.endLine < location.startLine || location.endColumn < 1) {
      throw new GraphError('GRAPH_INVALID_PROVENANCE');
    }
    const compilerEvidence = evidence({
      artifactDigest: location.contentDigest,
      artifactKind: 'source_file',
      producerName: context.adapterName,
      producerVersion: context.adapterVersion,
      ruleId: 'typescript.sdk.call',
      ruleVersion: '1',
      evidenceClass: 'compiler_symbol',
      confidence: 'confirmed',
      reasonCode: 'SDK_CALL_SIGNATURE_RESOLVED',
      limitations: [...limitations],
      location,
    });
    const fileKey = `${location.path}/${location.contentDigest}`;
    let sourceFile = sourceNodes.get(fileKey);
    if (!sourceFile) {
      sourceFile = addNode({
        type: 'source_file',
        attributes: { path: location.path, digest: location.contentDigest },
      }, compilerEvidence);
      const locationEvidence = evidence({
        artifactDigest: location.contentDigest,
        artifactKind: 'source_file',
        producerName: context.adapterName,
        producerVersion: context.adapterVersion,
        ruleId: 'source.file.commit-bound',
        ruleVersion: '1',
        evidenceClass: 'source_location',
        confidence: 'confirmed',
        reasonCode: 'SOURCE_FILE_HASHED_AT_COMMIT',
        limitations: [...limitations],
        location,
      });
      addNode({ type: 'source_file', attributes: { path: location.path, digest: location.contentDigest } }, locationEvidence);
      addEdge(sourceFile, commit, 'ANALYZED_AT', locationEvidence, 'confirmed');
      sourceNodes.set(fileKey, sourceFile);
    } else if (!sourceFile.provenanceIds.includes(compilerEvidence.id)) {
      sourceFile.provenanceIds.push(compilerEvidence.id);
    }
    const callSite = addNode({
      type: 'call_site',
      attributes: { location, symbol: call.symbol },
    }, compilerEvidence);
    addEdge(callSite, sdkOperation, 'USES', compilerEvidence, 'confirmed');
  }

  // Non-operation changes (for example security scheme changes) remain first-class nodes.
  for (const change of changes) {
    if (connectedChanges.has(change.id)) continue;
    addNode({
      type: 'contract_change',
      attributes: {
        changeId: change.id as Digest,
        ruleId: change.rule,
        pointer: change.pointer,
        contractDigest: context.contractDigest,
      },
    }, reportEvidence);
  }

  const content = {
    context,
    finalizationState: 'finalized' as const,
    scopeId,
    nodes: [...nodes.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
    edges: edges.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
    provenance: [...provenance.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
  };
  const snapshot: GraphSnapshot = { ...content, digest: snapshotIdentity(content) };
  assertFinalizedGraph(snapshot, context);
  return snapshot;
}
