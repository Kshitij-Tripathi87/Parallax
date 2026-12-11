import { fingerprint, isObject, localTarget, referenceFingerprint, type Json, type JsonObject } from './openapi.ts';
import { CliError } from './files.ts';
import { compareOperationSchemas, escapePointer, type Classification } from './schema-changes.ts';

const methods = ['delete', 'get', 'head', 'options', 'patch', 'post', 'put', 'trace'];
const fields = ['operationId', 'parameters', 'requestBody', 'responses', 'security', 'deprecated', 'callbacks'] as const;
const limitations = [
  'Results cover HTTP operations under paths and the listed rule families.',
  'Schema, parameter, response and security changes require review of compatibility.',
  'Source impact and test coverage are unsupported in this command.',
];

function operations(document: JsonObject) {
  const result = new Map<string, { facets: Record<(typeof fields)[number], Json>; pointer: string }>();
  if (!isObject(document.paths)) return result;
  for (const path of Object.keys(document.paths).sort()) {
    const pathItem = document.paths[path];
    if (!path.startsWith('/') || !isObject(pathItem)) continue;
    let item: Json = pathItem;
    const visited = new Set<string>();
    while (isObject(item) && typeof item.$ref === 'string') {
      if (visited.size >= 64 || visited.has(item.$ref) || Object.keys(item).length > 1) {
        throw new CliError('Path item reference is cyclic, too deep, or has unsupported siblings.', 3);
      }
      visited.add(item.$ref);
      item = localTarget(document, item.$ref);
    }
    if (!isObject(item)) throw new CliError('Reference does not resolve to a path item.', 3);
    for (const method of methods) {
      const operation = item[method];
      if (!isObject(operation)) continue;
      result.set(`${method.toUpperCase()} ${path}`, {
        pointer: `/paths/${escapePointer(path)}/${method}`,
        facets: {
          operationId: operation.operationId ?? null,
          parameters: { path: item.parameters ?? [], operation: operation.parameters ?? [] },
          requestBody: operation.requestBody ?? null,
          responses: operation.responses ?? null,
          security: operation.security ?? document.security ?? [],
          deprecated: operation.deprecated ?? false,
          callbacks: operation.callbacks ?? null,
        },
      });
    }
  }
  return result;
}

export function diffContracts(before: JsonObject, after: JsonObject, sourceId: string | null = null) {
  const baseline = operations(before);
  const candidate = operations(after);
  const changes: Array<{
    id: string;
    rule: string;
    operation: string | null;
    pointer: string;
    beforeHash: string | null;
    afterHash: string | null;
    classification: Classification;
  }> = [];
  const budget = { nodes: 0 };
  const schemaBudget = { nodes: 0 };
  const baselineHash = fingerprint(before);
  const candidateHash = fingerprint(after);
  const record = (rule: string, operation: string | null, pointer: string, beforeHash: string | null, afterHash: string | null, classification: Classification) => {
    if (beforeHash === afterHash) return;
    const data = { rule, operation, pointer, beforeHash, afterHash, classification };
    changes.push({ id: fingerprint({ ...data, ruleVersion: 2, sourceId, baselineHash, candidateHash }), ...data });
  };

  for (const key of [...new Set([...baseline.keys(), ...candidate.keys()])].sort()) {
    const previous = baseline.get(key);
    const next = candidate.get(key);
    if (!previous && next) {
      record('operation.added', key, next.pointer, null, referenceFingerprint(after, next.facets, budget), 'likely_non_breaking');
    } else if (previous && !next) {
      record('operation.removed', key, previous.pointer, referenceFingerprint(before, previous.facets, budget), null, 'potentially_breaking');
    } else if (previous && next) {
      for (const field of fields) {
        const classification = field === 'deprecated' ? 'informational'
          : field === 'operationId' ? 'potentially_breaking' : 'review_required';
        const pointer = field === 'parameters' || field === 'security' ? next.pointer : `${next.pointer}/${field}`;
        record(`operation.${field}.changed`, key, pointer,
          referenceFingerprint(before, previous.facets[field], budget),
          referenceFingerprint(after, next.facets[field], budget),
          classification);
      }
      compareOperationSchemas(before, after, previous.facets, next.facets, next.pointer,
        (rule, pointer, a, b, classification) => {
          record(rule, key, pointer, a === undefined ? null : fingerprint(a), b === undefined ? null : fingerprint(b), classification);
        }, schemaBudget);
    }
  }

  const schemes = (doc: JsonObject) => isObject(doc.components) ? doc.components.securitySchemes ?? null : null;
  record('security.schemes.changed', null, '/components/securitySchemes',
    referenceFingerprint(before, schemes(before), budget),
    referenceFingerprint(after, schemes(after), budget), 'review_required');

  return {
    schemaVersion: 1,
    analysisKind: 'local_contract_diff',
    sourceId,
    ruleVersion: 2,
    canonicalizerVersion: 1,
    baselineHash,
    candidateHash,
    changes,
    limitations,
  };
}
