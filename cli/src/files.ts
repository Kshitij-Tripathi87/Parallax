import { closeSync, fstatSync, openSync, readSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';

export class CliError extends Error {
  readonly exitCode: number;

  constructor(message: string, exitCode: number) {
    super(message);
    this.exitCode = exitCode;
  }
}

export function readBounded(path: string, limit: number, root?: string): string {
  const resolved = realpathSync(resolve(root ?? '.', path));
  if (root) {
    const location = relative(root, resolved);
    if (!location || location === '..' || location.startsWith(`..${sep}`) || isAbsolute(location)) {
      throw new Error('Input file must be inside the configured repository.');
    }
  }
  if (!statSync(resolved).isFile()) throw new Error('Input must be a regular file.');
  const handle = openSync(resolved, 'r');
  try {
    const stats = fstatSync(handle);
    if (!stats.isFile() || stats.size > limit) {
      throw new Error('Input must be a regular file within the size limit.');
    }
    const bytes = Buffer.alloc(stats.size + 1);
    let total = 0;
    while (total < bytes.length) {
      const read = readSync(handle, bytes, total, bytes.length - total, null);
      if (read === 0) break;
      total += read;
    }
    if (total !== stats.size) throw new Error('Input changed while being read.');
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes.subarray(0, total));
  } finally {
    closeSync(handle);
  }
}
