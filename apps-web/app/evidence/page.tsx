import { cookies } from 'next/headers';
import Link from 'next/link';
import { resolveApiBase } from '../../lib/api-target';
import ExplanationPanel from '../../components/ExplanationPanel';

type Query = Record<string, string | string[] | undefined>;
type ReadyImpact = {
  structuralSeverity: string;
  sourceImpactState: string;
  runtimeImpactState: string;
  testCoverageState: string;
  verification?: {
    state: string;
    workflowRef: string;
    requiredChecks: string[];
    checks: Array<{
      checkId: string; name: string; attempt: number; commitSha: string;
      conclusion: string; evidenceIds: string[];
    }>;
  };
  commitSha: string;
  graphDigest: string;
  mode: string;
  paths: Array<{ callSite: string; edgeIds: string[]; provenanceIds: string[]; confidence: string }>;
  reasonCodes: string[];
  limitations: string[];
};
type EvidencePage = { items: Array<{
  id: string; evidenceClass: string; confidence: string; reasonCode: string;
  producerName?: string; producerVersion?: string;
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
  const signInEnabled = !localCompose && process.env.PARALLAX_BROWSER_SIGN_IN === 'enabled';
  const base = resolveApiBase(prefix, localCompose);
  const cursor = typeof params.cursor === 'string' && /^sha256:[a-f0-9]{64}$/u.test(params.cursor) ? params.cursor : null;
  let assessment: ReadyImpact | null = null;
  let evidence: EvidencePage | null = null;
  let status = 'Enter the workspace, repository, and change IDs to load evidence.';
  if (!prefix) status = 'The live API is not configured for this console.';
  else if (!base) status = 'The evidence service could not be reached.';
  else if (selected.some(Boolean) && !selected.every(value => uuid.test(value))) status = 'Enter valid IDs for all three fields.';
  else if (selected.every(value => uuid.test(value))) {
    const session = (await cookies()).get('__Host-parallax-session')?.value;
    if (!session || !/^[A-Za-z0-9_-]{43}$/u.test(session)) {
      status = localCompose ? 'Sign-in is disabled in the local Compose stack.' : 'Sign in to view this change.';
    } else {
      try {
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
      {['Sign in to view this change.', 'Your session has expired. Sign in again.'].includes(status) && signInEnabled &&
        <form action="/v1/auth/start" method="get" className="sign-in-form">
          <button type="submit">Sign in</button>
        </form>}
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
          {assessment.verification && (
            <section className="live-verification" aria-labelledby="verification-heading">
              <h3 id="verification-heading">CI verification</h3>
              <p className="live-verification__status" role="status">
                {assessment.verification.state === 'passed' && 'All required checks passed for this commit.'}
                {assessment.verification.state === 'failed' && 'At least one required check failed for this commit.'}
                {assessment.verification.state === 'stale' && 'Verification evidence belongs to a different commit.'}
                {assessment.verification.state === 'incomplete' && 'Required checks are missing, pending, skipped, or the analysis was incomplete.'}
                {assessment.verification.state === 'untrusted' && 'Verification evidence did not satisfy the trust policy.'}
                {assessment.verification.state === 'discovered' && 'Checks were observed, but required verification is not complete.'}
                {assessment.verification.state === 'required' && 'Required verification has not completed.'}
                {assessment.verification.state === 'not_observed' && 'No verification evidence was observed.'}
              </p>
              <p>Trusted workflow <code>{assessment.verification.workflowRef}</code></p>
              <ul className="live-verification__checks">
                {assessment.verification.requiredChecks.map(name => {
                  const check = assessment.verification!.checks.filter(item => item.name === name)
                    .sort((a, b) => b.attempt - a.attempt)[0];
                  const evidenceId = check?.evidenceIds[0];
                  return <li key={name}>
                    <span className="live-verification__name">{name}</span>
                    <span className="live-verification__result">
                      {check ? label(check.conclusion) + ' · attempt ' + check.attempt : 'Not observed'}
                    </span>
                    {evidenceId && visibleEvidence.has(evidenceId)
                      ? <a href={'#' + evidenceId}>Evidence receipt</a>
                      : evidenceId ? <span>Evidence receipt unavailable</span> : null}
                  </li>;
                })}
              </ul>
            </section>
          )}
          {!synthetic && (
            <ExplanationPanel
              organizationId={org}
              repositoryId={repo}
              changeId={change}
              enabled={process.env.PARALLAX_AI_UI_ENABLED === 'enabled'}
              evidenceIds={evidence?.items.map(item => item.id) ?? []}
            />
          )}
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
            {record.producerName && <p>Producer <code>{record.producerName}{record.producerVersion ? '@' + record.producerVersion : ''}</code></p>}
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
