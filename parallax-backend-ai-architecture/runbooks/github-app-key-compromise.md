# Runbook — GitHub App private key or webhook secret compromise

## Immediate containment
1. Disable GitHub write capabilities and pause PR creation jobs.
2. Use GitHub App settings to revoke/rotate compromised credentials.
3. Update the secret manager reference; never paste secrets into incident tickets or logs.
4. Revoke installation tokens if supported/necessary and inspect recent installations and API activity.
5. Preserve webhook delivery IDs, token minting audit metadata and GitHub audit information.

## Investigation
- Determine which key version and time window were exposed.
- Review read/write scopes and affected repositories.
- Look for unexpected branches, commits, PRs, webhook configuration changes or app installation changes.
- Assess whether customer repository data or private source was accessed.

## Recovery
1. Provision new key/secret through approved admin workflow.
2. Verify key reference, app ID, permissions and webhook secret with a test installation.
3. Re-enable read-only features first; PR creation remains disabled until review.
4. Reconcile queued jobs and invalidate old credentials.
5. Notify affected customers and follow contractual/legal incident requirements.

## Exit criteria
Credentials rotated/revoked, scope checked, write path tested, suspicious activity reviewed and post-incident report completed.
