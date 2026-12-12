import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evaluateVerification } from '../src/index.ts';

const base = {
  mode: 'customer_authorized' as const,
  repositoryId: 'repo-1',
  workflowRef: 'owner/repo/.github/workflows/ci.yml@refs/heads/main',
  commitSha: 'a'.repeat(40),
  requiredChecks: ['Build', 'Unit tests'],
  discovered: true,
};
function check(overrides: Partial<{
  name: string; repositoryId: string; workflowRef: string; commitSha: string; attempt: number;
  conclusion: 'success' | 'failure' | 'cancelled' | 'timed_out' | 'skipped' | 'neutral' | 'pending' | 'action_required';
}> = {}) {
  return {
    name: 'Build',
    repositoryId: base.repositoryId,
    workflowRef: base.workflowRef,
    commitSha: base.commitSha,
    attempt: 1,
    conclusion: 'success' as const,
    ...overrides,
  };
}

test('required checks without an authenticated receipt are incomplete', () => {
  assert.equal(evaluateVerification({ ...base, evidence: null }), 'incomplete');
  assert.equal(evaluateVerification({ ...base, evidence: { authenticated: false, checks: [check()] } }), 'untrusted');
});

test('all required checks pass only for the exact repository, workflow and commit', () => {
  assert.equal(evaluateVerification({
    ...base, evidence: { authenticated: true, checks: [check(), check({ name: 'Unit tests' })] },
  }), 'passed');
  assert.equal(evaluateVerification({
    ...base, evidence: { authenticated: true, checks: [
      check({ name: 'Unit tests', commitSha: 'b'.repeat(40) }), check(),
    ] },
  }), 'stale');
});

test('the latest attempt wins and a newer failure cannot be hidden by an older success', () => {
  assert.equal(evaluateVerification({
    ...base, evidence: { authenticated: true, checks: [
      check({ attempt: 1, conclusion: 'failure' }), check({ attempt: 2, conclusion: 'success' }),
      check({ name: 'Unit tests', attempt: 2 }),
    ] },
  }), 'passed');
  assert.equal(evaluateVerification({
    ...base, evidence: { authenticated: true, checks: [
      check({ attempt: 1, conclusion: 'success' }), check({ attempt: 2, conclusion: 'failure' }),
      check({ name: 'Unit tests', attempt: 2 }),
    ] },
  }), 'failed');
});

test('conflicting conclusions for one check attempt are untrusted', () => {
  assert.equal(evaluateVerification({
    ...base, evidence: { authenticated: true, checks: [
      check({ attempt: 2, conclusion: 'success' }), check({ attempt: 2, conclusion: 'failure' }),
      check({ name: 'Unit tests', attempt: 2 }),
    ] },
  }), 'untrusted');
});

test('pending, skipped, neutral and action-required results never become green', () => {
  for (const conclusion of ['pending', 'skipped', 'neutral', 'action_required'] as const) {
    assert.equal(evaluateVerification({
      ...base, evidence: { authenticated: true, checks: [check({ conclusion }), check({ name: 'Unit tests' })] },
    }), 'incomplete');
  }
});

test('wrong workflow, repository, invalid attempts and fixture mode are untrusted', () => {
  const bad = [
    check({ workflowRef: 'owner/repo/.github/workflows/untrusted.yml@refs/heads/main' }),
    check({ repositoryId: 'another-repo' }),
    check({ attempt: 0 }),
  ];
  for (const evidenceCheck of bad) {
    assert.equal(evaluateVerification({ ...base, evidence: { authenticated: true, checks: [
      evidenceCheck, check({ name: 'Unit tests' }),
    ] } }), 'untrusted');
  }
  assert.equal(evaluateVerification({
    ...base, mode: 'synthetic_fixture', evidence: { authenticated: true, checks: [check(), check({ name: 'Unit tests' })] },
  }), 'untrusted');
});

test('missing required checks are incomplete and unconfigured policy does not imply a pass', () => {
  assert.equal(evaluateVerification({
    ...base, evidence: { authenticated: true, checks: [check()] },
  }), 'incomplete');
  assert.equal(evaluateVerification({
    ...base, requiredChecks: [], evidence: { authenticated: true, checks: [check()] },
  }), 'incomplete');
});

test('evidence and policy limits fail closed', () => {
  assert.equal(evaluateVerification({
    ...base, evidence: { authenticated: true, checks: Array.from({ length: 1001 }, () => check()) },
  }), 'untrusted');
  assert.equal(evaluateVerification({
    ...base, requiredChecks: Array.from({ length: 101 }, (_, i) => `required-${i}`),
    evidence: { authenticated: true, checks: [check()] },
  }), 'untrusted');
  assert.equal(evaluateVerification({
    ...base, commitSha: 'not-a-git-object-id', evidence: { authenticated: true, checks: [check(), check({ name: 'Unit tests' })] },
  }), 'incomplete');
});
