# ADR-001 — Monorepo and Modular Monolith

**Status:** Accepted for MVP.

## Context
One product shares domain schemas across CLI, web, API and worker. Splitting repositories/services early increases coordination and deployment burden.

## Decision
Use npm workspaces in one `parallax-platform` repository. Deploy web, API and worker as separate processes from shared packages. Keep domain logic in packages and avoid network calls between internal modules.

## Consequences
- Shared types and contracts are easy to version.
- Build/test graph must avoid circular dependencies.
- Large services may be split later based on measured need.
