'use client';

import { useEffect, useRef, useState } from 'react';

type Claim = {
  id: string;
  evidenceClass: string;
  confidence: string;
  reasonCode: string;
  evidenceIds: string[];
};
type Outcome = {
  state?: string;
  reason?: string;
  assessmentDigest?: string;
  packetDigest?: string;
  claims?: Claim[];
};
type Job = {
  taskId: string;
  state: 'queued' | 'running' | 'completed' | 'blocked' | 'failed';
  outcome?: Outcome | null;
};
type Props = {
  organizationId: string;
  repositoryId: string;
  changeId: string;
  enabled: boolean;
  evidenceIds: string[];
};

function errorText(response: Response, body: unknown): string {
  const code = body && typeof body === 'object' && 'error' in body &&
    body.error && typeof body.error === 'object' && 'code' in body.error &&
    typeof body.error.code === 'string' ? body.error.code : '';
  if (code === 'AI_DISABLED') return 'AI evidence selection is disabled by deployment or workspace policy.';
  if (code === 'ACCESS_DENIED') return 'This change is not available for your account or the request origin is not trusted.';
  if (code === 'AUTH_REQUIRED' || response.status === 401) return 'Your session has expired. Sign in again.';
  if (response.status === 404) return 'This change or explanation task is no longer available.';
  return 'The evidence-selection service could not complete the request.';
}

function outcomeText(outcome: Outcome | null | undefined): string {
  switch (outcome?.reason) {
    case 'policy_or_provider_unavailable': return 'Blocked by the active workspace AI policy or provider configuration.';
    case 'policy_changed': return 'The active workspace policy changed while the request was running. No selection was saved.';
    case 'unsupported_assessment': return 'Only customer-authorized assessments can be sent for evidence selection.';
    case 'provider_error': return 'The approved provider returned an error. Deterministic impact data is unchanged.';
    case 'timeout': return 'The provider did not respond within the allowed time.';
    case 'invalid_output': return 'The provider response did not satisfy the evidence-selection contract.';
    case 'interrupted_provider_call': return 'The previous provider call was interrupted. It was not retried to avoid duplicate spend.';
    case 'evidence_unavailable': return 'There are no eligible provenance records for this assessment.';
    default: return 'The selection could not be completed. Deterministic impact data is unchanged.';
  }
}

const label = (value: string) => value.replaceAll('_', ' ');

export default function ExplanationPanel({
  organizationId, repositoryId, changeId, enabled, evidenceIds,
}: Props) {
  const [job, setJob] = useState<Job | null>(null);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState('');
  const polls = useRef(0);
  const requestPath = `/v1/organizations/${encodeURIComponent(organizationId)}/repositories/${encodeURIComponent(repositoryId)}/changes/${encodeURIComponent(changeId)}/explanations`;
  const visibleEvidence = new Set(evidenceIds);

  useEffect(() => {
    if (!taskId) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    polls.current = 0;
    const poll = async () => {
      if (stopped) return;
      polls.current += 1;
      try {
        const response = await fetch(`${requestPath}/${encodeURIComponent(taskId)}`, {
          method: 'GET', credentials: 'same-origin', cache: 'no-store', redirect: 'error',
          signal: controller.signal, headers: { accept: 'application/json' },
        });
        let body: unknown = {};
        try { body = await response.json(); } catch { /* handled below without echoing response content */ }
        if (!response.ok) {
          setError(errorText(response, body));
          setTaskId(null);
          return;
        }
        const result = body as Job;
        if (!result || result.taskId !== taskId ||
          !['queued', 'running', 'completed', 'blocked', 'failed'].includes(result.state)) {
          setError('The evidence-selection service returned an invalid task status.');
          setTaskId(null);
          return;
        }
        setJob(result);
        if (result.state === 'completed' || result.state === 'blocked' || result.state === 'failed') {
          setTaskId(null);
        } else if (polls.current >= 60) {
          setError('The task is still processing. Refresh this page to check its status.');
          setTaskId(null);
        } else {
          timer = setTimeout(() => { void poll(); }, 1000);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError('The evidence-selection task could not be reached. Refresh this page to check its status.');
          setTaskId(null);
        }
      }
    };
    void poll();
    return () => {
      stopped = true;
      controller.abort();
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [taskId, requestPath]);

  async function requestSelection() {
    if (!enabled || requesting || job || taskId) return;
    setRequesting(true);
    setError('');
    try {
      const response = await fetch(requestPath, {
        method: 'POST', credentials: 'same-origin', cache: 'no-store', redirect: 'error',
        headers: { accept: 'application/json' },
      });
      let body: unknown = {};
      try { body = await response.json(); } catch { /* safe generic error below */ }
      if (!response.ok) {
        setError(errorText(response, body));
        return;
      }
      const result = body as { taskId?: unknown; state?: unknown };
      if (typeof result.taskId !== 'string' ||
        !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u.test(result.taskId) ||
        !['queued', 'running', 'completed', 'blocked', 'failed'].includes(String(result.state))) {
        setError('The evidence-selection service returned an invalid task receipt.');
        return;
      }
      setJob({ taskId: result.taskId, state: result.state as Job['state'] });
      setTaskId(result.taskId);
    } catch {
      setError('The evidence-selection service could not be reached.');
    } finally {
      setRequesting(false);
    }
  }

  return (
    <section className="live-explanation" aria-labelledby="explanation-heading">
      <div className="live-explanation__heading">
        <div>
          <h3 id="explanation-heading">AI evidence selection</h3>
          <p>The model can select existing provenance records only. It cannot write impact facts or change verification status.</p>
        </div>
        {enabled && !job && <button type="button" onClick={requestSelection} disabled={requesting || Boolean(taskId)}>
          {requesting ? 'Submitting…' : 'Select supporting evidence'}
        </button>}
      </div>
      {!enabled && <p role="status">Disabled for this deployment. Enable the approved AI UI flag only during a qualified provider window.</p>}
      {error && <p className="live-explanation__error" role="alert">{error}</p>}
      {requesting && <p role="status">Submitting an authorized evidence-selection request…</p>}
      {job && (job.state === 'queued' || job.state === 'running') && (
        <p role="status">{job.state === 'queued' ? 'Queued for evidence selection.' : 'Selecting eligible evidence records…'}</p>
      )}
      {job?.state === 'blocked' && <p role="status">{outcomeText(job.outcome)}</p>}
      {job?.state === 'failed' && <p role="status">{outcomeText(job.outcome)}</p>}
      {job?.state === 'completed' && job.outcome?.state === 'ready' && (
        <div className="live-explanation__result">
          <p role="status">Evidence selection completed. The deterministic assessment above remains authoritative.</p>
          {job.outcome.assessmentDigest && <p>Assessment <code>{job.outcome.assessmentDigest}</code></p>}
          <ul>
            {(job.outcome.claims ?? []).map(claim => (
              <li key={claim.id}>
                <span>{label(claim.evidenceClass)} · {label(claim.confidence)} · {label(claim.reasonCode)}</span>
                {claim.evidenceIds.map(id => visibleEvidence.has(id)
                  ? <a key={id} href={`#${id}`}>View provenance</a>
                  : <code key={id}>{id}</code>)}
              </li>
            ))}
          </ul>
        </div>
      )}
      {job?.state === 'completed' && job.outcome?.state !== 'ready' && (
        <p role="status">No evidence selection was saved. Deterministic impact and verification values are unchanged.</p>
      )}
    </section>
  );
}
