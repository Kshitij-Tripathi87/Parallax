import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isWorkerReady } from '../src/health.ts';

test('worker is not ready before its first successful outbox dispatch', () => {
  assert.equal(isWorkerReady(false, 0, 10_000), false);
});

test('worker is ready while the dispatch loop has a fresh successful heartbeat', () => {
  assert.equal(isWorkerReady(false, 10_000, 24_999), true);
});

test('worker becomes unready when its dispatch heartbeat expires', () => {
  assert.equal(isWorkerReady(false, 10_000, 25_000), false);
});

test('worker becomes unready during graceful shutdown', () => {
  assert.equal(isWorkerReady(true, 10_000, 10_001), false);
});

test('worker rejects invalid or future heartbeat timestamps', () => {
  assert.equal(isWorkerReady(false, Number.NaN, 10_001), false);
  assert.equal(isWorkerReady(false, 10_002, 10_001), false);
});
