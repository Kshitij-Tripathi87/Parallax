# Runbook — Suspected false-green verification result

## Severity
Critical product-integrity incident; escalate to security if it could cause unsafe changes.

## Immediate containment
1. Disable PR creation/approval for affected verification workflow.
2. Preserve verification rows, raw GitHub webhook metadata, check suite/run IDs, tested SHA, PR head SHA and policy revision.
3. Mark affected verification evidence `untrusted` or `stale` through a reviewed incident operation; do not rewrite history.
4. Notify affected customer owners if a false pass could have influenced a merge.

## Investigation
- Confirm that tested SHA exactly equals the proposed PR head SHA.
- Verify the check suite belongs to the expected repository and commit.
- Check required-check policy snapshot and check-name normalization.
- Inspect duplicate, delayed and out-of-order webhook handling.
- Verify skipped, cancelled, neutral, timed-out and missing required checks were not mapped to passed.
- Check whether a newer push occurred after the successful run.

## Recovery
1. Correct the evaluator and add a regression fixture for the event sequence.
2. Recompute affected records with a versioned evaluator while preserving prior result and reason.
3. Re-run customer CI for the exact current commit SHA.
4. Re-enable the workflow only after security and engineering approval.

## Exit criteria
False-green root cause removed, event-order tests pass, affected customer records corrected with provenance, customers informed and release gate accepted.
