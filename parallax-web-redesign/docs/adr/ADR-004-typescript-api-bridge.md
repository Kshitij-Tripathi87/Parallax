# ADR-004 — TypeScript Compiler API Bridge

**Status:** Accepted provisionally; re-evaluate after TypeScript 7.1 stable.

## Context
TypeScript 7.0 is the native compiler and its official announcement says it does not yet ship a programmatic API. TypeScript 7.1 introduces a new API but is release-candidate on 10 December 2026.

## Decision
Use the stable TypeScript 6 compatibility API behind `CompilerHostAdapter` for AST/type-checking. Do not let analyzer rules import compiler internals directly. Use TypeScript 7 native `tsc` only as a separate build/typecheck executable if needed. A 7.1 migration spike must compare findings/golden outputs before switching.

## Consequences
- Temporary two-toolchain setup may be required.
- Compatibility adapter adds a small abstraction cost.
- Analyzer stays insulated from compiler API changes.
