# ADR-002 — Local-First CLI

**Status:** Accepted for MVP.

## Context
Repository source is sensitive and customer trust is a core adoption barrier.

## Decision
Contract comparison and repository scanning execute locally or in customer-controlled CI. No source upload occurs unless customer explicitly configures a cloud-reporting action. Cloud receives only a validated/minimized report.

## Consequences
- Early value exists without SaaS account.
- Cloud impact analysis depends on report ingestion.
- CLI output schema must be versioned and forward-compatible.
