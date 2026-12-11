import { canonicalJson, isObject, localTarget, type Json, type JsonObject } from './openapi.ts';
import { CliError } from './files.ts';

export type Classification = 'potentially_breaking' | 'likely_non_breaking' | 'informational' | 'review_required';
type Direction = 'request' | 'response';
type RecordChange = (rule: string, pointer: string, before: Json | undefined, after: Json | undefined, classification: Classification) => void;

export function escapePointer(key: string): string {
  return key.replaceAll('~', '~0').replaceAll('/', '~1');
}

function objectAtReference(document: JsonObject, value: Json | undefined): JsonObject | undefined {
  const seen = new Set<string>();
  while (isObject(value) && typeof value.$ref === 'string') {
    if (Object.keys(value).length !== 1 || seen.has(value.$ref) || seen.size >= 32) return undefined;
    seen.add(value.$ref);
    value = localTarget(document, value.$ref);
  }
  return isObject(value) ? value : undefined;
}

export function compareOperationSchemas(
  beforeDocument: JsonObject,
  afterDocument: JsonObject,
  before: { requestBody: Json; responses: Json },
  after: { requestBody: Json; responses: Json },
  pointer: string,
  recordChange: RecordChange,
  budget: { nodes: number },
): void {
  type Pair = readonly [JsonObject, JsonObject];
  function compareSchema(oldValue: Json | undefined, newValue: Json | undefined, at: string, direction: Direction, ancestry: readonly Pair[]): void {
    if (ancestry.length > 32) return; // The operation-level fingerprint still covers deeper and recursive shapes.
    const previous = objectAtReference(beforeDocument, oldValue);
    const next = objectAtReference(afterDocument, newValue);
    if (!previous || !next) return;
    if (ancestry.some(([a, b]) => a === previous && b === next)) return;
    if (++budget.nodes > 10_000) throw new CliError('Schema comparison exceeds the rule traversal limit.', 3);
    const children: readonly Pair[] = [...ancestry, [previous, next]];

    const report = (rule: string, location: string, a: Json | undefined, b: Json | undefined, classification: Classification) => {
      recordChange(`${direction}.schema.${rule}`, location, a, b, classification);
    };
    for (const keyword of ['type', 'format', 'pattern', 'nullable', 'readOnly', 'writeOnly']) {
      report(`${keyword}.changed`, `${at}/${keyword}`, previous[keyword], next[keyword], 'review_required');
    }
    if (Array.isArray(previous.enum) && Array.isArray(next.enum)) {
      const previousOptions = new Map(previous.enum.map(value => [canonicalJson(value), value]));
      const nextOptions = new Map(next.enum.map(value => [canonicalJson(value), value]));
      const removed = [...previousOptions].filter(([key]) => !nextOptions.has(key)).map(([, value]) => value);
      const added = [...nextOptions].filter(([key]) => !previousOptions.has(key)).map(([, value]) => value);
      if (removed.length) report('enum.removed', `${at}/enum`, removed, undefined,
        direction === 'request' ? 'potentially_breaking' : 'likely_non_breaking');
      if (added.length) report('enum.added', `${at}/enum`, undefined, added,
        direction === 'response' ? 'potentially_breaking' : 'likely_non_breaking');
    }

    const previousProperties = isObject(previous.properties) ? previous.properties : {};
    const nextProperties = isObject(next.properties) ? next.properties : {};
    const previousRequired = new Set(Array.isArray(previous.required) ? previous.required : []);
    const nextRequired = new Set(Array.isArray(next.required) ? next.required : []);
    const names = [...new Set([...Object.keys(previousProperties), ...Object.keys(nextProperties)])].sort();
    for (const name of names) {
      if (++budget.nodes > 10_000) throw new CliError('Schema comparison exceeds the rule traversal limit.', 3);
      const property = `${at}/properties/${escapePointer(name)}`;
      const wasPresent = Object.hasOwn(previousProperties, name);
      const isPresent = Object.hasOwn(nextProperties, name);
      const wasRequired = previousRequired.has(name);
      const isRequired = nextRequired.has(name);
      if (!isPresent) {
        report('property.removed', property, previousProperties[name], undefined,
          direction === 'response' ? 'potentially_breaking' : 'review_required');
        continue;
      }
      if (!wasPresent) {
        const classification = direction === 'response' ? 'likely_non_breaking'
          : isRequired ? 'potentially_breaking' : 'review_required';
        report('property.added', property, undefined, nextProperties[name], classification);
      }
      if (wasRequired !== isRequired) {
        const classification = (direction === 'request' ? isRequired : wasRequired)
          ? 'potentially_breaking' : 'likely_non_breaking';
        report('requiredness.changed', property, wasRequired, isRequired, classification);
      }
      if (wasPresent) compareSchema(previousProperties[name], nextProperties[name], property, direction, children);
    }
    compareSchema(previous.items, next.items, `${at}/items`, direction, children);
  }

  function compareContent(oldValue: Json | undefined, newValue: Json | undefined, at: string, direction: Direction): void {
    const oldContainer = objectAtReference(beforeDocument, oldValue);
    const newContainer = objectAtReference(afterDocument, newValue);
    if (!isObject(oldContainer?.content) || !isObject(newContainer?.content)) return;
    for (const mediaType of Object.keys(oldContainer.content).sort()) {
      if (!Object.hasOwn(newContainer.content, mediaType)) continue;
      const a = oldContainer.content[mediaType];
      const b = newContainer.content[mediaType];
      if (!isObject(a) || !isObject(b)) continue;
      compareSchema(a.schema, b.schema, `${at}/content/${escapePointer(mediaType)}/schema`, direction, []);
    }
  }

  compareContent(before.requestBody, after.requestBody, `${pointer}/requestBody`, 'request');
  if (!isObject(before.responses) || !isObject(after.responses)) return;
  for (const status of [...new Set([...Object.keys(before.responses), ...Object.keys(after.responses)])].sort()) {
    if (!/^(?:[1-5](?:\d{2}|XX)|default)$/u.test(status)) continue;
    const at = `${pointer}/responses/${escapePointer(status)}`;
    const previous = Object.hasOwn(before.responses, status) ? before.responses[status] : undefined;
    const next = Object.hasOwn(after.responses, status) ? after.responses[status] : undefined;
    if (previous === undefined) recordChange('response.status.added', at, undefined, next, 'review_required');
    else if (next === undefined) recordChange('response.status.removed', at, previous, undefined, 'potentially_breaking');
    else compareContent(previous, next, at, 'response');
  }
}
