# 27 — Database Tenant Isolation and Access Control Implementation

## 1. Security objective

A bug in an application query must not make one customer's records visible or writable by another customer. Application authorization and PostgreSQL row-level security are both required for hosted production qualification.

## 2. Tenant-scoped table rule

Every row owned by a customer has an `organization_id` column. Every foreign reference between tenant-owned records must also prove that parent and child belong to the same organization, preferably via composite foreign keys `(parent_id, organization_id) → parent(id, organization_id)`. Application checks alone are insufficient as the only integrity defense.

## 3. Database roles

- `parallax_migrator`: schema migration role; no runtime application access.
- `parallax_app`: web/API runtime; no `BYPASSRLS`; limited DML for application operations.
- `parallax_worker`: tenant-bound job processing; no `BYPASSRLS`; sets transaction-local tenant context for each job.
- `parallax_outbox_dispatcher`: narrowly scoped permission for claiming/updating outbox rows; must not read arbitrary tenant/business tables. Implement a reviewed stored procedure or a separately constrained queue access pattern.
- `parallax_readonly_support`: disabled by default; audited, time-limited access for support only if ever introduced.

Do not use the table owner role for application connections. Table owners can bypass RLS unless FORCE ROW LEVEL SECURITY is enabled; test this explicitly.

## 4. Tenant context

Every application transaction must call a centralized helper to set `app.current_organization_id` using `SET LOCAL`/transaction-local setting. Do not issue a session-wide `SET` on pooled connections. Tenant context comes from verified session/machine identity and membership, never from an untrusted body parameter.

Example conceptual flow:

```ts
await db.transaction(async (tx) => {
  await setLocalOrganizationContext(tx, tenant.organizationId);
  return repository.findById(tx, resourceId);
});
```

The helper must fail closed when no organization context exists. Worker jobs must contain an organization ID but must revalidate referenced records before acting.

## 5. RLS policy design

- Enable RLS on every tenant-owned table.
- FORCE RLS for application runtime roles where supported by operational design.
- Define `USING` and `WITH CHECK` conditions against the transaction-local organization ID.
- No permissive broad `USING (true)` policy.
- Test insert/update/delete as well as select.
- Test missing tenant context returns no rows and rejects writes.
- Test connection pool reuse after rollback and thrown exceptions.
- Test owner/migrator role separately; those credentials are never used by web/API/worker processes.

The initial SQL file `packages/db/migrations/0001_core.sql` creates tables. Add `packages/db/migrations/0002_composite_tenant_fks.sql` for cross-organization referential guards and `packages/db/migrations/0003_tenant_rls.sql` for policies after table design is reviewed.

## 6. API authorization matrix

| Resource/action | Owner | Admin | Member | Viewer |
|---|---:|---:|---:|---:|
| Read dashboard/change/evidence | yes | yes | yes | yes |
| Add/update contract source | yes | yes | policy-dependent | no |
| Connect/disconnect GitHub | yes | yes | no | no |
| Request analysis | yes | yes | yes | no |
| Request migration proposal | yes | yes | yes | no |
| Approve PR creation | yes | yes | policy-dependent | no |
| Manage members | yes | yes | no | no |
| Transfer ownership/delete org | yes | no | no | no |
| Change security/retention policy | yes | yes | no | no |

Role checks are not enough: the resource must also belong to the organization and the GitHub installation must grant repository access.

## 7. Automated isolation test matrix

For every tenant-owned repository method, test:
1. Valid org A access to org A row succeeds.
2. Org A access to org B row returns indistinguishable not-found/denied behavior.
3. Org A cannot create child row referencing org B parent.
4. Org A cannot update row to reference org B parent.
5. Missing tenant context cannot read/write.
6. Worker job for org A cannot access org B resources even if job payload contains their ID.
7. Connection pool reuse does not preserve previous tenant context.
8. Outbox dispatcher cannot query business data.

## 8. Release gate

No public multi-tenant SaaS release until composite tenant constraints, RLS integration tests and role separation are implemented and reviewed. If RLS is temporarily deferred during local alpha, that must be documented as a local-only limitation and no hosted customer data may be used.
