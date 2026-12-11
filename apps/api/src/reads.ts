import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import type { Pool, PoolClient } from 'pg';
import { IntakeError } from './intake.ts';

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u;
const digestId = /^sha256:[a-f0-9]{64}$/u;
const sessionPattern = /(?:^|;\s*)__Host-parallax-session=([A-Za-z0-9_-]{43})(?=;|$)/gu;
const require = createRequire(import.meta.url);
const schema = require('@parallax/evidence-contracts/schema');
const impactSchema = require('@parallax/evidence-contracts/impact-schema');
const Ajv = require('ajv/dist/2020');
const addFormats = require('ajv-formats');
const ajv = addFormats(new Ajv());
ajv.addSchema(schema);
const validateNode = ajv.compile({ $ref: `${schema.$id}#/$defs/node` });
const validateEdge = ajv.compile({ $ref: `${schema.$id}#/$defs/edge` });
const validateProvenance = ajv.compile({ $ref: `${schema.$id}#/$defs/provenance` });
const validateImpact = ajv.compile(impactSchema);

function rejectHidden(): never { throw new IntakeError(404, 'ACCESS_DENIED'); }
function shape<T>(value: T, validate: (value: unknown) => boolean): T {
  if (!validate(value)) throw new IntakeError(500, 'READ_MODEL_INVALID');
  return value;
}

function page(query: Record<string, unknown>) {
  if (Object.keys(query).some(name => !['cursor', 'limit'].includes(name))) throw new IntakeError(422, 'VALIDATION_FAILED');
  const { cursor, limit } = query;
  if (cursor !== undefined && (typeof cursor !== 'string' || !digestId.test(cursor))) {
    throw new IntakeError(422, 'VALIDATION_FAILED');
  }
  if (limit !== undefined && (typeof limit !== 'string' || !/^(?:[1-9][0-9]?|100)$/u.test(limit))) {
    throw new IntakeError(422, 'VALIDATION_FAILED');
  }
  return { cursor: cursor ?? '', limit: limit === undefined ? 25 : Number(limit) };
}

export type GraphRead = { organizationId: string; repositoryId: string; cookie: string | undefined } & (
  { kind: 'summary' | 'node' | 'edges'; runId: string; nodeId?: string; query: Record<string, unknown> } |
  { kind: 'impact' | 'evidence'; changeId: string; query: Record<string, unknown> }
);

export async function authorizeGraphRead(client: PoolClient, query: Pick<GraphRead, 'organizationId' | 'repositoryId' | 'cookie'>): Promise<string> {
  if (!uuid.test(query.organizationId) || !uuid.test(query.repositoryId)) rejectHidden();
  const tokens = [...(query.cookie ?? '').matchAll(sessionPattern)];
  if (tokens.length !== 1) throw new IntakeError(401, 'AUTH_REQUIRED');
  const token = createHash('sha256').update(tokens[0][1]).digest('hex');
  const session = await client.query<{ user_id: string | null }>('SELECT lookup_console_session($1::char(64)) AS user_id', [token]);
  const user = session.rows[0]?.user_id;
  if (!user) throw new IntakeError(401, 'AUTH_REQUIRED');
  await client.query("SELECT set_config('app.current_user_id', $1, true)", [user]);
  const member = await client.query(
    'SELECT 1 FROM memberships WHERE user_id = $1 AND organization_id = $2', [user, query.organizationId]);
  if (member.rowCount !== 1) rejectHidden();
  await client.query("SELECT set_config('app.current_organization_id', $1, true)", [query.organizationId]);
  const access = await client.query(`
    SELECT 1 FROM repository_read_grants g JOIN repositories r ON (r.id,r.organization_id) = (g.repository_id,g.organization_id)
    WHERE g.user_id = $1 AND g.organization_id = $2 AND g.repository_id = $3 AND r.status = 'active'`,
  [user, query.organizationId, query.repositoryId]);
  if (access.rowCount !== 1) rejectHidden();
  return user;
}

