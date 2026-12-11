import { createHash } from 'node:crypto';
import { GraphError, type Digest, type GraphContext, type GraphEdge, type GraphSnapshot, type NodeIdentity, type ProvenanceInput } from '@parallax/evidence-contracts';

const forbiddenKeys = new Set(['__proto__', 'prototype', 'constructor', 'token', 'secret',
  'authorization', 'password', 'privatekey', 'accesstoken', 'refreshtoken', 'apikey',
  'rawsource', 'sourcecontent', 'sourcecode', 'sourceexcerpt']);
export const compareText = (left: string, right: string): number => left < right ? -1 : left > right ? 1 : 0;
export const sortedUnique = (values: readonly string[]): string[] => [...new Set(values)].sort(compareText);

export function canonicalJson(input: unknown): string {
  let nodes = 0;
  let stringBytes = 0;
  function string(value: string): string {
    if (!value.isWellFormed() || /[\x00-\x1f\x7f]/u.test(value)) throw new GraphError('GRAPH_JSON_INVALID');
    const normalized = value.normalize('NFC');
    const encoded = JSON.stringify(normalized);
    stringBytes += Buffer.byteLength(encoded);
    if (stringBytes > 40 * 1024 * 1024) throw new GraphError('GRAPH_LIMIT_EXCEEDED');
    return encoded;
  }

  function encode(value: unknown, depth: number): string {
    if (++nodes > 2_000_000 || depth > 24) throw new GraphError('GRAPH_LIMIT_EXCEEDED');
    if (typeof value === 'string') return string(value);
    if (value === null || typeof value === 'boolean') return JSON.stringify(value);
    if (typeof value === 'number' && Number.isSafeInteger(value)) return JSON.stringify(value);
    if (typeof value !== 'object' || value === null) throw new GraphError('GRAPH_JSON_INVALID');
    if (Array.isArray(value)) {
      if (value.length > 35_000) throw new GraphError('GRAPH_LIMIT_EXCEEDED');
      const entries: string[] = [];
      if (Reflect.ownKeys(value).length !== value.length + 1) throw new GraphError('GRAPH_JSON_INVALID');
      for (let index = 0; index < value.length; index++) {
        const field = Object.getOwnPropertyDescriptor(value, index);
        if (!field || !('value' in field)) throw new GraphError('GRAPH_JSON_INVALID');
        entries.push(encode(field.value, depth + 1));
      }
      return `[${entries.join(',')}]`;
    }
    const prototype: unknown = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) throw new GraphError('GRAPH_JSON_INVALID');
    const fields = new Map<string, unknown>();
    for (const key of Reflect.ownKeys(value)) {
      if (typeof key !== 'string') throw new GraphError('GRAPH_JSON_INVALID');
      const normalized = key.normalize('NFC');
      const field = Object.getOwnPropertyDescriptor(value, key);
      if (!field?.enumerable || !('value' in field) || fields.has(normalized) ||
        forbiddenKeys.has(normalized.toLowerCase()) ||
        forbiddenKeys.has(normalized.toLowerCase().replace(/[-_ ]/gu, ''))) throw new GraphError('GRAPH_JSON_INVALID');
      fields.set(normalized, field.value);
    }
    return `{${[...fields.keys()].sort(compareText).map(key => `${string(key)}:${encode(fields.get(key), depth + 1)}`).join(',')}}`;
  }

  return encode(input, 0);
}

export function digest(input: unknown): Digest {
  return `sha256:${createHash('sha256').update(canonicalJson(input), 'utf8').digest('hex')}`;
}

export function normalizeRepositoryPath(input: string, rootAllowed = false): string {
  const path = input.replaceAll('\\', '/').normalize('NFC');
  const invalid = !input.isWellFormed() || path.length > 512 || /[\x00-\x1f\x7f:<>"|?*]/u.test(path);
  if (!invalid && path === '.' && rootAllowed) return path;
  if (invalid || path.split('/').some(segment => !segment || segment === '.' || segment === '..' ||
    /[. ]$/u.test(segment) || /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/iu.test(segment))) {
    throw new GraphError('GRAPH_PATH_INVALID');
  }
  return path;
}

export function scopeIdentity(context: GraphContext): Digest {
  const { schemaVersion, mode, organizationId, repositoryId, analysisRunId, commitSha, contractDigest,
    analyzerName, analyzerVersion, adapterName, adapterVersion } = context;
  return digest(['scope', schemaVersion, mode, organizationId, repositoryId, analysisRunId,
    commitSha, contractDigest, analyzerName, analyzerVersion, adapterName, adapterVersion]);
}

export function nodeIdentity(scopeId: Digest, { type, attributes }: NodeIdentity): Digest {
  return digest(['node', 1, scopeId, type, attributes]);
}

export function edgeIdentity(edge: Omit<GraphEdge, 'id'>): Digest {
  return digest(['edge', 1, edge.scopeId, edge.type, edge.source, edge.target, edge.provenanceId]);
}

export function provenanceIdentity(scopeId: Digest, input: ProvenanceInput): Digest {
  return digest(['provenance', 1, scopeId, { ...input, limitations: sortedUnique(input.limitations) }]);
}

export function stableContext({ createdAt: _createdAt, ...context }: GraphContext) {
  return { ...context, scope: { ...context.scope, includeRoots: sortedUnique(context.scope.includeRoots),
    excludeRoots: sortedUnique(context.scope.excludeRoots), languages: sortedUnique(context.scope.languages),
    limitations: sortedUnique(context.scope.limitations) } };
}

export function snapshotIdentity(snapshot: Omit<GraphSnapshot, 'digest'>): Digest {
  const byId = (a: { id: string }, b: { id: string }) => compareText(a.id, b.id);
  return digest({
    scopeId: snapshot.scopeId,
    finalizationState: snapshot.finalizationState,
    context: stableContext(snapshot.context),
    nodes: [...snapshot.nodes].sort(byId).map(node => ({ ...node, provenanceIds: sortedUnique(node.provenanceIds) })),
    edges: [...snapshot.edges].sort(byId),
    provenance: [...snapshot.provenance].sort(byId).map(({ generatedAt: _timestamp, ...record }) =>
      ({ ...record, limitations: sortedUnique(record.limitations) })),
  });
}
