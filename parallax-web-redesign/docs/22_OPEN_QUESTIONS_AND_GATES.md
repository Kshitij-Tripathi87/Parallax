# 22 — Open Questions, Assumptions and Decision Gates

## 1. Must resolve before finalizing the first adapter

1. Which API provider is present in at least two qualified prospects' applications?
2. Which SDK and version ranges are actually used?
3. Can we obtain an authorized representative repository or reproducible sanitized fixture?
4. Is the upstream contract maintained/versioned and machine-readable?
5. Are source types accurate enough to map operation → response type → property access?
6. What historical integration migration can the customer use as a ground-truth test?

## 2. Must resolve before hosted beta

1. Identity provider and account recovery requirements.
2. Cloud provider/region based on design partners and data residency.
3. Object-store retention and data deletion SLA.
4. GitHub App permissions and approval UX.
5. Customer CI report-authentication approach (OIDC/workload identity preferred over static secret where feasible).
6. Whether model provider can contractually process bounded customer source snippets.
7. Whether customers will enable migration PR write permissions.

## 3. Must resolve before public production

- Domain and public brand clearance.
- CLI binary and npm package/scope ownership.
- Trademark clearance in intended jurisdictions/classes.
- Security/privacy legal documents.
- RPO/RTO after restore drills.
- Public SLO based on measured service history.
- Support escalation and incident ownership.

## 4. Assumptions not to present as facts

- Customer-side impact analysis is underserved.
- Customers experience enough frequent changes for recurring willingness-to-pay.
- One SDK adapter can cover enough value for initial pilots.
- 90% confirmed-impact precision is achievable.
- Customers will permit a GitHub App and CI report upload.
- Customers will pay the proposed $249–$1,499/month range.

Each assumption must have a validation method and a decision date in the project tracker.
