import type { ConfiguredProvider } from './explain-job.ts';

/** The approved gateway receives the evidence-selection DTO and returns { evidenceIds }. */
export function configureProvider(key?: string, endpoint?: string, credential?: string): ConfiguredProvider | undefined {
  if (!key && !endpoint && !credential) return undefined;
  if (!key || !/^[A-Za-z0-9._-]{1,64}$/u.test(key) || !endpoint || !credential || /[\r\n]/u.test(credential)) {
    throw new Error('INVALID_EXPLANATION_PROVIDER_CONFIG');
  }
  const url = new URL(endpoint);
  if (url.protocol !== 'https:' || url.username || url.password || url.hash || url.search) throw new Error('INVALID_EXPLANATION_PROVIDER_URL');
  return { key, provider: {
    async chooseEvidence(packet, signal) {
      const response = await fetch(url, { method: 'POST', redirect: 'error', signal,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: `Bearer ${credential}` },
        body: JSON.stringify(packet) });
      if (!response.ok || !response.body || !/^application\/json(?:;|$)/iu.test(response.headers.get('content-type') ?? '')) {
        throw new Error('EXPLANATION_PROVIDER_ERROR');
      }
      const reader = response.body.getReader();
      const received: Uint8Array[] = [];
      let size = 0;
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          size += value.length;
          if (size > 8192) throw new Error('EXPLANATION_PROVIDER_LIMIT');
          received.push(value);
        }
        return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(received)));
      } finally {
        await reader.cancel().catch(() => undefined);
      }
    },
  } };
}
