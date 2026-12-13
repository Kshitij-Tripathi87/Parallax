import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IntakeError } from '../src/intake.ts';
import { requireExplanationJob } from '../src/explanation-jobs.ts';

test('returns an existing idempotent explanation job', () => {
  const job = { id: '00000000-0000-4000-8000-000000000001', state: 'queued' };
  assert.equal(requireExplanationJob(job), job);
});

test('a concurrently deleted idempotent explanation job returns a bounded service error', () => {
  assert.throws(
    () => requireExplanationJob(undefined),
    (error: unknown) => error instanceof IntakeError &&
      error.status === 503 && error.message === 'EXPLANATION_JOB_UNAVAILABLE',
  );
});
