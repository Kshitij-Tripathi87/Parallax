import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import type { ErrorObject, ValidateFunction } from 'ajv';
import { parseDocument } from 'yaml';
import { CliError, readBounded } from './files.ts';

const require = createRequire(import.meta.url);
const { openapiV3, openapiV31 } = require('@apidevtools/openapi-schemas');
const Draft04 = require('ajv-draft-04');
const Draft2020 = require('ajv/dist/2020');
const addFormats = require('ajv-formats');
const validators: Record<string, ValidateFunction> = {
  '0': addFormats(new Draft04({ strict: false })).compile(openapiV3),
  '1': addFormats(new Draft2020({ strict: false, formats: { 'media-range': true } })).compile(openapiV31),
};

export type Json = null | string | boolean | number | Json[] | JsonObject;
export type JsonObject = { [key: string]: Json };

export function isObject(value: unknown): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function validationError(errors: ErrorObject[] | null | undefined): string {
  const issue = errors?.[0];
  return issue ? `Schema validation failed (${issue.keyword}).` : 'Schema validation failed.';
}

export function canonicalJson(value: Json): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (!isObject(value)) return JSON.stringify(value);
  const entries = Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonicalJson(value[key])}`);
  return `{${entries.join(',')}}`;
}

export function fingerprint(value: Json): string {
  return `sha256:${createHash('sha256').update(canonicalJson(value)).digest('hex')}`;
}

export function localTarget(document: JsonObject, ref: Json): Json {
  if (typeof ref !== 'string' || !ref.startsWith('#/')) {
    throw new CliError('Only document-local JSON Pointer references are supported.', 3);
  }
  let pointer: string;
  try {
    pointer = decodeURIComponent(ref.slice(1));
  } catch {
    throw new CliError('Invalid encoding in a local reference.', 3);
  }
  let current: Json = document;
  for (const token of pointer.slice(1).split('/')) {
    if (/~(?![01])/u.test(token)) throw new CliError('Malformed JSON Pointer.', 3);
    const key = token.replaceAll('~1', '/').replaceAll('~0', '~');
    const next: Json | undefined = Array.isArray(current)
      ? (/^(0|[1-9][0-9]*)$/u.test(key) ? current[Number(key)] : undefined)
      : (isObject(current) && Object.hasOwn(current, key) ? current[key] : undefined);
    if (next === undefined) throw new CliError('Unresolved local reference.', 3);
    current = next;
  }
  return current;
}

function inspect(value: unknown, visit: (value: JsonObject) => void, budget: { nodes: number }, depth = 0): void {
  if (++budget.nodes > 100_000 || depth > 64) throw new CliError('Contract exceeds structural limits.', 3);
  if (Array.isArray(value)) {
    for (const item of value) inspect(item, visit, budget, depth + 1);
  } else if (isObject(value)) {
    visit(value);
    for (const item of Object.values(value)) inspect(item, visit, budget, depth + 1);
  } else if (value !== null && typeof value !== 'string' && typeof value !== 'boolean' && !Number.isFinite(value)) {
    throw new CliError('Contract contains a non-JSON value.', 3);
  }
}

export function parseContract(text: string): JsonObject {
  let input: unknown;
  try {
    // JSON is a subset of YAML. The YAML parser also detects duplicate keys.
    const parsed = parseDocument(text, { schema: 'core', strict: true, uniqueKeys: true, stringKeys: true });
    if (parsed.errors.length || parsed.warnings.length) throw new Error();
    input = parsed.toJS({ maxAliasCount: 0 });
  } catch {
    throw new CliError('Invalid JSON/YAML or unsupported YAML features.', 3);
  }
  if (!isObject(input) || typeof input.openapi !== 'string') {
    throw new CliError('Contract must declare an OpenAPI version.', 3);
  }
  const version = /^3\.([01])\.(?:0|[1-9][0-9]*)$/u.exec(input.openapi);
  if (!version) throw new CliError('Only OpenAPI 3.0.x and 3.1.x are supported.', 3);
  inspect(input, object => {
    if (['$id', '$dynamicRef', '$recursiveRef'].some(keyword => Object.hasOwn(object, keyword))) {
      throw new CliError('Nested document IDs and dynamic references are unsupported.', 3);
    }
    if (Object.hasOwn(object, '$ref')) localTarget(input, object.$ref);
  }, { nodes: 0 });
  const validate = validators[version[1]];
  if (!validate(input)) throw new CliError(validationError(validate.errors), 3);
  return input;
}

export function readSnapshot(path: string, root?: string) {
  try {
    const text = readBounded(path, 2 * 1024 * 1024, root);
    return {
      document: parseContract(text),
      rawHash: `sha256:${createHash('sha256').update(text).digest('hex')}`,
    };
  } catch (error) {
    if (error instanceof CliError) throw error;
    throw new CliError('Could not read the contract as a bounded UTF-8 file.', 3);
  }
}

export function referenceFingerprint(document: JsonObject, value: Json, budget: { nodes: number }): string {
  const refs = new Map<string, Json>();
  const collect = (object: JsonObject) => {
    if (typeof object.$ref === 'string' && !refs.has(object.$ref)) {
      refs.set(object.$ref, localTarget(document, object.$ref));
    }
  };
  inspect(value, collect, budget);
  // Map iteration includes references discovered while traversing previous targets.
  for (const target of refs.values()) inspect(target, collect, budget);
  return fingerprint({ value, refs: Object.fromEntries(refs) });
}
