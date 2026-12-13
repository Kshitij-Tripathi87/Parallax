import { gitObjectIdPattern } from '@parallax/evidence-contracts';

/** Inputs for this module must be established by authenticated server-side services. */
export type GraphReadGrant = { organizationId: string; repositoryIds: readonly string[] };

export function canReadGraph(grant: GraphReadGrant | null, organizationId: string, repositoryId: string): boolean {
  return grant !== null && grant.organizationId === organizationId && grant.repositoryIds.includes(repositoryId);
}

type CheckConclusion = 'success' | 'failure' | 'cancelled' | 'timed_out' | 'skipped' | 'neutral' | 'pending' | 'action_required';
type Check = {
  name: string;
  repositoryId: string;
  workflowRef: string;
  commitSha: string;
  attempt: number;
  conclusion: CheckConclusion;
};
type VerificationInput = {
  mode: 'synthetic_fixture' | 'customer_authorized';
  repositoryId: string;
  workflowRef: string;
  commitSha: string;
  requiredChecks: readonly string[];
  discovered: boolean;
  evidence: { authenticated: boolean; checks: readonly Check[] } | null;
};

export function evaluateVerification(input: VerificationInput):
  'not_observed' | 'discovered' | 'incomplete' | 'passed' | 'failed' | 'stale' | 'untrusted' {
  const { evidence, requiredChecks, repositoryId, workflowRef, commitSha } = input;
  if (!evidence) return requiredChecks.length ? 'incomplete' : input.discovered ? 'discovered' : 'not_observed';
  if (!evidence.authenticated || input.mode === 'synthetic_fixture' || evidence.checks.length > 1000 ||
    requiredChecks.length > 100 || evidence.checks.some(check => check.repositoryId !== repositoryId ||
      check.workflowRef !== workflowRef || !Number.isSafeInteger(check.attempt) || check.attempt < 1)) return 'untrusted';
  if (!gitObjectIdPattern.test(commitSha) || !requiredChecks.length) return 'incomplete';
  const wanted = new Set(requiredChecks);
  const latest = new Map<string, Check>();
  let stale = false;
  for (const check of evidence.checks) {
    if (!wanted.has(check.name)) continue;
    if (check.commitSha !== commitSha) { stale = true; continue; }
    const prior = latest.get(check.name);
    if (prior?.attempt === check.attempt && prior.conclusion !== check.conclusion) return 'untrusted';
    if (!prior || check.attempt > prior.attempt) latest.set(check.name, check);
  }
  if ([...latest.values()].some(check => ['failure', 'cancelled', 'timed_out'].includes(check.conclusion))) return 'failed';
  if (latest.size !== wanted.size) return stale ? 'stale' : 'incomplete';
  return [...latest.values()].every(check => check.conclusion === 'success') ? 'passed' : 'incomplete';
}
