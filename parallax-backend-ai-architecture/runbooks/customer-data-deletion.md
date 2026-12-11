# Runbook — Customer data export and deletion request

## Intake and authorization
1. Verify requester identity and organization owner/admin authority.
2. Record request scope: full organization, selected repository, source artifact, AI task or user identity.
3. Check legal hold, billing/contract requirements and applicable retention obligations with counsel.

## Execution
1. Stop new scheduled ingestion for the organization if full deletion is requested.
2. Revoke GitHub installation/workflow trust and invalidate active credentials/sessions as required.
3. Delete or tombstone primary DB records using tenant-scoped deletion jobs and foreign-key order.
4. Delete object artifacts and verify lifecycle/versioned-object behavior.
5. Delete or expire caches, search indexes and derived AI outputs.
6. Ensure provider-side data deletion requests are made when an eligible feature stored application state or files.
7. Track backup expiry; do not claim immediate erasure from immutable backups unless the backup architecture supports it.

## Verification and response
- Generate a deletion report with resource counts and timestamps, excluding deleted sensitive contents.
- Verify the tenant cannot reconnect or retrieve deleted artifacts through stale signed URLs.
- Explain backup expiry and legal retention exceptions to the customer.
- Close only after all systems and sub-processors are accounted for.
