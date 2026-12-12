import type { Pool, PoolClient } from 'pg';
import type { GraphSnapshot } from '@parallax/evidence-contracts';
import { assertFinalizedGraph } from '@parallax/evidence-graph';
import { evaluateImpact } from '@parallax/impact-engine';
import { matchesTrustedGraphScope, type TrustedGraphScopePolicy } from './trusted-scope.ts';
import { uuid, type QueueScope } from './outbox.ts';

type Disposition = 'awaiting_review' | 'rejected' | 'published' | 'missing';

async function remember(client: PoolClient, scope: QueueScope, state: Exclude<Disposition, 'missing'>,
  reason: string | null = null, snapshot: string | null = null) {
  await client.query(`
    INSERT INTO ci_graph_promotions(organization_id,intake_id,state,reason_code,snapshot_id)
    VALUES($1,$2,$3,$4,$5)
    ON CONFLICT (organization_id,intake_id) DO UPDATE
    SET state=EXCLUDED.state, reason_code=EXCLUDED.reason_code, snapshot_id=EXCLUDED.snapshot_id, updated_at=now()
    WHERE ci_graph_promotions.state = 'awaiting_review'`,
  [scope.organizationId, scope.aggregateId, state, reason, snapshot]);
  return state;
}

async function insertMembers(client: PoolClient, graph: GraphSnapshot, snapshot: string) {
  const organization = graph.context.organizationId;
  await client.query(`
    INSERT INTO evidence_provenance (organization_id,snapshot_id,provenance_id,evidence_class,metadata)
    SELECT $1,$2,r.id,r."evidenceClass", x.value - 'id' - 'evidenceClass' - 'scopeId' - 'schemaVersion'
    FROM jsonb_array_elements($3::jsonb) AS x(value)
    CROSS JOIN LATERAL jsonb_to_record(x.value) AS r(id text,"evidenceClass" text)
    `, [organization, snapshot, JSON.stringify(graph.provenance)]);
  // Store the complete allowlisted provenance DTO except the normalized columns.
  await client.query(`
    INSERT INTO graph_nodes (organization_id,snapshot_id,node_id,node_type,attributes)
    SELECT $1,$2,n.id,n.type,n.attributes
    FROM jsonb_to_recordset($3::jsonb) AS n(id text,type text,attributes jsonb)`,
  [organization, snapshot, JSON.stringify(graph.nodes)]);
  await client.query(`
    INSERT INTO graph_node_provenance (organization_id,snapshot_id,node_id,provenance_id)
    SELECT $1,$2,n.id, p
    FROM jsonb_to_recordset($3::jsonb) AS n(id text,"provenanceIds" jsonb)
    CROSS JOIN LATERAL jsonb_array_elements_text(n."provenanceIds") AS p`,
  [organization, snapshot, JSON.stringify(graph.nodes.map(({ id, provenanceIds }) => ({ id, provenanceIds })))]);
  await client.query(`
    INSERT INTO graph_edges (organization_id,snapshot_id,edge_id,source_node_id,target_node_id,edge_type,confidence,provenance_id)
    SELECT $1,$2,e.id,e.source,e.target,e.type,e.confidence,e."provenanceId"
    FROM jsonb_to_recordset($3::jsonb) AS e(id text,source text,target text,type text,confidence text,"provenanceId" text)`,
  [organization, snapshot, JSON.stringify(graph.edges)]);
}

