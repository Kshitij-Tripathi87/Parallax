import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { generateKeyPair, SignJWT } from 'jose';
import { Pool } from 'pg';
import { assertFinalizedGraph, digest, edgeIdentity, nodeIdentity, provenanceIdentity, scopeIdentity, snapshotIdentity } from '@parallax/evidence-graph';
import { matchesTrustedGraphScope } from '../../worker/src/trusted-scope.ts';
import { evaluateImpact } from '@parallax/impact-engine';
import type { EdgeType, GraphContext, NodeIdentity, ProvenanceInput } from '@parallax/evidence-contracts';
import { PgBoss } from 'pg-boss';
import { dispatchOutbox, explanationQueue, graphQueue } from '../../worker/src/outbox.ts';
import { promoteReviewedGraph } from '../../worker/src/promotion.ts';
import { runExplanationJob } from '../../worker/src/explain-job.ts';
import { postgresExplanationJobs } from '../src/explanation-jobs.ts';
import { createApi } from '../src/app.ts';
import { postgresEvidenceRevision } from '../src/evidence-stream.ts';
import { postgresIntakeStore, type Submission } from '../src/intake.ts';
import { postgresGraphReads } from '../src/reads.ts';
import { postgresWorkspaceReads } from '../src/workspaces.ts';
import { createCiVerifier, type CiIdentity } from '../src/oidc.ts';