async function read(client: PoolClient, query: GraphRead) {
  if (query.kind !== 'edges' && query.kind !== 'evidence' && Object.keys(query.query).length) {
    throw new IntakeError(422, 'VALIDATION_FAILED');
  }
  const paging = query.kind === 'edges' || query.kind === 'evidence' ? page(query.query) : null;
  const prefix = [query.organizationId, query.repositoryId];
  if ('runId' in query) {
    if (!uuid.test(query.runId)) return rejectHidden();
    const found = await client.query(`
      SELECT id AS "snapshotId", graph_digest AS digest, scope_id AS "scopeId", node_count AS "nodeCount",
        edge_count AS "edgeCount", provenance_count AS "provenanceCount", created_at AS "createdAt"
      FROM graph_snapshots
      WHERE organization_id = $1 AND repository_id = $2 AND analysis_run_id = $3 AND state = 'finalized'
      ORDER BY created_at DESC, id DESC LIMIT 1`, [...prefix, query.runId]);
    if (!found.rowCount) return rejectHidden();
    const { scopeId, ...summary } = found.rows[0];
    if (query.kind === 'summary') return { ...summary, createdAt: summary.createdAt.toISOString() };
    if (typeof scopeId !== 'string' || !digestId.test(scopeId)) return rejectHidden();
    const forSnapshot = [query.organizationId, summary.snapshotId];
    if (query.kind === 'node') {
      if (!query.nodeId || !digestId.test(query.nodeId)) return rejectHidden();
      const result = await client.query(`
        SELECT n.node_id AS id, n.node_type AS type, n.attributes, array_agg(p.provenance_id ORDER BY p.provenance_id) AS "provenanceIds"
        FROM graph_nodes n JOIN graph_node_provenance p USING (organization_id,snapshot_id,node_id)
        WHERE n.organization_id = $1 AND n.snapshot_id = $2 AND n.node_id = $3
        GROUP BY n.node_id,n.node_type,n.attributes`, [...forSnapshot, query.nodeId]);
      if (!result.rowCount) return rejectHidden();
      return shape({ ...result.rows[0], scopeId }, validateNode);
    }
    const { cursor, limit } = paging!;
    const result = await client.query(`
      SELECT g.edge_id AS id, g.source_node_id AS source, g.target_node_id AS target, g.edge_type AS type,
        g.provenance_id AS "provenanceId", g.confidence, p.evidence_class AS "evidenceClass",
        p.metadata->>'ruleId' AS "ruleId", p.metadata->>'ruleVersion' AS "ruleVersion"
      FROM graph_edges g JOIN evidence_provenance p USING (organization_id,snapshot_id,provenance_id)
      WHERE g.organization_id = $1 AND g.snapshot_id = $2 AND g.edge_id > $3
      ORDER BY g.edge_id LIMIT $4`, [...forSnapshot, cursor, limit + 1]);
    const items = result.rows.slice(0, limit).map(row => shape({ ...row, scopeId }, validateEdge));
    return { items, nextCursor: result.rows.length > limit ? items.at(-1)?.id ?? null : null };
  }
  if (!uuid.test(query.changeId)) return rejectHidden();
  const latest = await client.query(`
    SELECT i.result, i.assessment_id AS "assessmentId", i.snapshot_id AS "snapshotId", s.scope_id AS "scopeId",
      i.assessment_digest AS "assessmentDigest", s.graph_digest AS "graphDigest", s.commit_sha AS "commitSha",
      s.contract_digest AS "contractDigest", s.analysis_run_id AS "analysisRunId", c.stable_change_key AS "changeKey"
    FROM impact_assessments i JOIN graph_snapshots s ON (s.id,s.organization_id) = (i.snapshot_id,i.organization_id)
    JOIN contract_changes c ON (c.id,c.organization_id,c.candidate_version_id) = (i.change_id,i.organization_id,s.contract_version_id)
    WHERE s.organization_id = $1 AND s.repository_id = $2 AND i.change_id = $3 AND s.state = 'finalized'
    ORDER BY i.created_at DESC, i.assessment_id DESC LIMIT 1`, [...prefix, query.changeId]);
  if (!latest.rowCount) {
    const known = await client.query(`
      SELECT 1 FROM contract_changes c
      JOIN contract_sources s ON (c.contract_source_id,c.organization_id) = (s.id,s.organization_id)
      JOIN repository_integration_mappings m ON (s.integration_id,s.organization_id) = (m.integration_id,m.organization_id)
      WHERE c.organization_id = $1 AND m.repository_id = $2 AND c.id = $3 LIMIT 1`, [...prefix, query.changeId]);
    if (!known.rowCount) return rejectHidden();
    return query.kind === 'impact' ? { state: 'pending' } : { items: [], nextCursor: null };
  }
  const assessment = latest.rows[0];
  if (query.kind === 'impact') {
    const result = shape(assessment.result, validateImpact);
    if (result.organizationId !== query.organizationId || result.repositoryId !== query.repositoryId ||
      result.analysisRunId !== assessment.analysisRunId || result.commitSha !== assessment.commitSha ||
      result.contractDigest !== `sha256:${assessment.contractDigest}` || result.graphDigest !== assessment.graphDigest ||
      result.scopeId !== assessment.scopeId || result.assessmentId !== assessment.assessmentId ||
      result.digest !== assessment.assessmentDigest || result.changeIds[0] !== assessment.changeKey) {
      throw new IntakeError(500, 'READ_MODEL_INVALID');
    }
    return { state: 'ready', assessment: result };
  }
  const { cursor, limit } = paging!;
  const result = await client.query(`
    SELECT p.provenance_id AS id, p.evidence_class AS "evidenceClass", p.metadata
    FROM evidence_provenance p
    WHERE p.organization_id = $1 AND p.snapshot_id = $2 AND p.provenance_id > $3 AND EXISTS (
      SELECT 1 FROM impact_evidence_links l WHERE l.organization_id = p.organization_id AND l.snapshot_id = p.snapshot_id
        AND l.provenance_id = p.provenance_id AND l.assessment_id = $4)
    ORDER BY p.provenance_id LIMIT $5`, [query.organizationId, assessment.snapshotId, cursor, assessment.assessmentId, limit + 1]);
  const items = result.rows.slice(0, limit).map(row => shape({ ...row.metadata, id: row.id,
    evidenceClass: row.evidenceClass, scopeId: assessment.scopeId, schemaVersion: 1 }, validateProvenance));
  return { items, nextCursor: result.rows.length > limit ? items.at(-1)?.id ?? null : null };
}

export function postgresGraphReads(pool: Pool) {
  return async (query: GraphRead): Promise<unknown> => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN READ ONLY');
      await authorizeGraphRead(client, query);
      const result = await read(client, query);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  };
}
