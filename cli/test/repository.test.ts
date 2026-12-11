import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { inventoryRepository } from '../src/repository.ts';
import { readBounded } from '../src/files.ts';

test('PAR-EG-88-005 PAR-EG-X-016 inventory and file intake reject an external link', () => {
  const sandbox = mkdtempSync(join(tmpdir(), 'parallax-repository-'));
  const repo = join(sandbox, 'repo');
  const outside = join(sandbox, 'outside');
  try {
    mkdirSync(repo);
    mkdirSync(outside);
    const initialized = spawnSync('git', ['init', '--quiet', '.'], { cwd: repo, encoding: 'utf8' });
    assert.equal(initialized.status, 0, initialized.stderr);
    writeFileSync(join(repo, '.gitignore'), 'git-ignored.ts\n');
    writeFileSync(join(repo, 'git-ignored.ts'), 'sample');
    writeFileSync(join(repo, 'source.ts'), 'export {};');
    writeFileSync(join(repo, 'source.test.ts'), 'export {};');
    writeFileSync(join(repo, 'large.ts'), ' '.repeat(1025));
    mkdirSync(join(repo, 'dist'));
    mkdirSync(join(repo, 'excluded'));
    writeFileSync(join(repo, 'dist', 'generated.ts'), 'export {};');
    writeFileSync(join(repo, 'excluded', 'skip.ts'), 'export {};');
    writeFileSync(join(outside, 'outside.ts'), 'export {};');
    symlinkSync(outside, join(repo, 'external'), process.platform === 'win32' ? 'junction' : 'dir');

    const limits = { includeTests: false, maxFiles: 10, maxFileBytes: 1024, exclude: ['excluded/**'] };
    const result = inventoryRepository(repo, limits);
    assert.equal(result.basis, 'working_tree');
    assert.equal(result.observedHead, null);
    assert.deepEqual(result.files, [{ path: 'source.ts', bytes: 10, test: false }]);
    assert.equal(readBounded('source.ts', 1024, repo), 'export {};');
    assert.throws(() => readBounded('external/outside.ts', 1024, repo), /inside the configured repository/u);
    assert.equal(result.excluded.oversized, 1);
    assert.throws(() => inventoryRepository(repo, { ...limits, includeTests: true, maxFiles: 1 }), /file count or byte limit/);
    assert.throws(() => inventoryRepository(join(repo, 'dist'), limits), /root of a local Git working tree/);
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
});
