# 16 — Roadmap, Work Breakdown and Release Gates

## Stage 0 — Discovery and architecture freeze (Days 1–3)

Deliverables:
- 5–8 buyer/champion discovery conversations scheduled; target 15 total over alpha.
- Candidate repositories/SDKs and contract source inventory.
- Competitor workflow test matrix for Bump, Speakeasy, Postman, Nango, Renovate/Dependabot.
- Select initial provider/SDK only after real usage evidence.
- Threat model and architecture decision records.

Gate: named candidate provider and signed/authorized access path; if absent, use public fixtures but do not claim product validation.

## Stage 1 — Local technical alpha (Days 4–14)

1. Repository bootstrap and CI.
2. CLI init/doctor/config.
3. OpenAPI parse/validation/hash.
4. Deterministic change rules.
5. TypeScript compiler adapter spike.
6. One SDK adapter with fixture corpus.
7. Evidence graph construction.
8. Impact report and JSON/Markdown/SARIF output.
9. Accuracy adjudication on authorized repo.

Gate: evidence graph accurately maps a meaningful supported change and reports uncertainty. Do not proceed to expensive SaaS/migration build if it cannot.

## Stage 2 — Customer MVP (Weeks 3–8 after alpha)

- Week 3: domain/API/database foundations; auth and organizations; contract source registry.
- Week 4: GitHub App read-only, webhook validation, source sync, repository inventory.
- Week 5: customer runner workflow, report ingestion, Changes/Impact Console screens.
- Week 6: migration proposal, patch scope validator, model-provider adapter.
- Week 7: draft PR generation, check-run ingestion, exact commit verification.
- Week 8: hardening, customer pilot, measurement and paid conversion.

This is an aggressive build sequence. If the alpha reveals mapping complexity, extend the schedule rather than reducing evidence/security requirements.

## Workstream ownership

- Product/discovery: founder.
- Domain/engine: founder/engineering.
- Frontend: app/web.
- Backend/API: app/api.
- Jobs: app/worker.
- CLI: packages/cli.
- Analysis/adapters: packages/analyzer family.
- Platform/security: infra and packages/security.

## Epics and IDs

- PAR-000 Platform foundation.
- PAR-010 Product discovery and design partner.
- PAR-100 CLI/config.
- PAR-110 OpenAPI engine.
- PAR-120 Change rules.
- PAR-130 SDK adapter framework.
- PAR-140 TypeScript analyzer.
- PAR-150 Evidence graph.
- PAR-160 Impact/test coverage.
- PAR-200 Domain/API.
- PAR-210 Database/tenant.
- PAR-220 GitHub App.
- PAR-230 Contract source sync.
- PAR-240 Report ingestion.
- PAR-300 Web UX.
- PAR-310 Migration proposal.
- PAR-320 PR engine.
- PAR-330 Verification.
- PAR-400 Security.
- PAR-410 Testing/qualification.
- PAR-420 Deployment/operations.

Each issue must include: objective, customer value, scope, non-goals, inputs/outputs, dependencies, acceptance criteria, tests, security/privacy notes, telemetry and rollback plan.

## Gate criteria

- Gate A: local contract diff stable.
- Gate B: one SDK adapter produces adjudicated evidence graph.
- Gate C: report upload/tenant isolation works.
- Gate D: GitHub App read-only installed and revocation handled.
- Gate E: draft PR created idempotently under explicit permission.
- Gate F: CI checks tied to exact commit.
- Gate G: pilot customer uses and pays or a documented pivot decision is made.
- Gate H: production qualification checklist complete.
