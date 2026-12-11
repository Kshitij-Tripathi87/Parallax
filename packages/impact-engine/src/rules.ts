export const impactRuleSetVersion = '1';
export type StructuralSeverity = 'breaking' | 'potentially_breaking' | 'non_breaking' | 'informational' | 'unknown';
type Rule = { severity: StructuralSeverity; reason: string; scope: 'operation' | 'property' | 'other' };

const catalog = new Map<string, Rule>([
  ['operation.removed', { severity: 'breaking', reason: 'OPERATION_REMOVED', scope: 'operation' }],
  ['operation.added', { severity: 'non_breaking', reason: 'OPERATION_ADDED', scope: 'operation' }],
  ['operation.operationId.changed', { severity: 'potentially_breaking', reason: 'GENERATED_OPERATION_NAME_CHANGED', scope: 'operation' }],
  ['operation.deprecated.changed', { severity: 'informational', reason: 'DEPRECATION_CHANGED', scope: 'other' }],
  ['response.schema.property.removed', { severity: 'potentially_breaking', reason: 'RESPONSE_FIELD_REMOVED', scope: 'property' }],
  ['request.schema.property.removed', { severity: 'potentially_breaking', reason: 'REQUEST_FIELD_REMOVED', scope: 'property' }],
  ['response.schema.property.added', { severity: 'non_breaking', reason: 'RESPONSE_FIELD_ADDED', scope: 'property' }],
  ['request.schema.property.added', { severity: 'unknown', reason: 'REQUEST_FIELD_REQUIREDNESS_UNRESOLVED', scope: 'property' }],
  ['request.schema.enum.removed', { severity: 'potentially_breaking', reason: 'REQUEST_ENUM_NARROWED', scope: 'property' }],
  ['request.schema.enum.added', { severity: 'non_breaking', reason: 'REQUEST_ENUM_WIDENED', scope: 'property' }],
  ['response.schema.enum.removed', { severity: 'non_breaking', reason: 'RESPONSE_ENUM_NARROWED', scope: 'property' }],
  ['response.schema.enum.added', { severity: 'potentially_breaking', reason: 'RESPONSE_ENUM_WIDENED', scope: 'property' }],
  ['operation.security.changed', { severity: 'potentially_breaking', reason: 'OPERATION_AUTH_CHANGED', scope: 'other' }],
  ['security.schemes.changed', { severity: 'potentially_breaking', reason: 'SECURITY_SCHEME_CHANGED', scope: 'other' }],
]);

for (const direction of ['request', 'response']) {
  for (const keyword of ['type', 'requiredness', 'format', 'pattern', 'nullable', 'readOnly', 'writeOnly']) {
    catalog.set(`${direction}.schema.${keyword}.changed`, {
      severity: 'potentially_breaking', reason: `${direction.toUpperCase()}_SCHEMA_REVIEW_REQUIRED`, scope: 'property',
    });
  }
}

export function classifyStructuralChange(ruleId: string): Rule {
  return { ...(catalog.get(ruleId) ?? { severity: 'unknown', reason: 'UNSUPPORTED_CHANGE_RULE', scope: 'other' }) };
}
