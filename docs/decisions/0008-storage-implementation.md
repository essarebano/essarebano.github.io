# ADR 0008: Storage implementation

Status: Proposed

## Decision
IndexedDB and localStorage adapters; Dexie optional pending validation.

## Consequences
Implementation review, 14 December 2026. The current browser adapter uses native IndexedDB for revisioned guest files and localStorage for small records. A failed storage operation can leave changes available only for this session. The adapter handles transactions and conflict detection without an extra database library. This implementation note leaves the proposal status unchanged.

## 0.4 implementation

The desktop uses versioned localStorage records for preferences, floating geometry and bounded terminal history. The [architecture notes](../portfolio-os/ARCHITECTURE.md#persistence) describe the limits, session fallback and cross-tab behavior. V01 subsequently implemented the native IndexedDB adapter with a [revisioned snapshot and session fallback](../portfolio-os/FILESYSTEM.md#v01-implementation).
