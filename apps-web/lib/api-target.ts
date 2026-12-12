const internalApiOrigin = 'http://api:3001';

// One policy for every console-to-API destination: HTTPS anywhere without
// credentials, plain HTTP only on loopback, or the fixed Compose service
// address when the local-stack flag is explicit.
export function resolveApiBase(prefix: string | undefined, localCompose: boolean): URL | null {
  if (!prefix) return null;
  let base: URL;
  try {
    base = new URL(prefix);
  } catch {
    return null;
  }
  if (base.username || base.password || base.search || base.hash) return null;
  if (base.protocol === 'https:') return base;
  if (base.protocol !== 'http:') return null;
  if (['localhost', '127.0.0.1'].includes(base.hostname)) return base;
  return localCompose && base.origin === internalApiOrigin ? base : null;
}
