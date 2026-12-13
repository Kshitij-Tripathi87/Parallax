import { cookies } from 'next/headers';
import { resolveApiBase } from '../../lib/api-target';

type Query = Record<string, string | string[] | undefined>;
type Organization = { id: string; name: string; slug: string; status: string; role: string };
type Repository = {
  id: string; fullName: string; defaultBranch: string | null; isPrivate: boolean; installation: string;
};
type Change = {
  id: string;
  stableChangeKey: string;
  ruleId: string;
  ruleVersion: string;
  changeKind: string;
  structuralSeverity: string;
  operationId: string | null;
  httpMethod: string | null;
  apiPath: string | null;
  jsonPointer: string;
  detectedAt: string;
  sourceName: string;
  sourceStatus: string;
  mappingState: string;
  sourceImpactState: string | null;
  testCoverageState: string | null;
  verificationState: string | null;
  commitSha: string | null;
  assessmentDigest: string | null;
};
type List<T> = { items: T[] };
type LoadState = 'ready' | 'unauthenticated' | 'unavailable' | 'denied';

const label = (value: string | null | undefined) => value
  ? value.replaceAll('_', ' ')
  : 'not observed';

async function getJson<T>(base: URL, path: string, session: string): Promise<{ status: number; data?: T }> {
  const response = await fetch(new URL(path, base), {
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(4500),
    headers: { cookie: `__Host-parallax-session=${session}`, accept: 'application/json' },
  });
  if (!response.ok) return { status: response.status };
  return { status: response.status, data: await response.json() as T };
}

export const dynamic = 'force-dynamic';

