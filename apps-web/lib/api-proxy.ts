import { resolveApiBase } from './api-target';

const requestHeaders = ['accept', 'authorization', 'content-type', 'cookie', 'idempotency-key', 'last-event-id', 'origin'];
const responseHeaders = ['cache-control', 'content-type', 'location', 'retry-after', 'vary'];
const methods = new Set(['GET', 'POST']);

function target(segments: string[]): URL | null {
  const base = resolveApiBase(process.env.PARALLAX_API_URL, process.env.PARALLAX_LOCAL_COMPOSE === 'true');
  if (!base || segments.length === 0 || segments.length > 32) return null;
  if (segments.some(segment => segment.length === 0 || segment.length > 512 || segment === '.' || segment === '..')) return null;
  return new URL(`/v1/${segments.map(encodeURIComponent).join('/')}`, base.origin);
}

// Same-origin browser entry point: only /v1/* reaches the configured API, and
// only at the validated origin. The destination never comes from the request.
export async function proxyApi(request: Request, segments: string[]): Promise<Response> {
  if (!methods.has(request.method)) {
    return Response.json({ error: { code: 'METHOD_NOT_ALLOWED' } }, { status: 405, headers: { allow: 'GET, POST' } });
  }
  const url = target(segments);
  if (!url) return Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 });
  url.search = new URL(request.url).search;
  const headers = new Headers();
  for (const name of requestHeaders) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  let upstream: Response;
  try {
    upstream = await fetch(url, {
      method: request.method,
      headers,
      body: request.method === 'POST' ? request.body : undefined,
      duplex: 'half',
      redirect: 'manual',
    } as RequestInit);
  } catch {
    return Response.json({ error: { code: 'API_UNAVAILABLE' } }, { status: 502 });
  }
  const response = new Headers();
  for (const name of responseHeaders) {
    const value = upstream.headers.get(name);
    if (value !== null) response.set(name, value);
  }
  for (const cookie of upstream.headers.getSetCookie()) response.append('set-cookie', cookie);
  return new Response(upstream.body, { status: upstream.status, headers: response });
}
