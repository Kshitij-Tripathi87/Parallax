# 34 — Database Identity Context, Tenant Discovery and RLS Decisions

**Status:** Proposed implementation contract; must be validated with PostgreSQL integration tests before hosted data is enabled.

## 1. Why a special identity policy is needed

The user must be able to call `GET /v1/organizations` before selecting an active organization. A policy that exposes `organizations` only when `id = app.current_organization_id` makes initial organization discovery impossible. `users` and `memberships` therefore need carefully scoped identity-aware policies in addition to tenant policies.

## 2. Transaction context

Every authenticated database transaction sets both values transaction-locally:

- `app.current_user_id`: internal PARALLAX user UUID resolved by the authenticated identity layer.
- `app.current_organization_id`: selected organization UUID, after membership authorization. It may be absent during organization discovery.

The shared `setDatabaseContext(tx, { userId, organizationId? })` helper is the only application helper allowed to set these values. Use `set_config(name, value, true)` inside the transaction (the final `true` scopes it to the transaction). Never use a session-wide setting on a pooled connection.

## 3. Policy shape

- `users`: the user can read only their own identity row (`id = app.current_user_id`).
- `memberships`: visible when the row belongs to the current user OR the row belongs to the active organization. Writes must always belong to the active organization; service role checks determine whether the caller can create/change membership.
- `organizations`: visible when it is the active organization OR when a membership exists for `app.current_user_id`.
- All other tenant-owned tables: `organization_id = app.current_organization_id` for both `USING` and `WITH CHECK`.
- Global operational tables (webhook delivery deduplication, job metadata and outbox internals) are not available to ordinary tenant repositories. They require separate narrow database grants and tests.

The updated proposed migration `packages/db/migrations/0003_tenant_rls.sql` implements this shape. It is not production-approved until tested against the exact PostgreSQL version and runtime roles.

## 4. Security limitation of custom GUC context

A PostgreSQL custom GUC is an application context carrier, not a cryptographic identity. A compromised runtime role able to issue arbitrary SQL may be able to set a different custom GUC. Therefore:

- RLS is defense-in-depth against accidental missing tenant predicates; it is not a substitute for parameterized SQL, app authorization, credential protection and a restricted query surface.
- Keep DB credentials private to the backend; never expose direct DB access to browsers, CLI users or customers.
- Do not grant SQL console access to application roles.
- Use parameterized queries and avoid dynamic SQL in application repositories.
- Test security assumptions with the actual runtime database roles.
- Consider stronger database identity binding if the threat model later includes untrusted SQL execution by the application role.

## 5. Organization creation

The API generates the organization UUID before insert, begins a transaction, sets `app.current_user_id` and `app.current_organization_id` to that newly generated organization ID, inserts the organization and initial owner membership, and commits atomically. If any insert fails, the transaction rolls back.

## 6. Outbox function controls

The `claim_parallax_outbox` and `acknowledge_parallax_outbox` SECURITY DEFINER functions must:

- Have a dedicated, non-login owner role with only required table privileges.
- Use a fixed safe `search_path`.
- Have `EXECUTE` revoked from `PUBLIC`.
- Be executable only by the outbox dispatcher role.
- Be tested for invalid batch sizes, repeated acknowledgements, concurrent claims and privilege escalation.
- Never return secrets or full customer source content in the event payload.

## 7. Required test cases

1. User A lists only organizations where A has membership.
2. User A cannot list organizations belonging only to user B.
3. User A can view active organization members only after authorized organization selection.
4. User A cannot insert a membership into an arbitrary organization.
5. Missing user context returns no user/membership/organization rows.
6. Missing organization context prevents tenant table reads/writes except the specifically defined self-membership discovery path.
7. Pooled connection reuse after commit/rollback does not preserve context.
8. Runtime API role cannot own tables, bypass RLS or execute outbox functions.
9. Outbox dispatcher cannot read general tenant tables.
10. Organization create + owner membership is atomic.