export async function promoteReviewedGraph(pool: Pool, scope: QueueScope): Promise<Disposition> {
  if (!uuid.test(scope.organizationId) || !uuid.test(scope.aggregateId)) return 'missing';
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT set_config('app.current_organization_id',$1,true)", [scope.organizationId]);
    const result = await work(client, scope);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

async function work(client: PoolClient, scope: QueueScope): Promise<Disposition> {
  const intake = await client.query<{
    analysis_run_id: string; repository_id: string; contract_version_id: string; commit_sha: string;
    contract_digest: string; report: unknown; request_digest: string; review_request: string | null;
    review_graph: string | null; active: boolean; analyzer_version: string; status: string; locator: string;
    expected_workflow_ref: string; expected_workflow_sha: string; required_checks: string[]; run_attempt: number;
    expected_include_roots: string[] | null; expected_exclude_roots: string[] | null; allowed_languages: string[] | null;
    required_limitations: string[]; expected_max_files: number | null; expected_max_file_bytes: number | null;
    expected_max_total_bytes: number | null; expected_analyzer_name: string | null; expected_analyzer_version: string | null;
    expected_adapter_name: string | null; expected_adapter_version: string | null;
  }>(`
    SELECT t.analysis_run_id,t.repository_id,t.contract_version_id,t.commit_sha,t.contract_digest,t.report,t.request_digest,
      v.request_digest AS review_request,v.graph_digest AS review_graph,
      w.active AND r.status='active' AND i.status='active' AS active,
      a.analyzer_version,a.status,r.full_name AS locator,w.expected_workflow_ref,w.expected_workflow_sha,
      w.required_checks,t.run_attempt,w.expected_include_roots,w.expected_exclude_roots,w.allowed_languages,
      w.required_limitations,w.expected_max_files,w.expected_max_file_bytes,w.expected_max_total_bytes,
      w.expected_analyzer_name,w.expected_analyzer_version,w.expected_adapter_name,w.expected_adapter_version
    FROM ci_report_intake t
    JOIN trusted_workflows w ON (w.organization_id,w.id,w.repository_id)=(t.organization_id,t.trusted_workflow_id,t.repository_id)
    JOIN repositories r ON (r.organization_id,r.id)=(t.organization_id,t.repository_id)
    JOIN github_installations i ON (i.organization_id,i.id)=(t.organization_id,r.installation_id)
    JOIN analysis_runs a ON (a.organization_id,a.id)=(t.organization_id,t.analysis_run_id)
    LEFT JOIN ci_graph_reviews v ON (v.organization_id,v.intake_id)=(t.organization_id,t.id)
    WHERE t.organization_id=$1 AND t.id=$2`, [scope.organizationId, scope.aggregateId]);
  const row = intake.rows[0];
  if (!row) return 'missing';
  await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [`graph:${scope.organizationId}:${row.analysis_run_id}`]);
  const prior = await client.query<{ state: Disposition }>(
    'SELECT state FROM ci_graph_promotions WHERE organization_id=$1 AND intake_id=$2', [scope.organizationId, scope.aggregateId]);
  if (prior.rows[0] && prior.rows[0].state !== 'awaiting_review') return prior.rows[0].state;
  if (!row.active || row.status !== 'succeeded') return remember(client, scope, 'rejected', 'RUN_OR_TRUST_INACTIVE');
  if (!row.review_request || !row.review_graph) return remember(client, scope, 'awaiting_review', 'INDEPENDENT_REVIEW_REQUIRED');
  if (row.review_request !== row.request_digest) return remember(client, scope, 'rejected', 'REVIEW_DIGEST_MISMATCH');
  let graph: GraphSnapshot;
  try {
    const candidate = row.report as GraphSnapshot;
    const context = candidate.context;
    const scopePolicy: TrustedGraphScopePolicy = {
      analyzerName: row.expected_analyzer_name, analyzerVersion: row.expected_analyzer_version,
      adapterName: row.expected_adapter_name, adapterVersion: row.expected_adapter_version,
      includeRoots: row.expected_include_roots, excludeRoots: row.expected_exclude_roots,
      allowedLanguages: row.allowed_languages, requiredLimitations: row.required_limitations,
      maxFiles: row.expected_max_files, maxFileBytes: row.expected_max_file_bytes,
      maxTotalBytes: row.expected_max_total_bytes,
    };
    const configured = [scopePolicy.analyzerName, scopePolicy.analyzerVersion, scopePolicy.adapterName,
      scopePolicy.adapterVersion, scopePolicy.includeRoots, scopePolicy.excludeRoots, scopePolicy.allowedLanguages,
      scopePolicy.requiredLimitations, scopePolicy.maxFiles, scopePolicy.maxFileBytes, scopePolicy.maxTotalBytes]
      .every(value => value !== null && value !== undefined);
    if (!configured) return remember(client, scope, 'rejected', 'SCOPE_POLICY_UNCONFIGURED');
    if (row.analyzer_version !== row.expected_analyzer_version) {
      return remember(client, scope, 'rejected', 'ANALYZER_VERSION_POLICY_MISMATCH');
    }
    if (!matchesTrustedGraphScope(candidate, scopePolicy)) {
      return remember(client, scope, 'rejected', 'GRAPH_SCOPE_POLICY_MISMATCH');
    }
    assertFinalizedGraph(candidate, {
      ...context, organizationId: scope.organizationId, repositoryId: row.repository_id, analysisRunId: row.analysis_run_id,
      commitSha: row.commit_sha, contractVersionId: row.contract_version_id, contractDigest: `sha256:${row.contract_digest}`,
      analyzerName: row.expected_analyzer_name!, analyzerVersion: row.expected_analyzer_version!,
      adapterName: row.expected_adapter_name!, adapterVersion: row.expected_adapter_version!,
      repositoryLocator: row.locator, mode: 'customer_authorized',
      scope: { ...context.scope, includeRoots: row.expected_include_roots!, excludeRoots: row.expected_exclude_roots! },
    });
    if (candidate.digest !== row.review_graph) return remember(client, scope, 'rejected', 'REVIEW_DIGEST_MISMATCH');
    const verificationNodes = candidate.nodes.filter(node => node.type === 'verification_check');
    const verificationRecords = candidate.provenance.filter(record => record.artifactKind === 'ci_verification');
    if (verificationNodes.length || verificationRecords.length) {
      const requiredChecks = row.required_checks ?? [];
      if (!Array.isArray(requiredChecks) || requiredChecks.length > 100 ||
        requiredChecks.some(name => typeof name !== 'string' || !name.trim() || name.length > 200) ||
        new Set(requiredChecks).size !== requiredChecks.length ||
        !row.expected_workflow_ref || !row.expected_workflow_sha) {
        return remember(client, scope, 'rejected', 'INVALID_VERIFICATION_POLICY');
      }
      const commitNode = candidate.nodes.find(node => node.type === 'commit' && node.attributes.sha === row.commit_sha);
      const records = new Map(candidate.provenance.map(record => [record.id, record]));
      if (!commitNode || verificationNodes.length !== verificationRecords.length ||
        candidate.context.mode !== 'customer_authorized' ||
        verificationRecords.some(record => record.evidenceClass !== 'ci_verification' ||
          record.producerName !== 'github-actions' || record.producerVersion !== row.expected_workflow_sha)) {
        return remember(client, scope, 'rejected', 'UNTRUSTED_VERIFICATION_EVIDENCE');
      }
      const linkedVerificationIds = new Set<string>();
      const checkIds = new Set<string>();
      for (const node of verificationNodes) {
        const linkedId = node.provenanceIds[0];
        linkedVerificationIds.add(linkedId);
        checkIds.add(node.attributes.checkId);
        if (!node.attributes.name || node.attributes.workflowRef !== row.expected_workflow_ref ||
          !Number.isSafeInteger(node.attributes.attempt) || node.attributes.attempt !== row.run_attempt ||
          node.provenanceIds.length !== 1 || records.get(linkedId)?.artifactKind !== 'ci_verification' ||
          !candidate.edges.some(edge => edge.type === 'VERIFIED_BY' && edge.source === commitNode.id &&
            edge.target === node.id && edge.provenanceId === linkedId)) {
          return remember(client, scope, 'rejected', 'UNTRUSTED_VERIFICATION_EVIDENCE');
        }
      }
      if (linkedVerificationIds.size !== verificationRecords.length || checkIds.size !== verificationNodes.length ||
        candidate.nodes.some(node => node.type !== 'verification_check' &&
          node.provenanceIds.some(id => verificationRecords.some(record => record.id === id)))) {
        return remember(client, scope, 'rejected', 'UNTRUSTED_VERIFICATION_EVIDENCE');
      }
    }
    graph = candidate;
  } catch {
    return remember(client, scope, 'rejected', 'INVALID_REVIEWED_GRAPH');
  }
  const changes = graph.nodes.filter(node => node.type === 'contract_change');
  if (changes.length > 16) return remember(client, scope, 'rejected', 'GRAPH_CHANGE_LIMIT');
  const evaluations = [];
  for (const node of changes) {
    const match = await client.query<{ id: string }>(`
      SELECT id FROM contract_changes WHERE organization_id=$1 AND candidate_version_id=$2
       AND stable_change_key=$3 AND rule_id=$4 AND json_pointer=$5 LIMIT 2`,
    [scope.organizationId, row.contract_version_id, node.attributes.changeId, node.attributes.ruleId, node.attributes.pointer]);
    if (match.rowCount !== 1) return remember(client, scope, 'rejected', 'CHANGE_NOT_BOUND');
    const verificationPolicy = row.required_checks?.length ? {
      requiredChecks: row.required_checks, workflowRef: row.expected_workflow_ref,
    } : undefined;
    evaluations.push({ id: match.rows[0].id, impact: evaluateImpact(graph, graph.context, node.attributes.changeId, {}, verificationPolicy) });
  }
  const existing = await client.query<{ id: string; graph_digest: string }>(`
    SELECT id,graph_digest FROM graph_snapshots WHERE organization_id=$1 AND analysis_run_id=$2 AND state='finalized' LIMIT 2`,
  [scope.organizationId, row.analysis_run_id]);
  if (existing.rows.length) {
    return existing.rowCount === 1 && existing.rows[0].graph_digest === graph.digest
      ? remember(client, scope, 'published', null, existing.rows[0].id)
      : remember(client, scope, 'rejected', 'GRAPH_CONFLICT');
  }
  const inserted = await client.query<{ id: string }>(`
    INSERT INTO graph_snapshots (organization_id,repository_id,analysis_run_id,contract_version_id,commit_sha,contract_digest,
      graph_digest,scope_id,schema_version,builder_version,node_count,edge_count,provenance_count)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,1,$9,$10,$11,$12) RETURNING id`,
  [scope.organizationId, row.repository_id, row.analysis_run_id, row.contract_version_id, row.commit_sha, row.contract_digest,
    graph.digest, graph.scopeId, graph.context.graphBuilderVersion, graph.nodes.length, graph.edges.length, graph.provenance.length]);
  const snapshot = inserted.rows[0].id;
  await insertMembers(client, graph, snapshot);
  await client.query("UPDATE graph_snapshots SET state='finalized' WHERE organization_id=$1 AND id=$2", [scope.organizationId, snapshot]);
  for (const { id, impact } of evaluations) {
    await client.query(`
      INSERT INTO impact_assessments (organization_id,snapshot_id,assessment_id,change_id,assessment_digest,rule_set_version,
        structural_severity,source_impact_state,runtime_state,test_coverage_state,result)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`, [
      scope.organizationId, snapshot, impact.assessmentId, id, impact.digest, impact.ruleSetVersion, impact.structuralSeverity,
      impact.sourceImpactState, impact.runtimeImpactState, impact.testCoverageState, impact,
    ]);
    const provenance = [...new Set(impact.paths.flatMap(path => path.provenanceIds))];
    const verificationProvenance = [...new Set(impact.verification?.checks.flatMap(check => check.evidenceIds) ?? [])];
    await client.query(`
      INSERT INTO impact_evidence_links (organization_id,snapshot_id,assessment_id,provenance_id,relation_role)
      SELECT $1::uuid,$2::uuid,$3::text,id,'impact_path' FROM unnest($4::text[]) AS id
      UNION ALL
      SELECT $1::uuid,$2::uuid,$3::text,id,'verification' FROM unnest($5::text[]) AS id`,
    [scope.organizationId, snapshot, impact.assessmentId, provenance, verificationProvenance]);
  }
  return remember(client, scope, 'published', null, snapshot);
}
