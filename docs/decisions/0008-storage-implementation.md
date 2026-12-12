# ADR 0008: Storage implementation

Status: Proposed

## Decision
IndexedDB and localStorage adapters; Dexie optional pending validation.

## Consequences
Implement within the boundaries and acceptance criteria in the companion specifications. Revisit via a new ADR if evidence warrants a change; preserve decision history.

## 0.4 implementation

The desktop uses versioned localStorage records for preferences, floating geometry and bounded terminal history. The [architecture notes](../portfolio-os/ARCHITECTURE.md#persistence) describe the limits, session fallback and cross-tab behavior. V01 subsequently implemented the native IndexedDB adapter with a [revisioned snapshot and session fallback](../portfolio-os/FILESYSTEM.md#v01-implementation).
