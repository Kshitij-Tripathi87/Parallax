import { spawnSync } from 'node:child_process';
import { lstatSync, realpathSync } from 'node:fs';
import { isAbsolute, join, posix, relative, resolve, sep } from 'node:path';
import { performance } from 'node:perf_hooks';
import { CliError } from './files.ts';

const ignoredDirectories = new Set(['.git', '.next', '.parallax', 'node_modules', 'dist', 'build', 'coverage', 'generated']);
const sourceFile = /\.(?:[cm]?[jt]s|[jt]sx)$/iu;
const declarationFile = /\.d\.[cm]?ts$/iu;
const testFile = /(?:^|\/)(?:__tests__|tests?)\/|\.(?:test|spec)\.[cm]?[jt]sx?$/iu;

function git(cwd: string, args: string[]): string | null {
  // Inherited Git settings must not redirect inspection to a different repository.
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/iu.test(key)));
  const result = spawnSync('git', ['--no-optional-locks', '-c', 'core.fsmonitor=false', ...args], {
    cwd, env, timeout: 5_000, maxBuffer: 4 * 1024 * 1024, windowsHide: true,
  });
  if (result.error && (result.error as NodeJS.ErrnoException).code !== 'ENOENT') {
    throw new CliError('Git inspection reached a process or output limit.', 4);
  }
  if (result.status !== 0) return null;
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(result.stdout);
  } catch {
    throw new CliError('Repository metadata contains unsupported path encoding.', 4);
  }
}

export function gitContext(directory: string): { root: string; head: string | null; workingTreeClean: boolean } | null {
  const top = git(directory, ['rev-parse', '--show-toplevel']);
  if (top === null) return null;
  const root = realpathSync(top.replace(/\r?\n$/u, ''));
  const revision = git(root, ['rev-parse', '--verify', 'HEAD']);
  const head = revision?.trim() ?? null;
  const status = git(root, ['status', '--porcelain=v1', '--untracked-files=all']);
  if (status === null) throw new CliError('Git could not verify the working tree state.', 4);
  if (head && !/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/u.test(head)) {
    throw new CliError('Git returned an unsupported commit identifier.', 4);
  }
  return { root, head, workingTreeClean: status.length === 0 };
}

type Limits = { maxFiles: number; maxFileBytes: number; includeTests: boolean; exclude?: string[] };

export function inventoryRepository(directory: string, limits: Limits) {
  let requested: string;
  try {
    requested = realpathSync(resolve(directory));
    if (!lstatSync(requested).isDirectory()) throw new Error();
  } catch {
    throw new CliError('Repository path must be an existing directory.', 2);
  }
  const repository = gitContext(requested);
  if (!repository || relative(repository.root, requested) !== '') {
    throw new CliError('Pass the root of a local Git working tree.', 2);
  }
  const entries = git(repository.root, ['ls-files', '-z', '--cached', '--others', '--exclude-standard']);
  if (entries === null) throw new CliError('Git could not enumerate the working tree.', 4);

  const files: Array<{ path: string; bytes: number; test: boolean }> = [];
  const excluded = { outsideScope: 0, unsafePath: 0, oversized: 0 };
  const started = performance.now();
  let bytes = 0;
  for (const path of [...new Set(entries.split('\0').filter(Boolean))].sort()) {
    if (performance.now() - started > 5_000) throw new CliError('Repository inventory exceeded its time limit.', 4);
    const segments = path.split('/');
    // Never interpret a repository-provided filename as an absolute or alternate path.
    if (isAbsolute(path) || /[\\:\x00-\x1f\x7f]/u.test(path) || segments.some(part => !part || part === '..' || part === '.')) {
      excluded.unsafePath++;
      continue;
    }
    const test = testFile.test(path);
    if (!sourceFile.test(path) || declarationFile.test(path) ||
      segments.some(part => ignoredDirectories.has(part.toLowerCase())) ||
      (!limits.includeTests && test) || limits.exclude?.some(pattern => posix.matchesGlob(path, pattern))) {
      excluded.outsideScope++;
      continue;
    }
    try {
      let current = repository.root;
      let size = 0;
      for (const [index, segment] of segments.entries()) {
        current = join(current, segment);
        const stat = lstatSync(current);
        const leaf = index === segments.length - 1;
        if (stat.isSymbolicLink() || (leaf ? !stat.isFile() : !stat.isDirectory())) throw new Error();
        if (leaf) size = stat.size;
      }
      const real = realpathSync(current);
      if (relative(repository.root, real) !== segments.join(sep)) throw new Error();
      if (size > limits.maxFileBytes) {
        excluded.oversized++;
        continue;
      }
      if (files.length >= limits.maxFiles || bytes + size > 64 * 1024 * 1024) {
        throw new CliError('Repository inventory exceeded its file count or byte limit.', 4);
      }
      files.push({ path, bytes: size, test });
      bytes += size;
    } catch (error) {
      if (error instanceof CliError) throw error;
      excluded.unsafePath++;
    }
  }
  return {
    schemaVersion: 1,
    analysisKind: 'local_repository_inventory',
    observedHead: repository.head,
    workingTreeClean: repository.workingTreeClean,
    basis: 'working_tree',
    files,
    excluded,
    bytes,
    limitations: ['Working-tree inventory is not commit-bound source evidence.', 'SDK and TypeScript symbol resolution are pending.'],
  };
}