const database = process.env.PARALLAX_TEST_DATABASE_URL;
test('PAR-EG-X-011 PAR-EG-X-012 PAR-EG-X-019 native PostgreSQL binds replay, rollback and concurrent promotion', { skip: !database }, async t => {
  const admin = new Pool({ connectionString: database, max: 2 });
  const client = await admin.connect();
  const org = randomUUID();
  const repo = randomUUID();
  const run = randomUUID();
  const version = randomUUID();
  const user = randomUUID();
  const testRole = `parallax_test_${randomBytes(6).toString('hex')}`;
  const token = randomBytes(32).toString('base64url');
  const actor: CiIdentity = {
    repositoryId: '987650', ownerId: '42', repository: 'fixture/sample', ref: 'refs/heads/main', audience: 'parallax-native-test',
    subject: 'repo:fixture@42/sample@987650:ref:refs/heads/main',
    workflowRef: 'fixture/sample/.github/workflows/parallax.yml@refs/heads/main',
    jobWorkflowRef: null, commitSha: 'a'.repeat(64), workflowSha: 'b'.repeat(64), runId: '56789', runAttempt: 1,
  };
  const contractDigest = digest('native contract');
  const changeDigest = digest('native change');
  const changeId = randomUUID();
  const pointer = '/paths/~1checkout/post';
  let appPool: Pool | undefined;
  let boss: PgBoss | undefined;
  let seeded = false;
  try {
    const databaseInfo = await client.query("SELECT current_database() AS name, current_setting('server_version_num') AS version");
    assert.equal(databaseInfo.rows[0].name, 'parallax_test', 'native test requires a disposable database');
    assert.match(databaseInfo.rows[0].version, /^18/u);
    await client.query('BEGIN');
    const installation = randomUUID();
    const integration = randomUUID();
    const source = randomUUID();
    await client.query('INSERT INTO organizations (id, name, slug) VALUES ($1,$2,$3)', [org, 'Test organization', org]);
    await client.query("INSERT INTO users (id,identity_provider,provider_subject,email) VALUES ($1,'fixture',$2,$3)", [user, user, `${user}@example.invalid`]);
    await client.query("INSERT INTO memberships (organization_id,user_id,role) VALUES ($1,$2,'member')", [org, user]);
    await client.query(`INSERT INTO github_installations (id,organization_id,github_installation_id,account_login,account_type,status)
      VALUES ($1,$2,987651,'fixture','Organization','active')`, [installation, org]);
    await client.query(`INSERT INTO repositories (id,organization_id,installation_id,github_repository_id,owner_login,name,full_name)
      VALUES ($1,$2,$3,$4,'fixture','sample','fixture/sample')`, [repo, org, installation, actor.repositoryId]);
    await client.query(`INSERT INTO integrations (id,organization_id,provider_key,display_name,status)
      VALUES ($1,$2,'fixture','Test integration','active')`, [integration, org]);
    await client.query(`INSERT INTO contract_sources (id,organization_id,integration_id,source_type,display_name,status)
      VALUES ($1,$2,$3,'upload','Test source','current')`, [source, org, integration]);
    await client.query(`INSERT INTO contract_versions (id,organization_id,contract_source_id,dialect,raw_sha256,canonical_sha256,
      canonicalizer_version,parser_version,validation_status) VALUES ($1,$2,$3,'3.1.0',$4,$4,'1','1','valid')`,
    [version, org, source, contractDigest.slice(7)]);
    await client.query(`INSERT INTO analysis_runs (id,organization_id,repository_id,base_contract_version_id,candidate_contract_version_id,
      commit_sha,analyzer_version,status) VALUES ($1,$2,$3,$4,$4,$5,'1','succeeded')`, [run, org, repo, version, actor.commitSha]);
    await client.query(`INSERT INTO contract_changes(id,organization_id,contract_source_id,base_version_id,candidate_version_id,
      stable_change_key,rule_id,rule_version,change_kind,structural_severity,json_pointer)
      VALUES($1,$2,$3,$4,$4,$5,'operation.removed','1','operation_removed','high',$6)`,
    [changeId, org, source, version, changeDigest, pointer]);
    await client.query(`INSERT INTO trusted_workflows (organization_id,repository_id,workflow_path,allowed_ref_pattern,
      expected_audience,expected_subject,expected_owner_id,expected_repository,expected_workflow_ref,expected_workflow_sha,required_checks,
      expected_include_roots,expected_exclude_roots,allowed_languages,required_limitations,expected_max_files,expected_max_file_bytes,
      expected_max_total_bytes,expected_analyzer_name,expected_analyzer_version,expected_adapter_name,expected_adapter_version)
      VALUES ($1,$2,'.github/workflows/parallax.yml',$3,$4,$5,$6,$7,$8,$9,ARRAY['Build','Unit tests']::text[],
        ARRAY['src']::text[],ARRAY[]::text[],ARRAY['typescript']::text[],ARRAY[]::text[],1,1024,1024,
        'fixture-analyzer','1','fixture-adapter','1')`,
    [org, repo, actor.ref, actor.audience, actor.subject, actor.ownerId, actor.repository, actor.workflowRef, actor.workflowSha]);
    await client.query(`INSERT INTO console_sessions (token_digest,user_id,expires_at) VALUES ($1,$2,now()+interval '10 minutes')`,
    [createHash('sha256').update(token).digest('hex'), user]);
    await client.query(`CREATE ROLE ${testRole} NOLOGIN NOSUPERUSER NOBYPASSRLS;
      GRANT USAGE ON SCHEMA public TO ${testRole};
      GRANT SELECT ON organizations,github_installations,repositories,trusted_workflows,ci_report_intake,memberships,
        repository_read_grants,graph_snapshots TO ${testRole};
      GRANT INSERT ON ci_report_intake,audit_events,outbox_events TO ${testRole};
      GRANT SELECT ON ci_graph_reviews,ci_graph_promotions,analysis_runs,graph_nodes,graph_node_provenance,
        evidence_provenance,graph_edges,contract_changes,impact_assessments,impact_evidence_links,
        policy_sets,ai_explanation_jobs,contract_sources,repository_integration_mappings TO ${testRole};
      GRANT INSERT ON graph_snapshots,ci_graph_promotions,graph_nodes,graph_node_provenance,evidence_provenance,
        graph_edges,impact_assessments,impact_evidence_links,ai_explanation_jobs TO ${testRole};
      GRANT UPDATE (state) ON graph_snapshots TO ${testRole};
      GRANT UPDATE ON ci_graph_promotions TO ${testRole};
      GRANT DELETE ON graph_snapshots TO ${testRole};
      GRANT UPDATE (report) ON ci_report_intake TO ${testRole};
      GRANT UPDATE(state,finished_at,started_at,outcome) ON ai_explanation_jobs TO ${testRole};
      GRANT EXECUTE ON FUNCTION lease_evidence_outbox(INTEGER),complete_evidence_outbox(UUID,TEXT) TO ${testRole};
      GRANT EXECUTE ON FUNCTION expire_evidence_graphs(INTEGER) TO ${testRole};
      GRANT EXECUTE ON FUNCTION lookup_console_session(CHAR(64)) TO ${testRole}`);
    await client.query('COMMIT');
    seeded = true;
    appPool = new Pool({ connectionString: database, options: `-c role=${testRole}`, max: 2 });
    const persistedRole = await appPool.query('SELECT current_user AS name, rolsuper, rolbypassrls FROM pg_roles WHERE rolname=current_user');
    assert.deepEqual(persistedRole.rows[0], { name: testRole, rolsuper: false, rolbypassrls: false });
    await t.test('PAR-EG-105-004 PAR-EG-106-005 runtime login role owns no protected tables and cannot bypass RLS', async () => {
      const relation = await appPool!.query(`
        SELECT count(*)::int AS owned FROM pg_class c JOIN pg_namespace n ON c.relnamespace=n.oid
        WHERE n.nspname='public' AND c.relowner=(SELECT oid FROM pg_roles WHERE rolname=current_user)`);
      assert.equal(relation.rows[0].owned, 0);
      assert.equal(persistedRole.rows[0].rolbypassrls, false);
    });
    const store = postgresIntakeStore(appPool);
    const context: GraphContext = {
      organizationId: org, repositoryId: repo, analysisRunId: run, repositoryLocator: actor.repository,
      commitSha: actor.commitSha, contractDigest, contractVersionId: version, reportDigest: digest('native normalized report'),
      analyzerName: 'fixture-analyzer', analyzerVersion: '1', adapterName: 'fixture-adapter', adapterVersion: '1',
      schemaVersion: 1, mode: 'customer_authorized', graphBuilderVersion: '1', impactRuleSetVersion: '1',
      createdAt: '2026-12-10T00:00:00Z', scope: { includeRoots: ['src'], excludeRoots: [], languages: ['typescript'],
        fileCount: 1, limitations: [], limits: { maxFiles: 1, maxFileBytes: 1024, maxTotalBytes: 1024 } },
    };
    const scopeId = scopeIdentity(context);
    assert.equal(matchesTrustedGraphScope({ context, nodes: [], edges: [], provenance: [], scopeId, digest: digest('scope-test'),
      finalizationState: 'finalized' }, {
      analyzerName: 'fixture-analyzer', analyzerVersion: '1', adapterName: 'fixture-adapter', adapterVersion: '1',
      includeRoots: ['src'], excludeRoots: [], allowedLanguages: ['typescript'], requiredLimitations: [],
      maxFiles: 1, maxFileBytes: 1024, maxTotalBytes: 1024,
    }), true);
    const evidence: ProvenanceInput = { artifactDigest: context.reportDigest, artifactKind: 'analysis_report',
      producerName: context.analyzerName, producerVersion: '1', ruleId: 'test.context', ruleVersion: '1',
      evidenceClass: 'user_assertion', confidence: 'uncertain', reasonCode: 'test_context', limitations: [] };
    const provenanceId = provenanceIdentity(scopeId, evidence);
    const location = { path: 'src/sdk.d.ts', startLine: 1, startColumn: 1, endLine: 1, endColumn: 4,
      symbol: 'create', contentDigest: digest('native declaration') } as const;
    const nodes: NodeIdentity[] = [
      { type: 'repository', attributes: { locator: actor.repository } },
      { type: 'commit', attributes: { sha: actor.commitSha } },
      { type: 'analysis_run', attributes: { runId: run } },
      { type: 'contract_version', attributes: { version: 'test-version' } },
      { type: 'contract_change', attributes: { changeId: changeDigest, ruleId: 'operation.removed', pointer, contractDigest } },
      { type: 'contract_operation', attributes: { method: 'POST', path: '/checkout', pointer } },
      { type: 'sdk_operation', attributes: { symbol: 'create' } },
      { type: 'call_site', attributes: { location, symbol: 'create' } },
      { type: 'verification_check', attributes: { checkId: 'build-1001', name: 'Build', workflowRef: actor.workflowRef,
        attempt: actor.runAttempt, commitSha: actor.commitSha, conclusion: 'success' } },
      { type: 'verification_check', attributes: { checkId: 'tests-1002', name: 'Unit tests', workflowRef: actor.workflowRef,
        attempt: actor.runAttempt, commitSha: actor.commitSha, conclusion: 'success' } },
    ];
    const mapped = nodes.map(node => ({ ...node, id: nodeIdentity(scopeId, node), scopeId, provenanceIds: [provenanceId] }));
    const checkEvidence: ProvenanceInput[] = ['Build', 'Unit tests'].map(name => ({
      artifactDigest: digest(`native GitHub check ${name}`), artifactKind: 'ci_verification',
      producerName: 'github-actions', producerVersion: actor.workflowSha, ruleId: 'github.check_run', ruleVersion: '1',
      evidenceClass: 'ci_verification', confidence: 'confirmed', reasonCode: 'authenticated_check_run', limitations: [],
    }));
    const sources: Array<[EdgeType, number, number, ProvenanceInput]> = [
      ['CHANGED_IN', 5, 4, { ...evidence, artifactDigest: contractDigest, artifactKind: 'canonical_contract',
        evidenceClass: 'contract_parser', contractPointer: pointer, confidence: 'confirmed' }],
      ['MAPS_TO', 5, 6, { ...evidence, producerName: context.adapterName, evidenceClass: 'adapter_rule',
        contractPointer: pointer, confidence: 'confirmed' }],
      ['USES', 7, 6, { ...evidence, artifactDigest: location.contentDigest, artifactKind: 'sdk_declaration',
        evidenceClass: 'compiler_symbol', location, confidence: 'confirmed' }],
      ['VERIFIED_BY', 1, 8, checkEvidence[0]],
      ['VERIFIED_BY', 1, 9, checkEvidence[1]],
    ];
    const provenance = [evidence, ...sources.map(row => row[3])].map(item => ({ ...item,
      id: provenanceIdentity(scopeId, item), scopeId, schemaVersion: 1 as const, generatedAt: context.createdAt }));
    mapped[8].provenanceIds = [provenanceIdentity(scopeId, checkEvidence[0])];
    mapped[9].provenanceIds = [provenanceIdentity(scopeId, checkEvidence[1])];
    const edges = sources.map(([type, from, to, record]) => {
      const edge = { type, source: mapped[from].id, target: mapped[to].id, scopeId, provenanceId: provenanceIdentity(scopeId, record),
        ruleId: record.ruleId, ruleVersion: record.ruleVersion, evidenceClass: record.evidenceClass, confidence: record.confidence };
      return { ...edge, id: edgeIdentity(edge) };
    });
    const callEvidence = sources[2][3];
    for (let n = 0; n < 110; n++) {
      const node: NodeIdentity = { type: 'call_site', attributes: { location, symbol: `fixtureCall${n}` } };
      const id = nodeIdentity(scopeId, node);
      mapped.push({ ...node, id, scopeId, provenanceIds: [provenanceId] });
      const edge = { type: 'USES' as const, source: id, target: mapped[6].id, scopeId,
        provenanceId: provenanceIdentity(scopeId, callEvidence), ruleId: callEvidence.ruleId,
        ruleVersion: callEvidence.ruleVersion, evidenceClass: callEvidence.evidenceClass, confidence: callEvidence.confidence };
      edges.push({ ...edge, id: edgeIdentity(edge) });
    }
    const content = { context, scopeId, finalizationState: 'finalized' as const, edges, nodes: mapped, provenance };
    const submission: Submission = {
      reportId: 'native-report', repositoryId: actor.repositoryId, ref: actor.ref, workflowRef: actor.workflowRef,
      runId: actor.runId, runAttempt: 1,
      snapshot: { ...content, digest: snapshotIdentity(content) },
    };
    const boundedVerification = evaluateImpact(submission.snapshot, context, changeDigest, { maxEdges: 1 }, {
      requiredChecks: ['Build', 'Unit tests'], workflowRef: actor.workflowRef,
    });
    assert.equal(boundedVerification.testCoverageState, 'incomplete',
      'a truncated impact traversal must not claim positive verification');
    await t.test('PAR-EG-57-001 PAR-EG-58-002 PAR-EG-59-003 PAR-EG-61-005 confidence stays tied to evidence class', () => {
      assertFinalizedGraph(submission.snapshot, context);
      assert.equal(edges.find(edge => edge.type === 'USES')?.confidence, 'confirmed');
      assert.equal(edges.find(edge => edge.type === 'MAPS_TO')?.confidence, 'confirmed');
      assert.equal(provenance.find(record => record.id === provenanceId)?.evidenceClass, 'user_assertion');
      assert.equal(provenance.find(record => record.id === provenanceId)?.confidence, 'uncertain');
      const lexical = { ...evidence, evidenceClass: 'heuristic', confidence: 'confirmed' } satisfies ProvenanceInput;
      const added = { ...lexical, id: provenanceIdentity(scopeId, lexical), scopeId, schemaVersion: 1 as const,
        generatedAt: context.createdAt };
      const tampered = { ...content, provenance: [...content.provenance, added] };
      assert.throws(() => assertFinalizedGraph({ ...tampered, digest: snapshotIdentity(tampered) }, context),
        /GRAPH_INVALID_CONFIDENCE/u);
    });
    await assert.rejects(store.persist(org, { ...actor, workflowSha: actor.workflowSha.slice(0, -1) + 'c' },
      submission, 'native-replay', randomUUID()), /ACCESS_DENIED/u);
    await assert.rejects(store.persist(org, { ...actor, commitSha: actor.commitSha.slice(0, -1) + 'c' },
      submission, 'native-replay', randomUUID()), /REPORT_PROVENANCE_MISMATCH/u);
    const { publicKey, privateKey } = await generateKeyPair('RS256');
    const issuedAt = Math.floor(Date.now() / 1000);
    const ciToken = await new SignJWT({ repository_id: actor.repositoryId, repository_owner_id: actor.ownerId,
      repository: actor.repository, workflow_ref: actor.workflowRef, workflow_sha: actor.workflowSha, ref: actor.ref,
      sha: actor.commitSha, run_id: actor.runId, run_attempt: String(actor.runAttempt) })
      .setProtectedHeader({ alg: 'RS256', kid: 'native-fixture' }).setIssuer('https://token.actions.githubusercontent.com')
      .setSubject(actor.subject).setAudience(actor.audience).setIssuedAt(issuedAt).setNotBefore(issuedAt)
      .setExpirationTime(issuedAt + 60).sign(privateKey);
    const intakeApi = createApi({ ready: async () => true, verifyCi: createCiVerifier(actor.audience, async () => publicKey), intake: store });
    t.after(() => intakeApi.close());
    const postReport = () => intakeApi.inject({ method: 'POST', url: `/v1/organizations/${org}/analysis-reports`,
      headers: { authorization: `Bearer ${ciToken}`, 'idempotency-key': 'native-replay' }, payload: submission });
    const receipts = (await Promise.all([postReport(), postReport()])).map(response => {
      assert.equal(response.statusCode, 202, response.body);
      return response.json();
    });
    assert.deepEqual(receipts.map(receipt => receipt.status).sort(), ['accepted', 'duplicate']);
    await assert.rejects(store.persist(org, actor, { ...submission, reportId: 'different-report' }, 'native-replay', randomUUID()),
      /IDEMPOTENCY_CONFLICT/u);
    const outbox = await client.query('SELECT count(*)::int AS count FROM outbox_events WHERE organization_id=$1', [org]);
    assert.equal(outbox.rows[0].count, 1);
    const pending = await client.query<{ id: string; request_digest: string; commit_sha: string }>(
      'SELECT id,request_digest,commit_sha FROM ci_report_intake WHERE organization_id=$1', [org]);
    const intake = pending.rows[0];
    assert.equal(intake.commit_sha, actor.commitSha);
    boss = new PgBoss({ connectionString: database, supervise: false });
    await boss.start();
    await boss.createQueue(graphQueue);
    // The database test uses an owner connection to bootstrap the queue. Only
    // publication writes and graph reads use the separately restricted role.
    const bossQueue = boss;
    await assert.rejects(dispatchOutbox(appPool, { send: async () => { throw new Error('queue failed'); } }), /queue failed/u);
    assert.equal((await client.query('SELECT published_at FROM outbox_events WHERE organization_id=$1', [org])).rows[0].published_at, null);
    assert.equal(await dispatchOutbox(admin, bossQueue), 1);
    assert.equal(await dispatchOutbox(admin, bossQueue), 0);
    const queued = await bossQueue.fetch<{ organizationId: string; aggregateId: string }>(graphQueue);
    assert.deepEqual(queued[0]?.data, { organizationId: org, aggregateId: intake.id });
    const work = queued[0]!.data;
    assert.equal(await promoteReviewedGraph(appPool, work), 'awaiting_review');
    await t.test('PAR-EG-X-003 rejects a report using a contract digest outside the registered version', async () => {
      const mismatched: Submission = { ...submission, reportId: 'wrong-contract',
        snapshot: { ...submission.snapshot, context: { ...context, contractDigest: digest('other contract') } } };
      await assert.rejects(store.persist(org, { ...actor, runAttempt: 2 }, mismatched, 'bad-contract', randomUUID()),
        /REPORT_PROVENANCE_MISMATCH/u);
    });
    await bossQueue.complete(graphQueue, queued[0]!.id);

    const reads = postgresGraphReads(appPool);
    const workspaceReads = postgresWorkspaceReads(appPool);
    const query = { kind: 'summary' as const, organizationId: org, repositoryId: repo, runId: run, query: {},
      cookie: `__Host-parallax-session=${token}` };
    await t.test('PAR-EG-111-001 PAR-EG-112-002 read authorization needs both membership and a repository grant', async () => {
      const memberOrganizations = await workspaceReads.organizations(query.cookie) as { items: Array<{ id: string }> };
      assert.deepEqual(memberOrganizations.items.map(item => item.id), [org]);
      const repositoriesWithoutGrant = await workspaceReads.repositories(org, query.cookie) as { items: unknown[] };
      assert.deepEqual(repositoriesWithoutGrant.items, []);
      await assert.rejects(reads(query), /ACCESS_DENIED/u);
      const outside = randomUUID();
      await client.query('INSERT INTO organizations(id,name,slug) VALUES($1,$2,$2)', [outside, outside]);
      try {
        await assert.rejects(reads({ ...query, organizationId: outside }), /ACCESS_DENIED/u);
      } finally {
        await client.query('DELETE FROM organizations WHERE id=$1', [outside]);
      }
    });
    await client.query('INSERT INTO repository_read_grants (organization_id,repository_id,user_id) VALUES ($1,$2,$3)', [org, repo, user]);
    const noMappedChanges = await workspaceReads.changes(org, repo, query.cookie) as { items: unknown[] };
    assert.deepEqual(noMappedChanges.items, []);
    await client.query(`INSERT INTO repository_integration_mappings
      (organization_id,repository_id,integration_id,adapter_id,adapter_version,mapping_state,created_by)
      VALUES($1,$2,$3,'fixture-adapter','1','confirmed_by_user',$4)`, [org, repo, integration, user]);
    const mappedChanges = await workspaceReads.changes(org, repo, query.cookie) as {
      items: Array<{ id: string; mappingState: string; sourceImpactState: string | null }>;
    };
    assert.ok(mappedChanges.items.some(item => item.id === changeId && item.mappingState === 'confirmed_by_user'));
    assert.ok(mappedChanges.items.every(item => item.sourceImpactState === null));
    await assert.rejects(workspaceReads.changes(org, randomUUID(), query.cookie), /ACCESS_DENIED/u);
    const visibleOrganizations = await workspaceReads.organizations(query.cookie) as { items: Array<{ id: string; name: string; role: string }> };
    assert.deepEqual(visibleOrganizations.items.map(item => ({ id: item.id, name: item.name, role: item.role })),
      [{ id: org, name: 'Test organization', role: 'member' }]);
    const visibleRepositories = await workspaceReads.repositories(org, query.cookie) as { items: Array<{ id: string; fullName: string }> };
    assert.deepEqual(visibleRepositories.items.map(item => ({ id: item.id, fullName: item.fullName })),
      [{ id: repo, fullName: 'fixture/sample' }]);
    await assert.rejects(workspaceReads.organizations(undefined), /AUTH_REQUIRED/u);
    await assert.rejects(workspaceReads.repositories(randomUUID(), query.cookie), /ACCESS_DENIED/u);
    await assert.rejects(reads(query), /ACCESS_DENIED/u);
    await client.query('BEGIN');
    await client.query("SELECT set_config('app.current_organization_id',$1,true),set_config('app.current_user_id',$2,true)", [org, user]);
    const review = [intake.id, intake.request_digest, submission.snapshot.digest];
    assert.equal((await client.query('SELECT record_graph_review($1,$2,$3) AS written', review)).rows[0].written, false);
    await client.query("UPDATE memberships SET role='admin' WHERE organization_id=$1 AND user_id=$2", [org, user]);
    assert.equal((await client.query('SELECT record_graph_review($1,$2,$3) AS written', review)).rows[0].written, true);
    assert.equal((await client.query('SELECT record_graph_review($1,$2,$3) AS written', review)).rows[0].written, false);
    await client.query('COMMIT');
    assert.equal(await dispatchOutbox(admin, bossQueue), 1);
    assert.deepEqual(await Promise.all([promoteReviewedGraph(appPool, work), promoteReviewedGraph(appPool, work)]),
      ['published', 'published']);
    const summary = await reads(query) as { digest: string };
    assert.equal(summary.digest, submission.snapshot.digest);
    const impact = await reads({ kind: 'impact', organizationId: org, repositoryId: repo, changeId, query: {},
      cookie: query.cookie }) as { state: string; assessment?: {
        testCoverageState: string;
        verification?: { requiredChecks: string[]; checks: Array<{ evidenceIds: string[] }> };
      } };
    assert.equal(impact.state, 'ready');
    assert.equal(impact.assessment?.testCoverageState, 'passed');
    assert.deepEqual(impact.assessment?.verification?.requiredChecks, ['Build', 'Unit tests']);
    assert.equal(impact.assessment?.verification?.checks.length, 2);
    const evidenceRead = await reads({ kind: 'evidence', organizationId: org, repositoryId: repo, changeId, query: {},
      cookie: query.cookie }) as { items: Array<{ evidenceClass: string }> };
    assert.equal(evidenceRead.items.filter(item => item.evidenceClass === 'ci_verification').length, 2);
    const sourceReportDigest = digest('native SHA-256 analysis report').slice(7);
    await client.query(`
      INSERT INTO analysis_reports
        (organization_id,analysis_run_id,report_schema_version,report_sha256,status,source_workflow_path,source_commit_sha)
      VALUES ($1,$2,1,$3,'accepted','.github/workflows/parallax.yml',$4)`,
    [org, run, sourceReportDigest, actor.commitSha]);
    const sha256Report = await client.query<{ source_commit_sha: string }>(
      'SELECT source_commit_sha FROM analysis_reports WHERE organization_id=$1 AND analysis_run_id=$2 AND report_sha256=$3',
      [org, run, sourceReportDigest]);
    assert.equal(sha256Report.rows[0]?.source_commit_sha, actor.commitSha);
    await client.query('BEGIN');
    await assert.rejects(client.query(`
      INSERT INTO analysis_reports
        (organization_id,analysis_run_id,report_schema_version,report_sha256,status,source_commit_sha)
      VALUES ($1,$2,1,$3,'accepted',$4)`,
    [org, run, digest('invalid SHA-256 report').slice(7), 'z'.repeat(64)]));
    await client.query('ROLLBACK');
    assert.equal((await client.query('SELECT count(*)::int AS count FROM graph_snapshots WHERE organization_id=$1', [org])).rows[0].count, 1);
    await t.test('PAR-EG-107-006 PAR-EG-108-007 graph rows roll back together and concurrent promotion publishes once', async () => {
      const runtime = await appPool!.connect();
      const revertedDigest = digest('reverted graph');
      let revertedId: string;
      try {
        await runtime.query('BEGIN');
        await runtime.query("SELECT set_config('app.current_organization_id',$1,true)", [org]);
        const inserted = await runtime.query<{ id: string }>(`
          INSERT INTO graph_snapshots (organization_id,repository_id,analysis_run_id,contract_version_id,commit_sha,
            contract_digest,graph_digest,scope_id,schema_version,builder_version,node_count,edge_count,provenance_count)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,1,'1',1,0,0) RETURNING id`,
        [org, repo, run, version, actor.commitSha, contractDigest.slice(7), revertedDigest, scopeId]);
        revertedId = inserted.rows[0].id;
        await runtime.query(`INSERT INTO graph_nodes(organization_id,snapshot_id,node_id,node_type,attributes)
          VALUES($1,$2,$3,'repository',$4)`, [org, revertedId, digest('reverted node'), { locator: actor.repository }]);
        await runtime.query('ROLLBACK');
      } finally {
        await runtime.query('ROLLBACK').catch(() => undefined);
        runtime.release();
      }
      const total = await client.query(`SELECT count(*)::int AS count FROM graph_snapshots WHERE organization_id=$1`, [org]);
      const residue = await client.query('SELECT 1 FROM graph_nodes WHERE snapshot_id=$1', [revertedId]);
      assert.equal(total.rows[0].count, 1);
      assert.equal(residue.rowCount, 0);
    });
    await t.test('PAR-EG-102-001 PAR-EG-103-002 PAR-EG-104-003 PAR-EG-X-018 promoted data stays under composite keys and native RLS', async () => {
      const isolated = await appPool!.connect();
      try {
        const unbound = await isolated.query('SELECT count(*)::int AS count FROM graph_snapshots');
        assert.equal(unbound.rows[0].count, 0);
        await isolated.query('BEGIN');
        await isolated.query("SELECT set_config('app.current_organization_id',$1,true)", [org]);
        const owned = await isolated.query<{ id: string }>('SELECT id FROM graph_snapshots');
        assert.equal(owned.rowCount, 1);
        await assert.rejects(isolated.query(`
          INSERT INTO graph_nodes(organization_id,snapshot_id,node_id,node_type,attributes)
          VALUES($1,$2,$3,'repository','{}')`, [randomUUID(), owned.rows[0].id, digest('bad row')]), { code: '42501' });
        await isolated.query('ROLLBACK');
        await isolated.query('BEGIN');
        await isolated.query("SELECT set_config('app.current_organization_id',$1,true)", [org]);
        await assert.rejects(isolated.query(`
          INSERT INTO graph_nodes(organization_id,snapshot_id,node_id,node_type,attributes)
          VALUES($1,$2,$3,'repository','{}')`, [org, randomUUID(), digest('bad snapshot')]), { code: '23503' });
        await isolated.query('ROLLBACK');
      } finally { isolated.release(); }
    });
    await t.test('PAR-EG-113-003 PAR-EG-114-004 PAR-EG-115-005 PAR-EG-116-006 PAR-EG-117-007 PAR-EG-119-009 PAR-EG-X-013 scope and DTO checks run on HTTP reads', async subtest => {
      const app = createApi({ ready: async () => true, readGraph: reads, workspaceReads, verifyCi: async () => actor, intake: store });
      try {
        const anonymousOrganizations = await app.inject({ url: '/v1/organizations' });
        assert.equal(anonymousOrganizations.statusCode, 401);
        const organizationsResponse = await app.inject({ url: '/v1/organizations', headers: { cookie: query.cookie } });
        assert.equal(organizationsResponse.statusCode, 200, organizationsResponse.body);
        assert.equal(organizationsResponse.headers['cache-control'], 'private, no-store');
        assert.deepEqual(organizationsResponse.json().items.map((item: { id: string }) => item.id), [org]);
        const repositoriesResponse = await app.inject({
          url: `/v1/organizations/${org}/repositories`, headers: { cookie: query.cookie },
        });
        assert.equal(repositoriesResponse.statusCode, 200, repositoriesResponse.body);
        assert.deepEqual(repositoriesResponse.json().items.map((item: { id: string }) => item.id), [repo]);
        const anonymousChanges = await app.inject({
          url: `/v1/organizations/${org}/repositories/${repo}/changes`,
        });
        assert.equal(anonymousChanges.statusCode, 401);
        const changesResponse = await app.inject({
          url: `/v1/organizations/${org}/repositories/${repo}/changes`,
          headers: { cookie: query.cookie },
        });
        assert.equal(changesResponse.statusCode, 200, changesResponse.body);
        assert.equal(changesResponse.headers['cache-control'], 'private, no-store');
        const changeItems = changesResponse.json().items as Array<{
          id: string; mappingState: string; sourceImpactState: string; testCoverageState: string;
          verificationState: string; commitSha: string; assessmentDigest: string;
        }>;
        const visibleChange = changeItems.find(item => item.id === changeId);
        assert.ok(visibleChange);
        assert.equal(visibleChange.mappingState, 'confirmed_by_user');
        assert.equal(visibleChange.sourceImpactState, 'confirmed');
        assert.equal(visibleChange.testCoverageState, 'passed');
        assert.equal(visibleChange.verificationState, 'passed');
        assert.equal(visibleChange.commitSha, actor.commitSha);
        assert.match(visibleChange.assessmentDigest, /^sha256:/u);
        const deniedChanges = await app.inject({
          url: `/v1/organizations/${org}/repositories/${randomUUID()}/changes`,
          headers: { cookie: query.cookie },
        });
        assert.equal(deniedChanges.statusCode, 404);
        const deniedWorkspace = await app.inject({ url: `/v1/organizations/${randomUUID()}/repositories`,
          headers: { cookie: query.cookie } });
        assert.equal(deniedWorkspace.statusCode, 404);

        const prefix = `/v1/organizations/${org}/repositories/${repo}/analysis-runs/${run}/graph`;
        const get = (url: string, cookie = query.cookie) => app.inject({ url, headers: { cookie } });
        const response = await get(`${prefix}/edges?limit=1`);
        assert.equal(response.statusCode, 200);
        assert.equal(response.headers['cache-control'], 'private, no-store');
        const first = response.json();
        assert.equal(first.items.length, 1);
        assert.match(first.nextCursor, /^sha256:/u);
        assert.deepEqual(Object.keys(first.items[0]).sort(),
          ['confidence','evidenceClass','id','provenanceId','ruleId','ruleVersion','scopeId','source','target','type']);
        assert.equal((await get(`${prefix}/edges?limit=1&cursor=${encodeURIComponent(first.nextCursor)}`)).json().items.length, 1);
        await subtest.test('PAR-EG-144-007 pagination bounds a collection larger than the maximum page', async () => {
          const full = (await get(`${prefix}/edges?limit=100`)).json();
          const rest = (await get(`${prefix}/edges?limit=100&cursor=${encodeURIComponent(full.nextCursor)}`)).json();
          assert.equal(full.items.length, 100);
          assert.equal(full.items.length + rest.items.length, edges.length);
          assert.equal(rest.nextCursor, null);
          assert.equal(new Set([...full.items, ...rest.items].map(edge => edge.id)).size, edges.length);
        });
        for (const queryString of ['limit=101', 'cursor=invalid', 'state=finalized']) {
          assert.equal((await get(`${prefix}/edges?${queryString}`)).statusCode, 422);
        }
        const opaque = mapped[0].id;
        assert.equal((await get(`${prefix}/nodes/${opaque}`)).statusCode, 200);
        assert.equal((await get(`${prefix.replace(run, randomUUID())}/nodes/${opaque}`)).statusCode, 404);
        const hiddenResponse = await get(`${prefix.replace(org, randomUUID())}/nodes/${opaque}`);
        assert.equal(hiddenResponse.statusCode, 404);
        assert.equal(hiddenResponse.json().error.code, 'ACCESS_DENIED');
      } finally { await app.close(); }
    });
    await assert.rejects(reads({ ...query, organizationId: randomUUID() }), /ACCESS_DENIED/u);
    await assert.rejects(reads({ ...query, repositoryId: randomUUID() }), /ACCESS_DENIED/u);
    await assert.rejects(reads({ ...query, cookie: `${query.cookie}; ${query.cookie}` }), /AUTH_REQUIRED/u);
    await t.test('PAR-EG-X-001 PAR-EG-93-010 PAR-EG-X-020 identical evidence IDs and stream cursors stay isolated by tenant', async () => {
      const other = randomUUID();
      const otherRepo = randomUUID();
      const otherRun = randomUUID();
      const otherSource = randomUUID();
      const otherVersion = randomUUID();
      const otherChange = randomUUID();
      const otherInstallation = randomUUID();
      const otherIntegration = randomUUID();
      const otherScope = digest('isolated native scope');
      const app = createApi({ ready: async () => true, readGraph: reads, verifyCi: async () => actor, intake: store,
        evidenceRevision: postgresEvidenceRevision(appPool!) });
      const stream = (organizationId: string, repositoryId: string, cursor?: string) => app.inject({
        url: `/v1/organizations/${organizationId}/events/stream?repositoryId=${repositoryId}`,
        headers: { cookie: query.cookie, ...(cursor ? { 'last-event-id': cursor } : {}) },
      });
      const revision = (body: string) => /^id: ([a-f0-9]{64})$/mu.exec(body)?.[1];
      try {
        await client.query('INSERT INTO organizations(id,name,slug) VALUES($1,$2,$2)', [other, other]);
        await client.query("INSERT INTO memberships(organization_id,user_id,role) VALUES($1,$2,'member')", [other, user]);
        await client.query(`INSERT INTO github_installations(id,organization_id,github_installation_id,account_login,account_type,status)
          VALUES($1,$2,987652,'fixture','Organization','active')`, [otherInstallation, other]);
        await client.query(`INSERT INTO repositories(id,organization_id,installation_id,github_repository_id,owner_login,name,full_name)
          VALUES($1,$2,$3,987653,'fixture','other','fixture/other')`, [otherRepo, other, otherInstallation]);
        await client.query(`INSERT INTO repository_read_grants(organization_id,repository_id,user_id) VALUES($1,$2,$3)`, [other, otherRepo, user]);
        await client.query(`INSERT INTO integrations(id,organization_id,provider_key,display_name,status)
          VALUES($1,$2,'fixture','Other integration','active')`, [otherIntegration, other]);
        await client.query(`INSERT INTO contract_sources(id,organization_id,integration_id,source_type,display_name,status)
          VALUES($1,$2,$3,'upload','Other source','current')`, [otherSource, other, otherIntegration]);
        await client.query(`INSERT INTO contract_versions(id,organization_id,contract_source_id,dialect,raw_sha256,canonical_sha256,
          canonicalizer_version,parser_version,validation_status) VALUES($1,$2,$3,'3.1.0',$4,$4,'1','1','valid')`,
        [otherVersion, other, otherSource, contractDigest.slice(7)]);
        await client.query(`INSERT INTO analysis_runs(id,organization_id,repository_id,base_contract_version_id,candidate_contract_version_id,
          commit_sha,analyzer_version,status) VALUES($1,$2,$3,$4,$4,$5,'1','succeeded')`, [otherRun, other, otherRepo, otherVersion, actor.commitSha]);
        await client.query(`INSERT INTO contract_changes(id,organization_id,contract_source_id,base_version_id,candidate_version_id,
          stable_change_key,rule_id,rule_version,change_kind,structural_severity,json_pointer)
          VALUES($1,$2,$3,$4,$4,$5,'operation.removed','1','operation_removed','high',$6)`,
        [otherChange, other, otherSource, otherVersion, changeDigest, pointer]);
        const first = await stream(org, repo);
        const empty = await stream(other, otherRepo, revision(first.body));
        assert.equal(first.statusCode, 200);
        assert.equal(empty.statusCode, 200);
        assert.match(first.headers['content-type'] as string, /^text\/event-stream/u);
        assert.equal(first.headers['cache-control'], 'private, no-store');
        assert.ok(revision(first.body));
        assert.ok(revision(empty.body));
        assert.notEqual(revision(first.body), revision(empty.body));
        assert.equal((await stream(org, otherRepo, revision(empty.body))).statusCode, 404);
        const sourceGraph = await reads(query) as { snapshotId: string };
        // Copy IDs deliberately to make unsafe joins observable even when identifiers collide.
        await client.query(`INSERT INTO graph_snapshots(organization_id,id,repository_id,analysis_run_id,contract_version_id,
          commit_sha,contract_digest,graph_digest,scope_id,schema_version,builder_version,node_count,edge_count,provenance_count)
          SELECT $3,id,$4,$5,$6,commit_sha,contract_digest,graph_digest,$7,schema_version,builder_version,node_count,edge_count,provenance_count
          FROM graph_snapshots WHERE organization_id=$1 AND id=$2`,
        [org, sourceGraph.snapshotId, other, otherRepo, otherRun, otherVersion, otherScope]);
        for (const [relation, columns] of [
          ['graph_nodes', 'node_id,node_type,attributes'],
          ['evidence_provenance', 'provenance_id,evidence_class,metadata'],
          ['graph_node_provenance', 'node_id,provenance_id'],
          ['graph_edges', 'edge_id,source_node_id,target_node_id,edge_type,confidence,provenance_id'],
        ]) {
          await client.query(`INSERT INTO ${relation}(organization_id,snapshot_id,${columns})
            SELECT $3,snapshot_id,${columns} FROM ${relation} WHERE organization_id=$1 AND snapshot_id=$2`,
          [org, sourceGraph.snapshotId, other]);
        }
        await client.query(`INSERT INTO impact_assessments(organization_id,snapshot_id,assessment_id,change_id,assessment_digest,
          rule_set_version,structural_severity,source_impact_state,runtime_state,test_coverage_state,result)
          SELECT $3,snapshot_id,assessment_id,$4,assessment_digest,rule_set_version,structural_severity,source_impact_state,
            runtime_state,test_coverage_state,result || jsonb_build_object('organizationId',$3::uuid,'repositoryId',$5::uuid,
              'analysisRunId',$6::uuid,'scopeId',$7::text)
          FROM impact_assessments WHERE organization_id=$1 AND snapshot_id=$2`,
        [org, sourceGraph.snapshotId, other, otherChange, otherRepo, otherRun, otherScope]);
        await client.query(`INSERT INTO impact_evidence_links(organization_id,snapshot_id,assessment_id,provenance_id,relation_role)
          SELECT $3,snapshot_id,assessment_id,provenance_id,relation_role FROM impact_evidence_links
          WHERE organization_id=$1 AND snapshot_id=$2`, [org, sourceGraph.snapshotId, other]);
        await client.query("UPDATE graph_snapshots SET state='finalized' WHERE organization_id=$1 AND id=$2", [other, sourceGraph.snapshotId]);
        const nodeId = mapped[0].id;
        const graphUrl = (o: string, r: string, a: string) => `/v1/organizations/${o}/repositories/${r}/analysis-runs/${a}/graph`;
        const changeUrl = (o: string, r: string, c: string) => `/v1/organizations/${o}/repositories/${r}/changes/${c}`;
        const get = async (url: string, status = 200) => {
          const response = await app.inject({ url, headers: { cookie: query.cookie } });
          assert.equal(response.statusCode, status, response.body);
          return response.json();
        };
        for (const [tenant, repository, analysis, change, scope] of [
          [org, repo, run, changeId, scopeId], [other, otherRepo, otherRun, otherChange, otherScope],
        ]) {
          const graph = graphUrl(tenant, repository, analysis);
          assert.equal((await get(`${graph}/nodes/${nodeId}`)).scopeId, scope);
          assert.equal((await get(`${graph}/edges?limit=1`)).items[0].scopeId, scope);
          assert.equal((await get(`${changeUrl(tenant, repository, change)}/evidence`)).items[0].scopeId, scope);
          const result = (await get(`${changeUrl(tenant, repository, change)}/impact`)).assessment;
          assert.equal(result.scopeId, scope);
          assert.equal(result.organizationId, tenant);
        }
        assert.equal((await get(`${graphUrl(org, repo, otherRun)}/nodes/${nodeId}`, 404)).error.code, 'ACCESS_DENIED');
        assert.equal((await get(`${changeUrl(other, otherRepo, changeId)}/impact`, 404)).error.code, 'ACCESS_DENIED');
        const refreshed = await stream(other, otherRepo, revision(empty.body));
        assert.ok(revision(refreshed.body));
        assert.notEqual(revision(refreshed.body), revision(empty.body));
        assert.match(refreshed.body, /event: evidence-invalidated\ndata: \{\}/u);
        for (const privateId of [org, repo, other, otherRepo, otherRun, sourceGraph.snapshotId]) {
          assert.ok(!refreshed.body.includes(privateId));
        }
        assert.match((await stream(org, repo, revision(first.body))).body, /: unchanged/u);
        assert.equal(revision((await stream(org, repo, revision(refreshed.body))).body), revision(first.body));
      } finally {
        await app.close();
        await client.query('DELETE FROM organizations WHERE id=$1', [other]);
      }
    });
    await client.query(`INSERT INTO policy_sets(organization_id,name,config) VALUES($1,'fixture',
      '{"aiEnabled":true,"explanationProvider":"fixture"}')`, [org]);
    const jobs = postgresExplanationJobs(appPool, 'https://console.example.invalid', true);
    const changeScope = { organizationId: org, repositoryId: repo, changeId, cookie: query.cookie };
    const disabledJobs = postgresExplanationJobs(appPool, 'https://console.example.invalid', false);
    await assert.rejects(disabledJobs.request(changeScope, 'https://console.example.invalid', randomUUID()), /AI_DISABLED/u);
    assert.equal((await client.query('SELECT 1 FROM ai_explanation_jobs WHERE organization_id=$1', [org])).rowCount, 0);
    await assert.rejects(jobs.request(changeScope, 'https://other.example.invalid', randomUUID()), /ACCESS_DENIED/u);
    const task = await jobs.request(changeScope, 'https://console.example.invalid', randomUUID());
    assert.deepEqual(await jobs.request(changeScope, 'https://console.example.invalid', randomUUID()), task);
    await bossQueue.createQueue(explanationQueue);
    assert.equal(await dispatchOutbox(admin, bossQueue), 1);
    const explanation = (await bossQueue.fetch<{ organizationId: string; aggregateId: string }>(explanationQueue))[0];
    assert.deepEqual(explanation.data, { organizationId: org, aggregateId: task.taskId });
    let calls = 0;
    const provider = { key: 'fixture', provider: { chooseEvidence: async (packet: { evidence: readonly { id: string }[] }) => {
      calls++;
      return { evidenceIds: [packet.evidence[0].id] };
    } } };
    await Promise.all([runExplanationJob(appPool, explanation.data, provider), runExplanationJob(appPool, explanation.data, provider)]);
    assert.equal(calls, 1);
    const explained = await jobs.read(changeScope, task.taskId);
    assert.equal(explained.state, 'completed');
    assert.equal(explained.outcome.generated, true);
    await bossQueue.complete(explanationQueue, explanation.id);
    await t.test('PAR-EG-110-009 retention expires only eligible graphs and audits once', async () => {
      const old = randomUUID();
      const oldActor = { ...actor, runAttempt: 2 };
      const oldReport = { ...submission, reportId: 'expired-report', runAttempt: oldActor.runAttempt };
      assert.equal((await store.persist(org, oldActor, oldReport, 'expired-key', randomUUID())).status, 'accepted');
      const receipt = (await client.query('SELECT id FROM ci_report_intake WHERE organization_id=$1 AND report_id=$2',
        [org, oldReport.reportId])).rows[0].id;
      await client.query(`
        INSERT INTO graph_snapshots (organization_id,id,repository_id,analysis_run_id,contract_version_id,commit_sha,
          contract_digest,graph_digest,scope_id,schema_version,builder_version,node_count,edge_count,provenance_count,created_at)
        SELECT organization_id,$3,repository_id,analysis_run_id,contract_version_id,commit_sha,
          contract_digest,$4,scope_id,schema_version,builder_version,0,0,0,now()-interval '3 days'
        FROM graph_snapshots WHERE organization_id=$1 AND analysis_run_id=$2 AND state='finalized'`,
      [org, run, old, digest('old finalized snapshot')]);
      await client.query("UPDATE graph_snapshots SET state='finalized' WHERE organization_id=$1 AND id=$2", [org, old]);
      await client.query(`INSERT INTO ci_graph_promotions(organization_id,intake_id,state,snapshot_id)
        VALUES($1,$2,'published',$3)`, [org, receipt, old]);
      const expire = async () => {
        const session = await appPool!.connect();
        try {
          await session.query('BEGIN');
          await session.query("SELECT set_config('app.current_organization_id',$1,true)", [org]);
          const result = await session.query('SELECT expire_evidence_graphs(32) AS count');
          await session.query('COMMIT');
          return result.rows[0].count;
        } finally {
          await session.query('ROLLBACK');
          session.release();
        }
      };
      assert.equal(await expire(), 0);
      await client.query(`UPDATE policy_sets SET config=config || '{"graphRetentionDays":1}'::jsonb WHERE organization_id=$1`, [org]);
      assert.equal(await expire(), 1);
      assert.equal(await expire(), 0);
      const survivors = await client.query('SELECT id FROM graph_snapshots WHERE organization_id=$1', [org]);
      assert.equal(survivors.rowCount, 1);
      assert.notEqual(survivors.rows[0].id, old);
      const audit = await client.query(`
        SELECT object_id,details_redacted FROM audit_events WHERE organization_id=$1 AND action='graph.retention_expired'`, [org]);
      assert.deepEqual(audit.rows, [{ object_id: old, details_redacted: { retentionDays: 1 } }]);
      const expiredReceipt = await client.query(`
        SELECT i.report,p.state,p.reason_code,p.snapshot_id FROM ci_report_intake i
        JOIN ci_graph_promotions p ON (i.organization_id,i.id)=(p.organization_id,p.intake_id)
        WHERE i.organization_id=$1 AND i.id=$2`, [org, receipt]);
      assert.deepEqual(expiredReceipt.rows, [{ report: {}, state: 'rejected', reason_code: 'GRAPH_RETENTION_EXPIRED', snapshot_id: null }]);
      assert.equal((await store.persist(org, oldActor, oldReport, 'expired-key', randomUUID())).status, 'duplicate');
      assert.equal(await promoteReviewedGraph(appPool!, { organizationId: org, aggregateId: receipt }), 'rejected');
    });
    await t.test('PAR-EG-109-008 PAR-EG-X-010 deletion cascades and cannot return the previous uncached graph', async () => {
      const api = createApi({ ready: async () => true, readGraph: reads, verifyCi: async () => actor, intake: store });
      t.after(() => api.close());
      const get = () => api.inject({ url: `/v1/organizations/${org}/repositories/${repo}/analysis-runs/${run}/graph`,
        headers: { cookie: query.cookie } });
      const prior = await get();
      assert.equal(prior.statusCode, 200);
      assert.equal(prior.headers['cache-control'], 'private, no-store');
      await client.query('DELETE FROM organizations WHERE id=$1', [org]);
      const deleted = await get();
      assert.equal(deleted.statusCode, 404);
      assert.equal(deleted.headers['cache-control'], 'private, no-store');
      for (const relation of ['graph_snapshots', 'graph_nodes', 'impact_assessments', 'ai_explanation_jobs'] as const) {
        const remains = await client.query(`SELECT 1 FROM ${relation} WHERE organization_id=$1 LIMIT 1`, [org]);
        assert.equal(remains.rowCount, 0, relation);
      }
    });
  } finally {
    if (boss) await boss.stop();
    if (appPool) await appPool.end();
    if (seeded) {
      await client.query('DELETE FROM organizations WHERE id=$1', [org]);
      await client.query('DELETE FROM users WHERE id=$1', [user]);
      await client.query(`DROP OWNED BY ${testRole}`);
      await client.query(`DROP ROLE ${testRole}`);
    } else await client.query('ROLLBACK').catch(() => undefined);
    client.release();
    await admin.end();
  }
});
