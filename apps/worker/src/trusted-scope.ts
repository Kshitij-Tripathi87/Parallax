import type { GraphNode, GraphSnapshot } from '@parallax/evidence-contracts';

export type TrustedGraphScopePolicy = {
  analyzerName: string | null;
  analyzerVersion: string | null;
  adapterName: string | null;
  adapterVersion: string | null;
  includeRoots: readonly string[] | null;
  excludeRoots: readonly string[] | null;
  allowedLanguages: readonly string[] | null;
  requiredLimitations: readonly string[] | null;
  maxFiles: number | null;
  maxFileBytes: number | null;
  maxTotalBytes: number | null;
};

function uniqueValues(values: readonly string[], allowEmpty = false): boolean {
  return (allowEmpty || values.length > 0) &&
    values.every(value => typeof value === 'string' && value.length > 0 && value.trim() === value) &&
    new Set(values).size === values.length;
}

function sameMembers(actual: readonly string[], expected: readonly string[], allowEmpty = false): boolean {
  return uniqueValues(actual, allowEmpty) && uniqueValues(expected, allowEmpty) &&
    actual.length === expected.length && actual.every(value => expected.includes(value));
}

function filePath(node: GraphNode): string | null {
  if (node.type === 'source_file' || node.type === 'test_file') return node.attributes.path;
  if (node.type === 'source_symbol' || node.type === 'call_site' ||
    node.type === 'property_reference' || node.type === 'test_case') return node.attributes.location.path;
  return null;
}

/** Compare a customer graph against policy stored on its trusted workflow row. */
export function matchesTrustedGraphScope(graph: GraphSnapshot, policy: TrustedGraphScopePolicy): boolean {
  if (!policy.analyzerName || !policy.analyzerVersion || !policy.adapterName || !policy.adapterVersion ||
    !policy.includeRoots || !policy.excludeRoots || !policy.allowedLanguages || !policy.requiredLimitations ||
    !Number.isSafeInteger(policy.maxFiles) || !Number.isSafeInteger(policy.maxFileBytes) ||
    !Number.isSafeInteger(policy.maxTotalBytes) ||
    (policy.maxFiles ?? 0) < 1 || (policy.maxFileBytes ?? 0) < 1 || (policy.maxTotalBytes ?? 0) < 1) return false;

  const { context, nodes } = graph;
  const scope = context.scope;
  if (context.analyzerName !== policy.analyzerName || context.analyzerVersion !== policy.analyzerVersion ||
    context.adapterName !== policy.adapterName || context.adapterVersion !== policy.adapterVersion) return false;

  if (!sameMembers(scope.includeRoots, policy.includeRoots) ||
    !sameMembers(scope.excludeRoots, policy.excludeRoots, true) ||
    !uniqueValues(policy.allowedLanguages) || !uniqueValues(scope.languages) ||
    !scope.languages.every(language => policy.allowedLanguages!.includes(language)) ||
    !uniqueValues(scope.limitations, true) ||
    !policy.requiredLimitations.every(limitation => scope.limitations.includes(limitation))) return false;

  if (!Number.isSafeInteger(scope.fileCount) || scope.fileCount < 0 || scope.fileCount > policy.maxFiles! ||
    !Number.isSafeInteger(scope.limits.maxFiles) || scope.limits.maxFiles > policy.maxFiles! ||
    !Number.isSafeInteger(scope.limits.maxFileBytes) || scope.limits.maxFileBytes > policy.maxFileBytes! ||
    !Number.isSafeInteger(scope.limits.maxTotalBytes) || scope.limits.maxTotalBytes > policy.maxTotalBytes!) return false;

  const observedFiles = new Set(nodes.map(filePath).filter((path): path is string => path !== null));
  return observedFiles.size <= scope.fileCount;
}