export default async function WorkspacePage({ searchParams }: { searchParams: Promise<Query> }) {
  const params = await searchParams;
  const apiUrl = process.env.PARALLAX_API_URL;
  const localCompose = process.env.PARALLAX_LOCAL_COMPOSE === 'true';
  const signInEnabled = !localCompose && process.env.PARALLAX_BROWSER_SIGN_IN === 'enabled';
  const base = resolveApiBase(apiUrl, localCompose);
  const cookieStore = await cookies();
  const session = cookieStore.get('__Host-parallax-session')?.value ?? '';
  const validSession = /^[A-Za-z0-9_-]{43}$/u.test(session);
  let state: LoadState = 'ready';
  let status = '';
  let organizations: Organization[] = [];
  let repositories: Repository[] = [];
  let changes: Change[] = [];
  let selectedOrganization = '';
  let selectedRepository = '';

  if (!apiUrl?.trim() || !base) {
    state = 'unavailable';
    status = 'The live workspace API is not configured for this deployment.';
  } else if (!validSession) {
    state = 'unauthenticated';
    status = localCompose ? 'Sign-in is disabled in the local Compose stack.' : 'Sign in to view your workspaces.';
  } else {
    try {
      const organizationResponse = await getJson<List<Organization>>(base, '/v1/organizations', session);
      if (organizationResponse.status === 401) {
        state = 'unauthenticated';
        status = 'Your session has expired. Sign in again.';
      } else if (organizationResponse.status === 403 || organizationResponse.status === 404) {
        state = 'denied';
        status = 'Workspace access is unavailable for this account.';
      } else if (!organizationResponse.data) {
        state = 'unavailable';
        status = 'The workspace service is temporarily unavailable.';
      } else {
        organizations = Array.isArray(organizationResponse.data.items) ? organizationResponse.data.items : [];
        if (organizations.length === 0) {
          status = 'No workspace memberships are configured for this account.';
        } else {
          const requestedOrganization = typeof params.org === 'string' ? params.org : '';
          selectedOrganization = organizations.some(item => item.id === requestedOrganization)
            ? requestedOrganization : organizations[0].id;
          const repositoryResponse = await getJson<List<Repository>>(base,
            `/v1/organizations/${encodeURIComponent(selectedOrganization)}/repositories`, session);
          if (repositoryResponse.status === 401) {
            state = 'unauthenticated';
            status = 'Your session has expired. Sign in again.';
          } else if (repositoryResponse.status === 403 || repositoryResponse.status === 404) {
            state = 'denied';
            status = 'Repository access is unavailable for this workspace.';
          } else if (!repositoryResponse.data) {
            state = 'unavailable';
            status = 'Repositories could not be loaded. Try again.';
          } else {
            repositories = Array.isArray(repositoryResponse.data.items) ? repositoryResponse.data.items : [];
            const requestedRepository = typeof params.repo === 'string' ? params.repo : '';
            selectedRepository = repositories.some(item => item.id === requestedRepository)
              ? requestedRepository : (repositories[0]?.id ?? '');
            if (!selectedRepository) {
              status = 'No repositories have been granted to your account in this workspace.';
            } else {
              const changeResponse = await getJson<List<Change>>(base,
                `/v1/organizations/${encodeURIComponent(selectedOrganization)}/repositories/${encodeURIComponent(selectedRepository)}/changes`,
                session);
              if (changeResponse.status === 401) {
                state = 'unauthenticated';
                status = 'Your session has expired. Sign in again.';
              } else if (changeResponse.status === 403 || changeResponse.status === 404) {
                state = 'denied';
                status = 'Change data is unavailable for this repository.';
              } else if (!changeResponse.data) {
                state = 'unavailable';
                status = 'Changes could not be loaded. Try again.';
              } else {
                changes = Array.isArray(changeResponse.data.items) ? changeResponse.data.items : [];
                if (changes.length === 0) status = 'No mapped contract changes have been published for this repository yet.';
              }
            }
          }
        }
      }
    } catch {
      state = 'unavailable';
      status = 'The workspace service could not be reached. Try again.';
    }
  }

  const selected = repositories.find(item => item.id === selectedRepository);
  const selectedOrg = organizations.find(item => item.id === selectedOrganization);
  return (
    <main className="live-evidence workspace-page">
      <header className="workspace-header">
        <a href="/workspace" className="workspace-brand">parallax</a>
        <div>
          <p className="workspace-eyebrow">DEPENDENCY INTELLIGENCE</p>
          <h1>Workspace</h1>
          <p>Review API changes against the repositories your team has authorized.</p>
        </div>
      </header>

      {state === 'unauthenticated' && (
        <section className="workspace-state" aria-labelledby="workspace-sign-in">
          <h2 id="workspace-sign-in">Sign in required</h2>
          <p role="status">{status}</p>
          {signInEnabled && <form action="/v1/auth/start" method="get" className="sign-in-form">
            <button type="submit">Sign in</button>
          </form>}
        </section>
      )}

      {state === 'unavailable' && <section className="workspace-state"><p role="status">{status}</p></section>}
      {state === 'denied' && <section className="workspace-state"><p role="status">{status}</p></section>}

      {state === 'ready' && validSession && (
        <>
          <section className="workspace-context" aria-labelledby="workspace-context-heading">
            <div>
              <p className="workspace-eyebrow">AUTHORIZED CONTEXT</p>
              <h2 id="workspace-context-heading">{selectedOrg?.name ?? 'Select a workspace'}</h2>
              <p>{selected?.fullName ?? 'Choose an authorized repository to inspect its changes.'}</p>
            </div>
            {organizations.length > 0 && <div className="workspace-selectors">
              <form action="/workspace" method="get" className="workspace-selector-form">
                <label>Workspace
                  <select name="org" defaultValue={selectedOrganization}>
                    {organizations.map(item => <option key={item.id} value={item.id}>{item.name} · {item.role}</option>)}
                  </select>
                </label>
                <button type="submit">Open workspace</button>
              </form>
              <form action="/workspace" method="get" className="workspace-selector-form">
                <input type="hidden" name="org" value={selectedOrganization} />
                <label>Repository
                  <select name="repo" defaultValue={selectedRepository} disabled={repositories.length === 0}>
                    {repositories.map(item => <option key={item.id} value={item.id}>{item.fullName}</option>)}
                  </select>
                </label>
                <button type="submit" disabled={repositories.length === 0}>Open repository</button>
              </form>
            </div>}
          </section>

          <section className="workspace-changes" aria-labelledby="workspace-changes-heading">
            <div className="workspace-section-heading">
              <div>
                <p className="workspace-eyebrow">CONTRACT INTELLIGENCE</p>
                <h2 id="workspace-changes-heading">Changes</h2>
              </div>
              <span>{changes.length} {changes.length === 1 ? 'change' : 'changes'}</span>
            </div>
            {status && <p role="status" className="workspace-status">{status}</p>}
            {!status && changes.length > 0 && (
              <div className="workspace-change-list">
                {changes.map(change => {
                  const href = `/evidence?org=${encodeURIComponent(selectedOrganization)}&repo=${encodeURIComponent(selectedRepository)}&change=${encodeURIComponent(change.id)}`;
                  return <article className="workspace-change" key={change.id}>
                    <div className="workspace-change__main">
                      <p className="workspace-eyebrow">{change.sourceName} · {label(change.changeKind)}</p>
                      <h3>{change.httpMethod ? `${change.httpMethod} ` : ''}{change.apiPath ?? change.operationId ?? change.jsonPointer}</h3>
                      <p><code>{change.jsonPointer}</code></p>
                      <p className="workspace-change__meta">
                        <span>Structural risk: {label(change.structuralSeverity)}</span>
                        <span>Source impact: {label(change.sourceImpactState)}</span>
                        <span>Verification: {label(change.verificationState)}</span>
                      </p>
                    </div>
                    <div className="workspace-change__side">
                      <span className="workspace-mapping">{label(change.mappingState)} mapping</span>
                      <a href={href}>Inspect evidence <span aria-hidden="true">→</span></a>
                    </div>
                  </article>;
                })}
              </div>
            )}
          </section>
          {organizations.length === 0 && <p role="status">{status}</p>}
        </>
      )}
    </main>
  );
}
