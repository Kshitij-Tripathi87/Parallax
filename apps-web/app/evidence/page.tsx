import { cookies } from 'next/headers';
import Link from 'next/link';

type Query = Record<string, string | string[] | undefined>;
type ReadyImpact = {
  structuralSeverity: string;
  sourceImpactState: string;
  runtimeImpactState: string;
  testCoverageState: string;
  commitSha: string;
  graphDigest: string;
  mode: string;
  paths: Array<{ callSite: string; edgeIds: string[]; provenanceIds: string[]; confidence: string }>;
  reasonCodes: string[];
  limitations: string[];
};
type EvidencePage = { items: Array<{
  id: string; evidenceClass: string; confidence: string; reasonCode: string;
  location?: { path: string; startLine: number; endLine: number };
  contractPointer?: string;
}>; nextCursor: string | null };
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u;
const label = (value: string) => value.replaceAll('_', ' ');

export const dynamic = 'force-dynamic';

export default async function EvidencePage({ searchParams }: { searchParams: Promise<Query> }) {
  const params = await searchParams;
  const fields = ['org', 'repo', 'change'] as const;
  const selected = fields.map(field => typeof params[field] === 'string' ? params[field] as string : '');
  const [org, repo, change] = selected;
  const prefix = process.env.PARALLAX_API_URL;
  const localCompose = process.env.PARALLAX_LOCAL_COMPOSE === 'true';
  const cursor = typeof params.cursor === 'string' && /^sha256:[a-f0-9]{64}$/u.test(params.cursor) ? params.cursor : null;
  let assessment: ReadyImpact | null = null;
  let evidence: EvidencePage | null = null;
  let status = 'Enter the workspace, repository, and change IDs to load evidence.';
  if (!prefix) status = 'The live API is not configured for this console.';
  else if (selected.some(Boolean) && !selected.every(value => uuid.test(value))) status = 'Enter valid IDs for all three fields.';
  else if (selected.every(value => uuid.test(value))) {
    const session = (await cookies()).get('__Host-parallax-session')?.value;
    if (!session || !/^[A-Za-z0-9_-]{43}$/u.test(session)) {
      status = localCompose ? 'Sign-in is disabled in the local Compose stack.' : 'Sign in to view this change.';
    } else {
      try {
        const base = new URL(prefix);
        const internalApi = localCompose && base.href === 'http://api:3001/';
        const loopbackApi = base.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(base.hostname);
        if (base.username || base.password || !(base.protocol === 'https:' || internalApi || loopbackApi)) throw new Error();
        const path = `/v1/organizations/${org}/repositories/${repo}/changes/${change}`;
        const request = (url: string) => fetch(new URL(url, base), {
          cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(4500),
          headers: { cookie: `__Host-parallax-session=${session}`, accept: 'application/json' },
        });
        const response = await request(`${path}/impact`);
        if (response.status === 401) status = 'Your session has expired. Sign in again.';
        else if (response.status === 403 || response.status === 404) status = 'This change is unavailable for your account.';
        else if (!response.ok) status = 'The impact service is temporarily unavailable.';
        else {
          const result = await response.json() as { state: 'pending' } | { state: 'ready'; assessment: ReadyImpact };
          if (result.state === 'pending') status = 'Analysis is pending. Evidence will appear after the graph is finalized.';
          else if (result.state === 'ready') {
            assessment = result.assessment;
            const query = new URLSearchParams({ limit: '25', ...(cursor ? { cursor } : {}) });
            const detail = await request(`${path}/evidence?${query}`);
            if (detail.ok) {
              evidence = await detail.json() as EvidencePage;
              status = '';
            } else status = 'The assessment is available. Evidence details could not be loaded.';
          }
        }
      } catch {
        status = 'The evidence service could not be reached.';
      }
    }
  }
  const synthetic = assessment?.mode === 'synthetic_fixture';
  const visibleEvidence = new Set(evidence?.items.map(item => item.id));
  return (
    <main className="live-evidence">
      <header>
        <Link href="/">Parallax</Link>
        <h1>Change evidence</h1>
      </header>
      <form action="/evidence" className="live-evidence-form">
        {fields.map((name, index) => (
          <label key={name}>{['Workspace ID', 'Repository ID', 'Change ID'][index]}
            <input name={name} required maxLength={36} defaultValue={selected[index]} />
          </label>
        ))}
        <button type="submit">Load evidence</button>
      </form>
      {status && <p role="status">{status}</p>}
      {['Sign in to view this change.', 'Your session has expired. Sign in again.'].includes(status) &&
        !localCompose && process.env.PARALLAX_BROWSER_SIGN_IN === 'enabled' && <a href="/v1/auth/start">Sign in</a>}
      {assessment && (
        <section aria-labelledby="assessment-heading">
          <h2 id="assessment-heading">Impact assessment</h2>
          {synthetic && <p role="status">Synthetic fixture</p>}
          {assessment.testCoverageState === 'stale' && <p role="status">Test evidence is for a different commit.</p>}
          {assessment.sourceImpactState === 'unsupported' && <p role="status">Source impact could not be determined for this change.</p>}
          <dl className="live-evidence-states">
            <div><dt>Structural severity</dt><dd>{label(assessment.structuralSeverity)}</dd></div>
            <div><dt>Source impact</dt><dd>{label(assessment.sourceImpactState)}</dd></div>
            <div><dt>Runtime impact</dt><dd>{label(assessment.runtimeImpactState)}</dd></div>
            <div><dt>Test evidence</dt><dd>{label(assessment.testCoverageState)}</dd></div>
          </dl>
          <p>Commit <code>{assessment.commitSha}</code></p>
          <p>Graph <code>{assessment.graphDigest}</code></p>
          {assessment.reasonCodes.length > 0 && <p>{assessment.reasonCodes.map(label).join(', ')}</p>}
          {assessment.limitations.length > 0 && <p>Limits: {assessment.limitations.map(label).join(', ')}</p>}
          <h3>Mapped paths{synthetic && ' · Synthetic fixture'}</h3>
          {assessment.paths.length === 0 && <p>No mapped paths in this assessment.</p>}
          {assessment.paths.map((path, index) => (
            <details key={path.edgeIds.join(':')}>
              <summary>Path {index + 1} · {label(path.confidence)}</summary>
              <ol>{path.edgeIds.map((edge, edgeIndex) => <li key={edge}>
                <code>{edge}</code><br />
                {visibleEvidence.has(path.provenanceIds[edgeIndex])
                  ? <a href={`#${path.provenanceIds[edgeIndex]}`}>Evidence {path.provenanceIds[edgeIndex]}</a>
                  : <span>Evidence {path.provenanceIds[edgeIndex]}</span>}
              </li>)}</ol>
            </details>
          ))}
        </section>
      )}
      {evidence && (
        <section aria-labelledby="provenance-heading">
          <h2 id="provenance-heading">Provenance{synthetic && ' · Synthetic fixture'}</h2>
          {evidence.items.length === 0 && <p>No provenance entries are available.</p>}
          {evidence.items.map(record => <details key={record.id}>
            <summary>{label(record.evidenceClass)} · {label(record.confidence)}</summary>
            <p id={record.id} tabIndex={-1}>{label(record.reasonCode)}</p>
            {record.location && <p><code>{record.location.path}:{record.location.startLine}–{record.location.endLine}</code></p>}
            {record.contractPointer !== undefined && <p><code>{record.contractPointer || '/'}</code></p>}
            <code>{record.id}</code>
          </details>)}
          {evidence.nextCursor && <Link href={{ pathname: '/evidence', query: { org, repo, change, cursor: evidence.nextCursor } }}>
            Next evidence page
          </Link>}
        </section>
      )}
    </main>
  );
}
