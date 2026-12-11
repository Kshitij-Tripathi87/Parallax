# ADR-005 — Customer-Controlled Source Analysis and CI

**Status:** Accepted for MVP.

## Context
Executing arbitrary customer repository code in a shared platform environment creates a major isolation and security burden.

## Decision
Customer GitHub Actions or a customer-managed runner performs repository analysis, tests and build commands. PARALLAX SaaS orchestrates and records results but does not execute customer scripts in shared infrastructure.

## Consequences
- Customer must add/authorize a workflow.
- Exact runner context and report provenance must be recorded.
- Hosted autonomous execution is out of MVP scope.
