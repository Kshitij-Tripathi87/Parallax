import assert from 'node:assert/strict';
import { test } from 'node:test';
import { digest } from '@parallax/evidence-graph';
import { explainImpact } from '../../api/src/explanation.ts';
import { configureProviderFromEnvironment } from '../src/provider.ts';

const configuration = {
  PARALLAX_EXPLANATION_PROVIDER_KEY: 'openai-responses',
  PARALLAX_OPENAI_MODEL: 'staging-model-fixture',
  PARALLAX_OPENAI_API_KEY: 'fixture-only',
};
const id = digest('worker evidence');
const assessment = {
  digest: digest('worker assessment'), mode: 'customer_authorized',
  reasonCodes: [], structuralSeverity: 'breaking', sourceImpactState: 'uncertain',
  paths: [{ provenanceIds: [id] }],
};
const records = [{
  id, evidenceClass: 'compiler_symbol', confidence: 'uncertain', reasonCode: 'symbol_unresolved',
  description: 'private fixture text',
}];
const message = (content: object) => ({ type: 'message', role: 'assistant', status: 'completed', content: [content] });
const responseWithSelection = (selection: unknown) => ({ status: 'completed', error: null,
  output: [message({ type: 'output_text', text: JSON.stringify(selection) })] });

test('model access is disabled by default even with credentials and model selection', t => {
  t.mock.method(globalThis, 'fetch', () => assert.fail('Disabled AI must not send a request'));
  assert.equal(configureProviderFromEnvironment(configuration), undefined);
  assert.equal(configureProviderFromEnvironment({ ...configuration, PARALLAX_AI_ENABLED: 'false' }), undefined);
  assert.throws(() => configureProviderFromEnvironment({ ...configuration, PARALLAX_AI_ENABLED: 'true',
    PARALLAX_OPENAI_MODEL: undefined }), /INVALID_OPENAI_RESPONSES_CONFIG/u);
});

test('Responses adapter submits bounded evidence selection and preserves deterministic facts', async t => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async (url: URL, options: RequestInit) => {
    assert.equal(url.href, 'https://api.openai.com/v1/responses');
    assert.equal(options.method, 'POST');
    assert.equal(options.redirect, 'error');
    assert.ok(options.signal instanceof AbortSignal);
    assert.equal(new Headers(options.headers).get('authorization'), 'Bearer fixture-only');
    assert.equal(typeof options.body, 'string');
    const request = JSON.parse(String(options.body));
    assert.equal(request.model, configuration.PARALLAX_OPENAI_MODEL);
    assert.equal(request.store, false);
    assert.equal(request.max_output_tokens, 512);
    assert.equal('tools' in request, false);
    assert.doesNotMatch(request.input, /private fixture text/u);
    assert.deepEqual(JSON.parse(request.input).evidence, [{
      id, evidenceClass: 'compiler_symbol', confidence: 'uncertain', reasonCode: 'symbol_unresolved',
    }]);
    assert.equal(request.text.format.type, 'json_schema');
    assert.equal(request.text.format.strict, true);
    assert.equal(request.text.format.schema.additionalProperties, false);
    assert.deepEqual(request.text.format.schema.properties.evidenceIds.items.enum, [id]);
    const selected = responseWithSelection({ evidenceIds: [id] });
    return Response.json({ ...selected, output: [{ type: 'reasoning', summary: [] }, ...selected.output] });
  });
  const configured = configureProviderFromEnvironment({ ...configuration, PARALLAX_AI_ENABLED: 'true' });
  assert.equal(configured?.key, 'openai-responses');
  const result = await explainImpact(assessment, records, configured!.provider);
  assert.equal(result.state, 'ready');
  assert.equal(fetchMock.mock.callCount(), 1);
  if (result.state !== 'ready') assert.fail('Expected a validated explanation');
  assert.equal(result.assessmentDigest, assessment.digest);
  assert.deepEqual(result.claims.map(claim => ({ ids: claim.evidenceIds, confidence: claim.confidence })),
    [{ ids: [id], confidence: 'uncertain' }]);
});

test('Responses adapter rejects refusals, incomplete envelopes, tools, oversize bodies and unknown citations', async t => {
  const cases = [
    { body: { status: 'incomplete', output: [] }, reason: 'provider_error' },
    { body: { status: 'completed', output: [message({ type: 'refusal', refusal: 'fixture refusal' })] }, reason: 'provider_error' },
    { body: { status: 'completed', output: [{ type: 'function_call' }] }, reason: 'provider_error' },
    { body: { status: 'completed', output: [message({ type: 'output_text', text: '{invalid' })] }, reason: 'provider_error' },
    { body: { ...responseWithSelection({ evidenceIds: [id] }), padding: 'x'.repeat(32 * 1024) }, reason: 'provider_error' },
    { body: responseWithSelection({ evidenceIds: [digest('unknown citation')] }), reason: 'invalid_output' },
    { body: responseWithSelection({ evidenceIds: [id], confidence: 'confirmed' }), reason: 'invalid_output' },
  ];
  const replies = cases.map(entry => Response.json(entry.body));
  t.mock.method(globalThis, 'fetch', async () => {
    const reply = replies.shift();
    if (!reply) assert.fail('Unexpected Responses request');
    return reply;
  });
  const configured = configureProviderFromEnvironment({ ...configuration, PARALLAX_AI_ENABLED: 'true' });
  assert.ok(configured);
  for (const { reason } of cases) {
    assert.deepEqual(await explainImpact(assessment, records, configured.provider), { state: 'unavailable', reason });
  }
  assert.equal(replies.length, 0);
});
