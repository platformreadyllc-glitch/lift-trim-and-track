# 2. Keep the core free of browser code

Accepted, 2026-12-27

## Context

Detection and trimming logic will change often and needs fast, repeatable tests.
Browser video APIs are slow and awkward to test.

## Decision

`src/core` holds the logic as pure functions over plain data. `src/media`, `src/app`
and `src/ui` may depend on core, never the reverse. A Biome import rule and a
separate TypeScript config without DOM types enforce this.

## Consequences

- Core tests run in Node with synthetic data.
- Media code must convert frames to plain data before calling core.
