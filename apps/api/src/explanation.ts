import { createRequire } from 'node:module';
import { digest } from '@parallax/evidence-graph';

export type ExplanationAssessment = { digest: string; mode: string; reasonCodes: readonly string[];
  paths: readonly { provenanceIds: readonly string[] }[]; structuralSeverity: string; sourceImpactState: string };
export type ExplanationEvidence = { id: string; evidenceClass: string; confidence: string; reasonCode: string };
type Packet = {
  version: 1;
  assessmentDigest: string;
  structuralSeverity: string;
  sourceImpactState: string;
  evidence: readonly Readonly<ExplanationEvidence>[];
};
export type ExplanationProvider = {
  chooseEvidence(packet: Readonly<Packet>, signal: AbortSignal): Promise<unknown>;
};

const require = createRequire(import.meta.url);
const Ajv = require('ajv');
const validate = new Ajv().compile({
  type: 'object', additionalProperties: false, required: ['evidenceIds'],
  properties: { evidenceIds: { type: 'array', minItems: 1, maxItems: 8, uniqueItems: true,
    items: { type: 'string', pattern: '^sha256:[a-f0-9]{64}$' } } },
});
const factToken = /^[A-Za-z0-9_.-]{1,160}$/u;
const evidenceId = /^sha256:[a-f0-9]{64}$/u;

/**
 * Provider authority is limited to selection of existing evidence IDs. Server
 * facts are rendered from stored records, with no free-form claims or tools.
 */
export async function explainImpact(
  assessment: ExplanationAssessment,
  records: readonly ExplanationEvidence[],
  provider: ExplanationProvider,
  timeLimitMs = 2000,
) {
  if (!evidenceId.test(assessment.digest) || !factToken.test(assessment.structuralSeverity) ||
    !factToken.test(assessment.sourceImpactState) || assessment.paths.length > 512 || records.length > 100) {
    return { state: 'unavailable' as const, reason: 'evidence_unavailable' };
  }
  const allowed = new Set(assessment.paths.flatMap(path => path.provenanceIds));
  const candidates = records.filter(record => allowed.has(record.id) && evidenceId.test(record.id) &&
    [record.evidenceClass, record.confidence, record.reasonCode].every(value => factToken.test(value))).slice(0, 32);
  if (!candidates.length) return { state: 'unavailable' as const, reason: 'evidence_unavailable' };
  const packet: Readonly<Packet> = Object.freeze({
    version: 1, assessmentDigest: assessment.digest, structuralSeverity: assessment.structuralSeverity,
    sourceImpactState: assessment.sourceImpactState,
    evidence: Object.freeze(candidates.map(({ id, evidenceClass, confidence, reasonCode }) =>
      Object.freeze({ id, evidenceClass, confidence, reasonCode }))),
  });
  const controller = new AbortController();
  const limit = Number.isSafeInteger(timeLimitMs) && timeLimitMs > 0 ? Math.min(2000, timeLimitMs) : 2000;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const response = await Promise.race([
      provider.chooseEvidence(packet, controller.signal),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => { controller.abort(); reject(new Error('timeout')); }, limit);
      }),
    ]);
    if (!validate(response)) return { state: 'unavailable' as const, reason: 'invalid_output' };
    const selected = (response as { evidenceIds: string[] }).evidenceIds;
    const byId = new Map(packet.evidence.map(record => [record.id, record]));
    if (selected.some(id => !byId.has(id))) return { state: 'unavailable' as const, reason: 'invalid_output' };
    return { state: 'ready' as const, generated: true, assessmentDigest: packet.assessmentDigest,
      packetDigest: digest(packet), mode: assessment.mode,
      claims: selected.map(id => ({ ...byId.get(id)!, evidenceIds: [id] })) };
  } catch {
    return { state: 'unavailable' as const, reason: controller.signal.aborted ? 'timeout' : 'provider_error' };
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
