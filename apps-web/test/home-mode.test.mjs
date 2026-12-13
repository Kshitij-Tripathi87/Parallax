import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getHomeMode } from '../lib/home-mode.ts';

test('routes to the live evidence workspace when an API URL is configured', () => {
  assert.equal(getHomeMode('https://api.example.test', undefined), 'evidence');
});

test('shows the illustrative console only when explicitly enabled outside production', () => {
  assert.equal(getHomeMode(undefined, 'enabled', 'development'), 'demo');
  assert.equal(getHomeMode('', 'enabled', 'test'), 'demo');
});

test('refuses illustrative demo data in production even when the flag is set', () => {
  assert.equal(getHomeMode(undefined, 'enabled', 'production'), 'unconfigured');
  assert.equal(getHomeMode('', 'enabled', 'production'), 'unconfigured');
});

test('fails closed to a neutral setup screen when neither API nor demo mode is configured', () => {
  assert.equal(getHomeMode(undefined, undefined), 'unconfigured');
  assert.equal(getHomeMode('', ''), 'unconfigured');
  assert.equal(getHomeMode(undefined, 'true'), 'unconfigured');
  assert.equal(getHomeMode(undefined, 'Enabled'), 'unconfigured');
});
