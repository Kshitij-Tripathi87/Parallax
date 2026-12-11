# Runbook — Suspected tenant data isolation failure

## Severity
Critical security incident.

## Immediate containment
1. Disable the affected API route/feature and block cross-tenant background processing if the suspected path is unclear.
2. Preserve relevant logs, database audit records, trace IDs, object access logs and deployment identifiers.
3. Do not run exploratory queries using an unscoped runtime account.
4. Restrict support/admin access and require incident commander approval.

## Investigation
1. Identify the exact request, actor, org ID, resource ID, query key, job ID and deployment version.
2. Reproduce with two synthetic tenants using the real runtime DB role.
3. Inspect tenant transaction setup, connection pool release/reset, RLS policies and table ownership/BYPASSRLS privileges.
4. Check cache keys, object-storage keys, signed URLs, SSE channels and AI result-cache keys for org scoping.
5. Determine whether source code, credentials, contract data or AI context crossed tenant boundaries.

## Recovery
1. Fix the policy/query/key issue and add a regression test before re-enabling.
2. Rotate credentials or invalidate sessions/tokens if exposure warrants it.
3. Revoke leaked signed URLs and GitHub installation tokens where applicable.
4. Assess notification/regulatory obligations with counsel and affected customers.
5. Re-run tenant isolation tests and a targeted penetration test.

## Exit criteria
Root cause established, exposure assessment completed, regression test passes, access revoked/rotated as required, customer communication reviewed and incident postmortem scheduled.
