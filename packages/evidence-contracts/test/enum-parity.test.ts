import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { edgeTypeValues, evidenceClassValues, nodeTypeValues } from '../src/index.ts';

const root = process.cwd();
const schemaPath = join(root, 'packages/evidence-contracts/schema/graph-snapshot.v1.schema.json');
const migrationsPath = join(root, 'parallax-web-redesign/packages/db/migrations');

async function migrationHistory(): Promise<string> {
  const files = (await readdir(migrationsPath)).filter(name => /^\d+_.+\.sql$/u.test(name)).sort();
  return (await Promise.all(files.map(name => readFile(join(migrationsPath, name), 'utf8')))).join('\n');
}

function latestSqlCheckValues(history: string, column: string): string[] {
  const expression = new RegExp('\\b' + column + '\\s+IN\\s*\\(([\\s\\S]*?)\\)', 'gu');
  const matches = [...history.matchAll(expression)];
  assert.ok(matches.length > 0, `No SQL CHECK IN-list found for ${column}`);
  return [...matches.at(-1)![1].matchAll(/'([^']+)'/gu)].map(match => match[1]);
}

test('PAR-EG-CONTRACT-001 TypeScript enums match the canonical graph JSON Schema', async () => {
  const schema = JSON.parse(await readFile(schemaPath, 'utf8'));
  assert.deepEqual(schema.$defs.evidenceClass.enum, evidenceClassValues);
  assert.deepEqual(schema.$defs.edge.properties.type.enum, edgeTypeValues);
  assert.deepEqual(schema.$defs.node.oneOf.map((variant: { properties: { type: { const: string } } }) =>
    variant.properties.type.const), nodeTypeValues);
});

test('PAR-EG-CONTRACT-002 effective PostgreSQL CHECK constraints match TypeScript enums', async () => {
  const history = await migrationHistory();
  assert.deepEqual(latestSqlCheckValues(history, 'evidence_class'), evidenceClassValues);
  assert.deepEqual(latestSqlCheckValues(history, 'edge_type'), edgeTypeValues);
  assert.deepEqual(latestSqlCheckValues(history, 'node_type'), nodeTypeValues);
});
