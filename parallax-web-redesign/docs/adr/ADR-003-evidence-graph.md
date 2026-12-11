# ADR-003 — Evidence-First Contract-to-Code Graph

**Status:** Accepted for MVP.

## Context
Generic AI inferences are not enough to justify a claim that customer code depends on a changed API field.

## Decision
Every graph edge records evidence kind, rule, adapter version, source location or contract pointer, commit/hash and confidence. AI cannot create or upgrade confirmed confidence.

## Consequences
- More engineering effort per confirmed mapping.
- Honest uncertain/unsupported states.
- Reproducible debugging and audit history.
