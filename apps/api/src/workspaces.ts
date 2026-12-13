import { createHash } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import { IntakeError } from './intake.ts';

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u;
const sessionPattern = /(?:^|;\s*)__Host-parallax-session=([A-Za-z0-9_-]{43})(?=;|$)/gu;

function rejectHidden(): never {
  throw new IntakeError(404, 'ACCESS_DENIED');
}

async function withSession<T>(
  pool: Pool,
  cookie: string | undefined,
  organizationId: string | undefined,
  work: (client: PoolClient, userId: string) => Promise<T>,
): Promise<T> {
  if (organizationId !== undefined && !uuid.test(organizationId)) rejectHidden();
  const tokens = [...(cookie ?? '').matchAll(sessionPattern)];
  if (tokens.length !== 1) throw new IntakeError(401, 'AUTH_REQUIRED');
  const tokenDigest = createHash('sha256').update(tokens[0][1]).digest('hex');
  const client = await pool.connect();
  try {
    await client.query('BEGIN READ ONLY');
    const session = await client.query<{ user_id: string | null }>(
      'SELECT lookup_console_session($1::char(64)) AS user_id', [tokenDigest]);
    const userId = session.rows[0]?.user_id;
    if (!userId) throw new IntakeError(401, 'AUTH_REQUIRED');
    await client.query("SELECT set_config('app.current_user_id',$1,true)", [userId]);
    if (organizationId !== undefined) {
      const member = await client.query(
        'SELECT 1 FROM memberships WHERE organization_id=$1 AND user_id=$2',
        [organizationId, userId]);
      if (member.rowCount !== 1) rejectHidden();
      await client.query("SELECT set_config('app.current_organization_id',$1,true)", [organizationId]);
    }
    const result = await work(client, userId);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

/** Tenant-discovery reads. Membership grants organization visibility; repository grants are separate. */
export function postgresWorkspaceReads(pool: Pool) {
  return {
    async organizations(cookie: string | undefined) {
      return withSession(pool, cookie, undefined, async (client, userId) => {
        const result = await client.query(`
          SELECT o.id,o.name,o.slug,o.status,m.role
          FROM memberships m
          JOIN organizations o ON o.id=m.organization_id
          WHERE m.user_id=$1
          ORDER BY lower(o.name),o.id
          LIMIT 100`, [userId]);
        return { items: result.rows };
      });
    },
    async repositories(organizationId: string, cookie: string | undefined) {
      return withSession(pool, cookie, organizationId, async (client, userId) => {
        const result = await client.query(`
          SELECT r.id,r.full_name AS "fullName",r.default_branch AS "defaultBranch",
            r.is_private AS "isPrivate",i.account_login AS installation
          FROM repository_read_grants g
          JOIN repositories r ON (r.id,r.organization_id)=(g.repository_id,g.organization_id)
          JOIN github_installations i ON (i.id,i.organization_id)=(r.installation_id,r.organization_id)
          WHERE g.organization_id=$1 AND g.user_id=$2
            AND r.status='active' AND i.status='active'
          ORDER BY lower(r.full_name),r.id
          LIMIT 200`, [organizationId, userId]);
        return { items: result.rows };
      });
    },
    async changes(organizationId: string, repositoryId: string, cookie: string | undefined) {
      return withSession(pool, cookie, organizationId, async (client, userId) => {
        if (!uuid.test(repositoryId)) rejectHidden();
        const grant = await client.query(`
          SELECT 1
          FROM repository_read_grants g
          JOIN repositories r ON (r.id,r.organization_id)=(g.repository_id,g.organization_id)
          JOIN github_installations i ON (i.id,i.organization_id)=(r.installation_id,r.organization_id)
          WHERE g.organization_id=$1 AND g.repository_id=$2 AND g.user_id=$3
            AND r.status='active' AND i.status='active'
          LIMIT 1`, [organizationId, repositoryId, userId]);
        if (grant.rowCount !== 1) rejectHidden();
        const result = await client.query(`
          SELECT c.id,c.stable_change_key AS "stableChangeKey",c.rule_id AS "ruleId",
            c.rule_version AS "ruleVersion",c.change_kind AS "changeKind",
            c.structural_severity AS "structuralSeverity",c.operation_id AS "operationId",
            c.http_method AS "httpMethod",c.api_path AS "apiPath",c.json_pointer AS "jsonPointer",
            c.detected_at AS "detectedAt",s.display_name AS "sourceName",s.status AS "sourceStatus",
            mapping.mapping_state AS "mappingState",
            impact.result->>'sourceImpactState' AS "sourceImpactState",
            impact.result->>'testCoverageState' AS "testCoverageState",
            impact.result->'verification'->>'state' AS "verificationState",
            impact.result->>'commitSha' AS "commitSha",
            impact.result->>'digest' AS "assessmentDigest"
          FROM contract_changes c
          JOIN contract_sources s ON (s.id,s.organization_id)=(c.contract_source_id,c.organization_id)
          JOIN LATERAL (
            SELECT m.mapping_state
            FROM repository_integration_mappings m
            WHERE m.organization_id=c.organization_id AND m.repository_id=$2
              AND m.integration_id=s.integration_id AND m.mapping_state <> 'rejected'
            ORDER BY CASE m.mapping_state
              WHEN 'confirmed_by_user' THEN 0 WHEN 'suggested' THEN 1 ELSE 2 END,
              m.created_at DESC,m.id
            LIMIT 1
          ) mapping ON TRUE
          LEFT JOIN LATERAL (
            SELECT a.result
            FROM impact_assessments a
            JOIN graph_snapshots g ON (g.organization_id,g.id)=(a.organization_id,a.snapshot_id)
            WHERE a.organization_id=c.organization_id AND a.change_id=c.id
              AND g.repository_id=$2 AND g.state='finalized'
            ORDER BY a.created_at DESC,a.assessment_id DESC
            LIMIT 1
          ) impact ON TRUE
          WHERE c.organization_id=$1
          ORDER BY c.detected_at DESC,c.id DESC
          LIMIT 100`, [organizationId, repositoryId]);
        return { items: result.rows };
      });
    },
  };
}
