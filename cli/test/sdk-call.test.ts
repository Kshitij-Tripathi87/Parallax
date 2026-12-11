import assert from 'node:assert/strict';
import { test } from 'node:test';
import ts from 'typescript';
import { digest } from '@parallax/evidence-graph';
import { explainImpact } from '../../apps/api/src/explanation.ts';
import { inspectSdkCall } from '../src/sdk-call.ts';

function candidate(source: string, version: string | null = '14.25.0') {
  const options: ts.CompilerOptions = { noLib: true, noEmit: true };
  const files = new Map([
    ['sdk.d.ts', 'interface Adapter { create(): void; } declare const sdk: Adapter;'],
    ['caller.ts', source],
  ]);
  const fallback = ts.createCompilerHost(options);
  const host = { ...fallback, getSourceFile(name: string) {
    const value = files.get(name);
    return value === undefined ? undefined : ts.createSourceFile(name, value, ts.ScriptTarget.ES2024, true);
  }};
  const program = ts.createProgram([...files.keys()], options, host);
  const target = program.getSourceFile('caller.ts')!.statements.at(-1)!;
  assert.ok(ts.isExpressionStatement(target) && ts.isCallExpression(target.expression));
  return inspectSdkCall(target.expression, program.getTypeChecker(), new Set(['sdk.d.ts']), version);
}

test('PAR-EG-62-006 unresolved SDK symbol is uncertain', () => {
  assert.deepEqual(candidate('unresolved.create();'), { state: 'uncertain', reason: 'SYMBOL_UNRESOLVED' });
});
test('PAR-EG-63-007 computed SDK callee is unsupported', () => {
  assert.deepEqual(candidate('declare const name: string; sdk[name]();'), { state: 'unsupported', reason: 'DYNAMIC_CALLEE' });
});
test('PAR-EG-64-008 missing package version blocks a resolved symbol', () => {
  assert.equal(candidate('sdk.create();').state, 'resolved');
  assert.deepEqual(candidate('sdk.create();', null), { state: 'unsupported', reason: 'SDK_VERSION_UNRESOLVED' });
});
test('PAR-EG-74-010 wrapper is not exact SDK call evidence', () => {
  assert.deepEqual(candidate('function wrapped() { return sdk.create(); } wrapped();'),
    { state: 'unsupported', reason: 'UNSUPPORTED_WRAPPER_OR_DECLARATION' });
});

test('PAR-EG-X-007 compiler wrapper diagnostics retain unsupported confidence in explanations', async () => {
  const wrapper = candidate('function wrapped() { return sdk.create(); } wrapped();');
  assert.equal(wrapper.state, 'unsupported');
  assert.ok('reason' in wrapper);
  const record = { id: digest(wrapper), evidenceClass: 'source_location', confidence: wrapper.state, reasonCode: wrapper.reason };
  const assessment = Object.freeze({ digest: digest('wrapper assessment'), mode: 'synthetic_fixture',
    structuralSeverity: 'breaking', sourceImpactState: wrapper.state,
    reasonCodes: [wrapper.reason], paths: [{ provenanceIds: [record.id] }] });
  const explained = await explainImpact(assessment, [record], {
    async chooseEvidence(packet) {
      assert.equal(packet.sourceImpactState, 'unsupported');
      assert.equal(packet.evidence[0].reasonCode, 'UNSUPPORTED_WRAPPER_OR_DECLARATION');
      return { evidenceIds: [record.id] };
    },
  });
  assert.equal(explained.state, 'ready');
  if (explained.state === 'ready') {
    assert.equal(explained.claims[0].confidence, 'unsupported');
    assert.equal(explained.claims[0].reasonCode, 'UNSUPPORTED_WRAPPER_OR_DECLARATION');
  }
  assert.deepEqual(await explainImpact(assessment, [record], {
    async chooseEvidence() { return { evidenceIds: [record.id], confidence: 'confirmed' }; },
  }), { state: 'unavailable', reason: 'invalid_output' });
  assert.equal(assessment.sourceImpactState, 'unsupported');
});
