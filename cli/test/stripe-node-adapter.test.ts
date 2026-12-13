import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { analyzeStripeNodeCalls } from '../src/stripe-node-adapter.ts';

function git(root: string, args: string[]): string {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

function fixture(version = '14.25.0') {
  const root = mkdtempSync(join(tmpdir(), 'parallax-stripe-adapter-'));
  try {
    git(root, ['init', '--quiet']);
    git(root, ['config', 'user.name', 'Parallax Test']);
    git(root, ['config', 'user.email', 'parallax-test@example.invalid']);
    mkdirSync(join(root, 'src'), { recursive: true });
    mkdirSync(join(root, 'node_modules', 'stripe', 'types', 'Checkout'), { recursive: true });
    mkdirSync(join(root, 'node_modules', 'stripe', 'types', 'BillingPortal'), { recursive: true });
    mkdirSync(join(root, 'node_modules', 'stripe', 'cjs', 'resources', 'Checkout'), { recursive: true });
    mkdirSync(join(root, 'node_modules', 'stripe', 'cjs', 'resources', 'BillingPortal'), { recursive: true });

    writeFileSync(join(root, '.gitignore'), 'node_modules/\n');
    writeFileSync(join(root, 'package-lock.json'), JSON.stringify({
      name: 'adapter-fixture',
      lockfileVersion: 3,
      packages: {
        '': { name: 'adapter-fixture' },
        'node_modules/stripe': { version, integrity: 'sha512-' + 'a'.repeat(32) },
      },
    }));
    writeFileSync(join(root, 'src', 'billing.ts'), `import Stripe from 'stripe';
const stripe = new Stripe('sk_test');
stripe.checkout.sessions.create({ customer: 'cus_123' });
stripe.billingPortal.sessions.create({ customer: 'cus_123' });
`);
    writeFileSync(join(root, 'src', 'lookalike.ts'), `const fake = { checkout: { sessions: { create(_input: unknown): unknown { return null; } } } };
fake.checkout.sessions.create({});
`);
    const stripeRoot = join(root, 'node_modules', 'stripe');
    writeFileSync(join(stripeRoot, 'package.json'), JSON.stringify({ name: 'stripe', version }));
    writeFileSync(join(stripeRoot, 'types', 'index.d.ts'), `import { SessionsResource as CheckoutSessions } from './Checkout/SessionsResource';
import { SessionsResource as BillingPortalSessions } from './BillingPortal/SessionsResource';
export default class Stripe {
  constructor(key: string);
  checkout: { sessions: CheckoutSessions };
  billingPortal: { sessions: BillingPortalSessions };
}
`);
    writeFileSync(join(stripeRoot, 'types', 'Checkout', 'SessionsResource.d.ts'),
      'export declare class SessionsResource { create(params: unknown): unknown; }\n');
    writeFileSync(join(stripeRoot, 'types', 'BillingPortal', 'SessionsResource.d.ts'),
      'export declare class SessionsResource { create(params: unknown): unknown; }\n');
    writeFileSync(join(stripeRoot, 'cjs', 'resources', 'Checkout', 'Sessions.js'),
      `exports.Sessions = { create: stripeMethod({ method: 'POST', fullPath: '/v1/checkout/sessions' }) };\n`);
    writeFileSync(join(stripeRoot, 'cjs', 'resources', 'BillingPortal', 'Sessions.js'),
      `exports.Sessions = { create: stripeMethod({ method: 'POST', fullPath: '/v1/billing_portal/sessions' }) };\n`);

    git(root, ['add', '.gitignore', 'package-lock.json', 'src']);
    git(root, ['commit', '--quiet', '-m', 'source fixture']);
    return root;
  } catch (error) {
    rmSync(root, { recursive: true, force: true });
    throw error;
  }
}

const limits = {
  includeRoots: ['src'],
  excludeRoots: [],
  maxFiles: 100,
  maxFileBytes: 1024 * 1024,
  maxTotalBytes: 8 * 1024 * 1024,
  includeTests: true,
};

test('resolves only pinned Stripe declarations to the two verified HTTP endpoints', t => {
  const root = fixture();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const result = analyzeStripeNodeCalls(root, limits);
  assert.equal(result.adapterName, 'stripe-node');
  assert.equal(result.adapterVersion, '14.25.0');
  assert.match(result.packageIntegrity, /^sha512-/u);
  assert.equal(result.filesScanned, 2);
  assert.equal(result.calls.length, 2);
  assert.deepEqual(result.calls.map(call => call.operation), [
    'POST /v1/checkout/sessions',
    'POST /v1/billing_portal/sessions',
  ]);
  assert.ok(result.calls.every(call => call.path === 'src/billing.ts'));
  assert.ok(result.calls.every(call => /^sha256:[0-9a-f]{64}$/u.test(call.contentDigest)));
  assert.ok(result.calls.every(call => call.location.contentDigest === call.contentDigest));
  assert.ok(result.calls.every(call => call.location.startLine === 3 || call.location.startLine === 4));
  assert.equal(result.mappings.length, 2);
  assert.deepEqual(result.limitations, []);
});

test('rejects an unqualified Stripe package version rather than guessing its declarations', t => {
  const root = fixture('15.0.0');
  t.after(() => rmSync(root, { recursive: true, force: true }));
  assert.throws(() => analyzeStripeNodeCalls(root, limits), /supports only stripe@14.25.0/u);
});
